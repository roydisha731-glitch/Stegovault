"""Bounded concurrency controller for memory-hard cryptographic operations.

With OWASP-aligned Scrypt v2 parameters (N=2^17, r=8, p=1), each active key
derivation allocates ~128 MiB of RAM. This module limits simultaneous crypto
executions in worker threads and rejects excess bursts with HTTP 503 rather
than letting concurrent requests exhaust server memory or stall the asyncio
event loop.
"""

import asyncio
from contextlib import asynccontextmanager
from typing import AsyncIterator, Callable, TypeVar
from weakref import WeakKeyDictionary

from fastapi import HTTPException, status
from starlette.concurrency import run_in_threadpool

from app.core.config import settings

T = TypeVar("T")

_loop_semaphores: "WeakKeyDictionary[asyncio.AbstractEventLoop, tuple[int, asyncio.Semaphore]]" = (
    WeakKeyDictionary()
)


def _get_crypto_semaphore() -> asyncio.Semaphore:
    """Return an event-loop-scoped semaphore matching MAX_CONCURRENT_CRYPTO_OPS."""
    loop = asyncio.get_running_loop()
    limit = max(1, settings.MAX_CONCURRENT_CRYPTO_OPS)
    entry = _loop_semaphores.get(loop)
    if entry is None or entry[0] != limit:
        sem = asyncio.Semaphore(limit)
        _loop_semaphores[loop] = (limit, sem)
        return sem
    return entry[1]


@asynccontextmanager
async def acquire_crypto_slot() -> AsyncIterator[None]:
    """Acquire a bounded concurrency slot or raise HTTP 503 if saturated."""
    sem = _get_crypto_semaphore()
    try:
        await asyncio.wait_for(
            sem.acquire(),
            timeout=settings.CRYPTO_ACQUIRE_TIMEOUT_SECONDS,
        )
    except asyncio.TimeoutError as err:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Cryptographic processing queue is currently busy. Please retry shortly.",
            headers={"Retry-After": "5"},
        ) from err

    try:
        yield
    finally:
        sem.release()


async def run_bounded_crypto(func: Callable[..., T], *args, **kwargs) -> T:
    """Execute a CPU/memory-intensive cryptographic callable in a worker thread
    under the bounded concurrency semaphore.
    """
    async with acquire_crypto_slot():
        return await run_in_threadpool(func, *args, **kwargs)

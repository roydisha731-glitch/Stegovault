"""Pytest configuration and global fixtures for StegoVault backend tests."""

import sys
from pathlib import Path

backend_dir = Path(__file__).resolve().parent.parent
if str(backend_dir) not in sys.path:
    sys.path.insert(0, str(backend_dir))

import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
from fastapi.testclient import TestClient

from app.api.deps import get_current_active_user
from app.core.database import Base, get_db
import app.core.database as database
from app.main import app
from app.models.user import User

# Create a dedicated shared in-memory SQLite database for testing using StaticPool
TEST_DATABASE_URL = "sqlite:///:memory:"

test_engine = create_engine(
    TEST_DATABASE_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)

# Monkeypatch the database module to use the test engine
database.engine = test_engine
database.SessionLocal = TestingSessionLocal

def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()

app.dependency_overrides[get_db] = override_get_db

@pytest.fixture(autouse=True)
def prepare_test_db(request):
    """Re-create database tables before each test in the isolated in-memory DB."""
    Base.metadata.drop_all(bind=test_engine)
    Base.metadata.create_all(bind=test_engine)
    
    from app.core.rate_limit import limiter
    limiter.enabled = True
    limiter.reset()

    # For non-auth tests, inject a default authenticated user mock into dependency_overrides
    if "test_auth" not in request.node.nodeid:
        mock_user = User(
            id="test-user-uuid",
            email="authtest@stegovault.local",
            password_hash="$argon2id$v=19$m=65536,t=3,p=4$dummyhash$dummyhash",
            role="user",
            is_active=True,
        )
        app.dependency_overrides[get_current_active_user] = lambda: mock_user
    else:
        # Keep get_db override but clear auth override
        app.dependency_overrides = {get_db: override_get_db}

    yield

    # Restore get_db override
    app.dependency_overrides = {get_db: override_get_db}
    Base.metadata.drop_all(bind=test_engine)

import pytest
from fastapi.testclient import TestClient
from fastapi import status
from app.main import app
from app.core.database import Base, engine

client = TestClient(app)

def _create_test_png():
    import io
    from PIL import Image
    img = Image.new('RGB', (10, 10), color='red')
    buf = io.BytesIO()
    img.save(buf, format='PNG')
    return buf.getvalue()

@pytest.fixture(autouse=True)
def setup_test_db():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)

def test_login_rate_limit():
    """Test excessive login attempts return 429."""
    for _ in range(5):
        res = client.post("/api/auth/login", json={"email": "test@example.com", "password": "abc"})
        # 401 is normal for bad credentials, 200 for good
        assert res.status_code in [401, 200]
        
    res_limited = client.post("/api/auth/login", json={"email": "test@example.com", "password": "abc"})
    assert res_limited.status_code == status.HTTP_429_TOO_MANY_REQUESTS
    assert "Too many requests" in res_limited.json()["detail"]

def test_encode_rate_limit():
    """Test excessive encode requests return 429."""
    png_bytes = _create_test_png()
    for _ in range(10):
        # Must send valid structure to pass 422 and hit rate limit
        res = client.post(
            "/api/stego/encode",
            files={"image": ("test.png", png_bytes, "image/png")},
            data={"message": "Secret", "password": "Pass"},
        )
        assert res.status_code != status.HTTP_429_TOO_MANY_REQUESTS

    res_limited = client.post(
        "/api/stego/encode",
        files={"image": ("test.png", png_bytes, "image/png")},
        data={"message": "Secret", "password": "Pass"},
    )
    assert res_limited.status_code == status.HTTP_429_TOO_MANY_REQUESTS

def test_decode_rate_limit():
    """Test excessive decode requests return 429."""
    png_bytes = _create_test_png()
    for _ in range(10):
        res = client.post(
            "/api/stego/decode",
            files={"image": ("test.png", png_bytes, "image/png")},
            data={"password": "Pass"},
        )
        assert res.status_code != status.HTTP_429_TOO_MANY_REQUESTS

    res_limited = client.post(
        "/api/stego/decode",
        files={"image": ("test.png", png_bytes, "image/png")},
        data={"password": "Pass"},
    )
    assert res_limited.status_code == status.HTTP_429_TOO_MANY_REQUESTS

def test_analyze_rate_limit():
    """Test excessive analyze requests return 429."""
    png_bytes = _create_test_png()
    for _ in range(20):
        res = client.post(
            "/api/stego/analyze",
            files={"image": ("test.png", png_bytes, "image/png")},
        )
        assert res.status_code != status.HTTP_429_TOO_MANY_REQUESTS

    res_limited = client.post(
        "/api/stego/analyze",
        files={"image": ("test.png", png_bytes, "image/png")},
    )
    assert res_limited.status_code == status.HTTP_429_TOO_MANY_REQUESTS

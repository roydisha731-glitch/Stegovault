import pytest
from fastapi.testclient import TestClient
from fastapi import status
from app.main import app
from app.core.database import Base, engine

client = TestClient(app)

@pytest.fixture(autouse=True)
def setup_test_db():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)

def test_get_audit_logs():
    """Test retrieving audit logs for the current user."""
    reg_payload = {"email": "audit@example.com", "password": "StrongPassword123!"}
    reg_res = client.post("/api/auth/register", json=reg_payload)
    cookies = reg_res.cookies
    
    response = client.get("/api/audit/", cookies=cookies)
    assert response.status_code == status.HTTP_200_OK
    data = response.json()
    assert "items" in data
    assert "total" in data
    assert isinstance(data["items"], list)
    
def test_get_audit_summary():
    """Test retrieving audit log summary."""
    reg_payload = {"email": "audit_summary@example.com", "password": "StrongPassword123!"}
    reg_res = client.post("/api/auth/register", json=reg_payload)
    cookies = reg_res.cookies

    response = client.get("/api/audit/summary", cookies=cookies)
    assert response.status_code == status.HTTP_200_OK
    data = response.json()
    assert "total_operations" in data
    assert "successful_operations" in data
    assert "failed_operations" in data
    assert "images_analyzed" in data

def test_cross_user_history_isolation():
    """Verify that User B cannot see User A's history logs."""
    app.dependency_overrides.clear()
    # Register User A and perform an action
    user_a_res = client.post("/api/auth/register", json={"email": "userA@example.com", "password": "Password123!"})
    cookies_a = user_a_res.cookies
    
    # Register User B
    user_b_res = client.post("/api/auth/register", json={"email": "userB@example.com", "password": "Password123!"})
    cookies_b = user_b_res.cookies
    
    # Get User B's logs, it should only have 1 (REGISTER), not User A's
    response_b = client.get("/api/audit/", cookies=cookies_b)
    logs_b = response_b.json()["items"]
    assert len(logs_b) == 1
    assert logs_b[0]["action"] == "REGISTER"


def _create_test_png(width=100, height=100, color=(40, 60, 80)) -> bytes:
    import io
    from PIL import Image
    img = Image.new("RGB", (width, height), color=color)
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


def test_authenticated_stego_operations_audit_timestamps():
    """Verify that ENCODE, ANALYZE, and DECODE operations record accurate UTC timestamps in descending order."""
    from datetime import datetime, timezone

    # 1. Register & Authenticate User
    reg_payload = {"email": "stego_audit@example.com", "password": "StrongPassword123!"}
    reg_res = client.post("/api/auth/register", json=reg_payload)
    assert reg_res.status_code == status.HTTP_201_CREATED
    cookies = reg_res.cookies

    # 2. Perform ENCODE
    png_bytes = _create_test_png(100, 100)
    files = {"image": ("cover.png", png_bytes, "image/png")}
    data = {"message": "Test Secret Message", "password": "StrongPassword123!"}
    encode_res = client.post("/api/stego/encode", files=files, data=data, cookies=cookies)
    assert encode_res.status_code == status.HTTP_200_OK
    stego_bytes = encode_res.content

    # 3. Perform ANALYZE
    files_analyze = {"image": ("stego.png", stego_bytes, "image/png")}
    analyze_res = client.post("/api/stego/analyze", files=files_analyze, cookies=cookies)
    assert analyze_res.status_code == status.HTTP_200_OK

    # 4. Perform DECODE
    files_decode = {"image": ("stego.png", stego_bytes, "image/png")}
    decode_data = {"password": "StrongPassword123!"}
    decode_res = client.post("/api/stego/decode", files=files_decode, data=decode_data, cookies=cookies)
    assert decode_res.status_code == status.HTTP_200_OK
    assert decode_res.json()["message"] == "Test Secret Message"

    # 5. Retrieve Audit Logs
    audit_res = client.get("/api/audit/", cookies=cookies)
    assert audit_res.status_code == status.HTTP_200_OK
    logs = audit_res.json()["items"]

    # We expect 4 logs: DECODE, ANALYZE, ENCODE, REGISTER (sorted newest first)
    actions = [log["action"] for log in logs]
    assert "DECODE" in actions
    assert "ANALYZE" in actions
    assert "ENCODE" in actions
    assert "REGISTER" in actions

    # Verify all stego operations succeeded
    stego_logs = [l for l in logs if l["action"] in ("ENCODE", "ANALYZE", "DECODE")]
    for l in stego_logs:
        assert l["status"] == "SUCCESS"
        # Verify ISO-8601 UTC timestamp ends with Z or +00:00
        assert l["timestamp"].endswith("Z") or "+00:00" in l["timestamp"]
        parsed_dt = datetime.fromisoformat(l["timestamp"].replace("Z", "+00:00"))
        assert parsed_dt.tzinfo is not None

    # Verify descending chronological order (newest first)
    timestamps = [datetime.fromisoformat(l["timestamp"].replace("Z", "+00:00")) for l in logs]
    for i in range(len(timestamps) - 1):
        assert timestamps[i] >= timestamps[i + 1]

    # Verify summary counts
    summary_res = client.get("/api/audit/summary", cookies=cookies)
    assert summary_res.status_code == status.HTTP_200_OK
    summary = summary_res.json()
    assert summary["images_encoded"] == 1
    assert summary["images_analyzed"] == 1
    assert summary["images_decoded"] == 1
    assert summary["successful_operations"] >= 4




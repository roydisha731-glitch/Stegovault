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



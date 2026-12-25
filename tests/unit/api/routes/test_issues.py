from fastapi.testclient import TestClient
from apps.api.main import app

client = TestClient(app)

def test_get_issues():
    response = client.get("/api/v1/issues")
    assert response.status_code == 200
    data = response.json()
    assert data["ok"] is True
    assert "data" in data
    assert isinstance(data["data"], list)
    assert len(data["data"]) >= 2
    assert data["data"][0]["title"] == "Wall intersection clash"

def test_get_issue_by_id():
    response = client.get("/api/v1/issues/issue-101")
    assert response.status_code == 200
    data = response.json()
    assert data["ok"] is True
    assert "data" in data
    assert data["data"]["id"] == "issue-101"
    assert data["data"]["title"] == "Wall intersection clash"

def test_get_issue_not_found():
    response = client.get("/api/v1/issues/non-existent-id")
    assert response.status_code == 200  # The router returns 200 with ok=False
    data = response.json()
    assert data["ok"] is False
    assert "error" in data
    assert data["error"]["code"] == "ISSUE_NOT_FOUND"

def test_get_issues_with_filter():
    response = client.get("/api/v1/issues?status=OPEN")
    assert response.status_code == 200
    data = response.json()
    assert data["ok"] is True
    assert all(issue["status"] == "OPEN" for issue in data["data"])

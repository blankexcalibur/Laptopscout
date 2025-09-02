import pytest
from fastapi.testclient import TestClient
from server import app
import json

client = TestClient(app)

class TestAuth:
    def test_register_user(self):
        """Test user registration"""
        user_data = {
            "email": "test@example.com",
            "username": "testuser",
            "full_name": "Test User",
            "password": "testpass123",
            "confirm_password": "testpass123"
        }
        
        response = client.post("/api/auth/register", json=user_data)
        assert response.status_code == 200
        assert "access_token" in response.json()
    
    def test_login_user(self):
        """Test user login"""
        login_data = {
            "email": "test@example.com",
            "password": "testpass123"
        }
        
        response = client.post("/api/auth/login", json=login_data)
        assert response.status_code == 200
        assert "access_token" in response.json()

class TestSearch:
    def test_basic_search(self):
        """Test basic search functionality"""
        response = client.post("/api/search", json={"query": "gaming laptop"})
        assert response.status_code == 200
        assert "laptops" in response.json()
    
    def test_advanced_search(self):
        """Test advanced search with filters"""
        search_data = {
            "query": "laptop",
            "min_price": 30000,
            "max_price": 80000,
            "brands": ["HP", "Dell"]
        }
        
        response = client.post("/api/search/advanced", json=search_data)
        assert response.status_code == 200
        assert "laptops" in response.json()

class TestLaptops:
    def test_get_laptops(self):
        """Test getting laptop list"""
        response = client.get("/api/laptops")
        assert response.status_code == 200
        assert "laptops" in response.json()
    
    def test_get_laptop_details(self):
        """Test getting laptop details"""
        # First get a laptop ID
        laptops_response = client.get("/api/laptops")
        if laptops_response.json()["laptops"]:
            laptop_id = laptops_response.json()["laptops"][0]["_id"]
            
            response = client.get(f"/api/laptops/{laptop_id}")
            assert response.status_code == 200
            assert "name" in response.json()

# Run tests
if __name__ == "__main__":
    pytest.main([__file__])

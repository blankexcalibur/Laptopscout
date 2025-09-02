import pytest
import asyncio
from motor.motor_asyncio import AsyncIOMotorClient
import os

@pytest.fixture(scope="session")
def event_loop():
    """Create an instance of the default event loop for the test session."""
    loop = asyncio.get_event_loop_policy().new_event_loop()
    yield loop
    loop.close()

@pytest.fixture(scope="session")
async def test_db():
    """Create test database connection"""
    client = AsyncIOMotorClient(os.environ.get("TEST_MONGO_URL", "mongodb://localhost:27017"))
    db = client["laptopscout_test"]
    
    # Clean up test data
    await db.laptops.delete_many({})
    await db.users.delete_many({})
    
    yield db
    
    # Cleanup after tests
    await client.drop_database("laptopscout_test")
    client.close()

import time
from collections import defaultdict
from fastapi import HTTPException, Request
from typing import Dict, Tuple
import hashlib

class RateLimiter:
    def __init__(self, requests_per_minute: int = 60):
        self.requests_per_minute = requests_per_minute
        self.requests: Dict[str, list] = defaultdict(list)
    
    def is_allowed(self, client_id: str) -> bool:
        """Check if request is allowed"""
        now = time.time()
        minute_ago = now - 60
        
        # Clean old requests
        self.requests[client_id] = [
            req_time for req_time in self.requests[client_id]
            if req_time > minute_ago
        ]
        
        # Check rate limit
        if len(self.requests[client_id]) >= self.requests_per_minute:
            return False
        
        # Add current request
        self.requests[client_id].append(now)
        return True
    
    def get_client_id(self, request: Request) -> str:
        """Get unique client identifier"""
        # Use IP address or API key
        client_ip = request.client.host
        user_agent = request.headers.get("user-agent", "")
        
        # Create hash for client identification
        client_string = f"{client_ip}:{user_agent}"
        return hashlib.md5(client_string.encode()).hexdigest()

# Initialize rate limiter
rate_limiter = RateLimiter()

# Rate limiting middleware
async def check_rate_limit(request: Request):
    """Check rate limit for request"""
    client_id = rate_limiter.get_client_id(request)
    
    if not rate_limiter.is_allowed(client_id):
        raise HTTPException(
            status_code=429,
            detail="Rate limit exceeded. Please try again later."
        )

# Security headers middleware
def add_security_headers(request: Request, response):
    """Add security headers to response"""
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["X-XSS-Protection"] = "1; mode=block"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Content-Security-Policy"] = "default-src 'self'"
    return response

# Input validation
def validate_search_query(query: str) -> str:
    """Validate and sanitize search query"""
    if not query or len(query.strip()) == 0:
        raise HTTPException(status_code=400, detail="Search query cannot be empty")
    
    if len(query) > 500:
        raise HTTPException(status_code=400, detail="Search query too long")
    
    # Basic sanitization
    sanitized = query.strip()
    return sanitized

def validate_price_range(min_price: float, max_price: float):
    """Validate price range"""
    if min_price < 0 or max_price < 0:
        raise HTTPException(status_code=400, detail="Prices cannot be negative")
    
    if min_price > max_price:
        raise HTTPException(status_code=400, detail="Min price cannot be greater than max price")
    
    if max_price > 1000000:  # 10 lakhs
        raise HTTPException(status_code=400, detail="Price too high")

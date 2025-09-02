from celery import Celery
import httpx
import asyncio
from datetime import datetime
import os
from bs4 import BeautifulSoup
import re

# Celery configuration
celery_app = Celery(
    "laptopscout",
    broker=os.environ.get("REDIS_URL", "redis://localhost:6379"),
    backend=os.environ.get("REDIS_URL", "redis://localhost:6379")
)

celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,
)

class PriceScraper:
    def __init__(self):
        self.headers = {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
        }
    
    async def scrape_amazon_price(self, laptop_name: str) -> dict:
        """Scrape price from Amazon"""
        try:
            # This is a simplified example - in production you'd use proper scraping
            search_url = f"https://www.amazon.in/s?k={laptop_name.replace(' ', '+')}"
            
            async with httpx.AsyncClient() as client:
                response = await client.get(search_url, headers=self.headers)
                
            if response.status_code == 200:
                # Parse price from response (simplified)
                price_match = re.search(r'₹(\d{1,3}(?:,\d{3})*)', response.text)
                if price_match:
                    price = float(price_match.group(1).replace(',', ''))
                    return {
                        "source": "Amazon",
                        "price": price,
                        "url": search_url,
                        "scraped_at": datetime.utcnow()
                    }
            
            return None
            
        except Exception as e:
            print(f"Amazon scraping error: {e}")
            return None
    
    async def scrape_flipkart_price(self, laptop_name: str) -> dict:
        """Scrape price from Flipkart"""
        try:
            search_url = f"https://www.flipkart.com/search?q={laptop_name.replace(' ', '%20')}"
            
            async with httpx.AsyncClient() as client:
                response = await client.get(search_url, headers=self.headers)
                
            if response.status_code == 200:
                # Parse price from response (simplified)
                price_match = re.search(r'₹(\d{1,3}(?:,\d{3})*)', response.text)
                if price_match:
                    price = float(price_match.group(1).replace(',', ''))
                    return {
                        "source": "Flipkart",
                        "price": price,
                        "url": search_url,
                        "scraped_at": datetime.utcnow()
                    }
            
            return None
            
        except Exception as e:
            print(f"Flipkart scraping error: {e}")
            return None

# Celery tasks
@celery_app.task
def update_laptop_prices():
    """Update prices for all laptops"""
    scraper = PriceScraper()
    
    # This would be called from your main app
    # In production, you'd get laptop list from database
    return "Price update task queued"

@celery_app.task
def send_price_alerts():
    """Send price alerts to users"""
    # Check price alerts and send notifications
    return "Price alerts sent"

@celery_app.task
def generate_daily_report():
    """Generate daily analytics report"""
    # Generate and send daily report
    return "Daily report generated"

# Price scraping task
@celery_app.task
def scrape_laptop_prices(laptop_id: str, laptop_name: str):
    """Scrape prices for a specific laptop"""
    scraper = PriceScraper()
    
    # Scrape from multiple sources
    amazon_price = asyncio.run(scraper.scrape_amazon_price(laptop_name))
    flipkart_price = asyncio.run(scraper.scrape_flipkart_price(laptop_name))
    
    prices = []
    if amazon_price:
        prices.append(amazon_price)
    if flipkart_price:
        prices.append(flipkart_price)
    
    return {
        "laptop_id": laptop_id,
        "prices": prices,
        "scraped_at": datetime.utcnow()
    }

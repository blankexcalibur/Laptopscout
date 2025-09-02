import requests
import sys
import json
from datetime import datetime

class LaptopScoutAPITester:
    def __init__(self, base_url="https://laptopscout.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_test(self, name, success, details="", response_data=None):
        """Log test results"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name} - PASSED")
        else:
            print(f"❌ {name} - FAILED: {details}")
        
        self.test_results.append({
            "name": name,
            "success": success,
            "details": details,
            "response_data": response_data
        })

    def test_api_root(self):
        """Test API root endpoint"""
        try:
            response = requests.get(f"{self.api_url}/", timeout=10)
            success = response.status_code == 200
            details = f"Status: {response.status_code}"
            if success:
                data = response.json()
                details += f" - Message: {data.get('message', 'No message')}"
            self.log_test("API Root Endpoint", success, details, response.json() if success else None)
            return success
        except Exception as e:
            self.log_test("API Root Endpoint", False, f"Exception: {str(e)}")
            return False

    def test_get_laptops(self):
        """Test GET /api/laptops endpoint"""
        try:
            response = requests.get(f"{self.api_url}/laptops", timeout=10)
            success = response.status_code == 200
            details = f"Status: {response.status_code}"
            
            if success:
                data = response.json()
                laptop_count = len(data.get('laptops', []))
                total = data.get('total', 0)
                details += f" - Found {laptop_count} laptops, Total: {total}"
                
                # Verify laptop structure
                if laptop_count > 0:
                    laptop = data['laptops'][0]
                    required_fields = ['id', 'name', 'brand', 'price_range', 'performance', 'display', 'category']
                    missing_fields = [field for field in required_fields if field not in laptop]
                    if missing_fields:
                        success = False
                        details += f" - Missing fields: {missing_fields}"
                    else:
                        details += " - Laptop structure valid"
            
            self.log_test("GET Laptops", success, details, response.json() if success else None)
            return success, response.json() if success else None
        except Exception as e:
            self.log_test("GET Laptops", False, f"Exception: {str(e)}")
            return False, None

    def test_get_filter_options(self):
        """Test GET /api/filters/options endpoint"""
        try:
            response = requests.get(f"{self.api_url}/filters/options", timeout=10)
            success = response.status_code == 200
            details = f"Status: {response.status_code}"
            
            if success:
                data = response.json()
                expected_keys = ['cpu_brands', 'gpu_brands', 'ram_sizes', 'categories']
                available_keys = list(data.keys())
                details += f" - Available filters: {available_keys}"
                
                # Check if we have filter data
                cpu_brands = data.get('cpu_brands', [])
                gpu_brands = data.get('gpu_brands', [])
                categories = data.get('categories', [])
                
                if len(cpu_brands) > 0 and len(gpu_brands) > 0 and len(categories) > 0:
                    details += f" - CPU brands: {cpu_brands}, GPU brands: {gpu_brands}, Categories: {categories}"
                else:
                    success = False
                    details += " - Missing filter data"
            
            self.log_test("GET Filter Options", success, details, response.json() if success else None)
            return success, response.json() if success else None
        except Exception as e:
            self.log_test("GET Filter Options", False, f"Exception: {str(e)}")
            return False, None

    def test_smart_search(self):
        """Test POST /api/search (LLM-powered search)"""
        test_queries = [
            {"query": "gaming laptop", "budget_max": 100000},
            {"query": "best laptop under 50000"},
            {"query": "ultrabook for coding"}
        ]
        
        for i, query in enumerate(test_queries):
            try:
                response = requests.post(f"{self.api_url}/search", json=query, timeout=15)
                success = response.status_code == 200
                details = f"Query: '{query['query']}' - Status: {response.status_code}"
                
                if success:
                    data = response.json()
                    laptop_count = len(data.get('laptops', []))
                    total = data.get('total', 0)
                    llm_analysis = data.get('llm_analysis', 'No LLM analysis')
                    details += f" - Found {laptop_count} laptops, Total: {total}"
                    if llm_analysis and llm_analysis != 'No LLM analysis':
                        details += " - LLM analysis present"
                    else:
                        details += " - No LLM analysis"
                
                self.log_test(f"Smart Search {i+1}", success, details, response.json() if success else None)
            except Exception as e:
                self.log_test(f"Smart Search {i+1}", False, f"Exception: {str(e)}")

    def test_advanced_search(self):
        """Test POST /api/search/advanced endpoint"""
        test_filters = [
            {"cpu_brand": ["Intel"], "category": ["Gaming"]},
            {"gpu_brand": ["NVIDIA"], "ram_size": [16]},
            {"budget_min": 40000, "budget_max": 80000}
        ]
        
        for i, filters in enumerate(test_filters):
            try:
                response = requests.post(f"{self.api_url}/search/advanced", json=filters, timeout=10)
                success = response.status_code == 200
                details = f"Filters: {filters} - Status: {response.status_code}"
                
                if success:
                    data = response.json()
                    laptop_count = len(data.get('laptops', []))
                    total = data.get('total', 0)
                    applied_filters = data.get('applied_filters', {})
                    details += f" - Found {laptop_count} laptops, Total: {total}, Applied: {applied_filters}"
                
                self.log_test(f"Advanced Search {i+1}", success, details, response.json() if success else None)
            except Exception as e:
                self.log_test(f"Advanced Search {i+1}", False, f"Exception: {str(e)}")

    def test_wishlist_functionality(self):
        """Test wishlist endpoints"""
        test_laptop_id = "test-laptop-123"
        test_user_id = "test-user"
        
        # Test add to wishlist
        try:
            response = requests.post(f"{self.api_url}/wishlist", 
                                   params={"laptop_id": test_laptop_id, "user_id": test_user_id}, 
                                   timeout=10)
            success = response.status_code == 200
            details = f"Add to wishlist - Status: {response.status_code}"
            
            if success:
                data = response.json()
                details += f" - Message: {data.get('message', 'No message')}"
            
            self.log_test("Add to Wishlist", success, details, response.json() if success else None)
        except Exception as e:
            self.log_test("Add to Wishlist", False, f"Exception: {str(e)}")
        
        # Test get wishlist
        try:
            response = requests.get(f"{self.api_url}/wishlist/{test_user_id}", timeout=10)
            success = response.status_code == 200
            details = f"Get wishlist - Status: {response.status_code}"
            
            if success:
                data = response.json()
                wishlist_count = len(data.get('wishlist', []))
                details += f" - Wishlist items: {wishlist_count}"
            
            self.log_test("Get Wishlist", success, details, response.json() if success else None)
        except Exception as e:
            self.log_test("Get Wishlist", False, f"Exception: {str(e)}")

    def test_compare_functionality(self):
        """Test compare laptops endpoint"""
        # We'll use sample laptop IDs - in real scenario these would be from actual laptops
        test_laptop_ids = ["laptop-1", "laptop-2"]
        
        try:
            response = requests.post(f"{self.api_url}/compare", json=test_laptop_ids, timeout=10)
            success = response.status_code == 200
            details = f"Compare laptops - Status: {response.status_code}"
            
            if success:
                data = response.json()
                laptop_count = len(data.get('laptops', []))
                details += f" - Compared laptops: {laptop_count}"
            
            self.log_test("Compare Laptops", success, details, response.json() if success else None)
        except Exception as e:
            self.log_test("Compare Laptops", False, f"Exception: {str(e)}")

    def test_laptop_sorting(self):
        """Test laptop sorting functionality"""
        sort_options = [
            ("price", "asc"),
            ("price", "desc"),
            ("rating", "desc"),
            ("name", "asc")
        ]
        
        for sort_by, sort_order in sort_options:
            try:
                response = requests.get(f"{self.api_url}/laptops", 
                                      params={"sort_by": sort_by, "sort_order": sort_order}, 
                                      timeout=10)
                success = response.status_code == 200
                details = f"Sort by {sort_by} {sort_order} - Status: {response.status_code}"
                
                if success:
                    data = response.json()
                    laptop_count = len(data.get('laptops', []))
                    details += f" - Found {laptop_count} laptops"
                    
                    # Verify sorting (basic check)
                    if laptop_count > 1:
                        laptops = data['laptops']
                        if sort_by == "price":
                            prices = [laptop['price_range']['current'] for laptop in laptops[:3]]
                            if sort_order == "asc":
                                is_sorted = all(prices[i] <= prices[i+1] for i in range(len(prices)-1))
                            else:
                                is_sorted = all(prices[i] >= prices[i+1] for i in range(len(prices)-1))
                            details += f" - Sorting correct: {is_sorted}"
                
                self.log_test(f"Sort {sort_by} {sort_order}", success, details)
            except Exception as e:
                self.log_test(f"Sort {sort_by} {sort_order}", False, f"Exception: {str(e)}")

    def run_all_tests(self):
        """Run all API tests"""
        print("🚀 Starting LaptopScout API Tests...")
        print(f"Testing against: {self.base_url}")
        print("=" * 60)
        
        # Basic connectivity
        if not self.test_api_root():
            print("❌ API root endpoint failed - stopping tests")
            return False
        
        # Core functionality tests
        self.test_get_laptops()
        self.test_get_filter_options()
        self.test_smart_search()
        self.test_advanced_search()
        self.test_laptop_sorting()
        
        # Feature tests
        self.test_wishlist_functionality()
        self.test_compare_functionality()
        
        # Print summary
        print("\n" + "=" * 60)
        print(f"📊 Test Summary: {self.tests_passed}/{self.tests_run} tests passed")
        
        if self.tests_passed == self.tests_run:
            print("🎉 All tests passed!")
            return True
        else:
            failed_tests = [test for test in self.test_results if not test['success']]
            print(f"❌ {len(failed_tests)} tests failed:")
            for test in failed_tests:
                print(f"   - {test['name']}: {test['details']}")
            return False

def main():
    tester = LaptopScoutAPITester()
    success = tester.run_all_tests()
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())
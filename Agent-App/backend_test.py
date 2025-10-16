import requests
import sys
import json
import io
from datetime import datetime

class AgentManagerAPITester:
    def __init__(self, base_url="https://agent-manager-5.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.admin_token = None
        self.agent_token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.created_agents = []

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None, files=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        
        if headers:
            test_headers.update(headers)
        
        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers)
            elif method == 'POST':
                if files:
                    # Remove Content-Type for file uploads
                    test_headers.pop('Content-Type', None)
                    response = requests.post(url, files=files, headers=test_headers)
                else:
                    response = requests.post(url, json=data, headers=test_headers)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    return success, response.json()
                except:
                    return success, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    error_detail = response.json()
                    print(f"   Error: {error_detail}")
                except:
                    print(f"   Response: {response.text}")
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_admin_login(self):
        """Test admin login"""
        success, response = self.run_test(
            "Admin Login",
            "POST",
            "auth/login",
            200,
            data={"email": "admin@example.com", "password": "adminpassword"}
        )
        if success and 'access_token' in response:
            self.admin_token = response['access_token']
            print(f"   Admin user: {response['user']['name']} ({response['user']['role']})")
            return True
        return False

    def test_admin_login_invalid(self):
        """Test admin login with invalid credentials"""
        success, response = self.run_test(
            "Admin Login (Invalid Credentials)",
            "POST",
            "auth/login",
            401,
            data={"email": "admin@example.com", "password": "wrongpassword"}
        )
        return success

    def test_get_me_admin(self):
        """Test get current user for admin"""
        headers = {'Authorization': f'Bearer {self.admin_token}'}
        success, response = self.run_test(
            "Get Current User (Admin)",
            "GET",
            "auth/me",
            200,
            headers=headers
        )
        return success

    def test_create_agent(self, name, email, mobile, password):
        """Test creating an agent"""
        headers = {'Authorization': f'Bearer {self.admin_token}'}
        success, response = self.run_test(
            f"Create Agent ({name})",
            "POST",
            "agents",
            200,
            data={
                "name": name,
                "email": email,
                "mobile": mobile,
                "password": password
            },
            headers=headers
        )
        if success:
            self.created_agents.append(response)
            return response['id']
        return None

    def test_create_agent_duplicate_email(self):
        """Test creating agent with duplicate email"""
        headers = {'Authorization': f'Bearer {self.admin_token}'}
        success, response = self.run_test(
            "Create Agent (Duplicate Email)",
            "POST",
            "agents",
            400,
            data={
                "name": "Duplicate User",
                "email": "john@example.com",  # Using existing email
                "mobile": "9876543210",
                "password": "password123"
            },
            headers=headers
        )
        return success

    def test_create_agent_invalid_mobile(self):
        """Test creating agent with invalid mobile"""
        headers = {'Authorization': f'Bearer {self.admin_token}'}
        success, response = self.run_test(
            "Create Agent (Invalid Mobile)",
            "POST",
            "agents",
            422,  # Validation error
            data={
                "name": "Invalid Mobile User",
                "email": "invalid@example.com",
                "mobile": "123",  # Too short
                "password": "password123"
            },
            headers=headers
        )
        return success

    def test_get_agents(self):
        """Test getting all agents"""
        headers = {'Authorization': f'Bearer {self.admin_token}'}
        success, response = self.run_test(
            "Get All Agents",
            "GET",
            "agents",
            200,
            headers=headers
        )
        if success:
            print(f"   Found {len(response)} agents")
        return success

    def test_agent_login(self, email, password):
        """Test agent login"""
        success, response = self.run_test(
            f"Agent Login ({email})",
            "POST",
            "auth/login",
            200,
            data={"email": email, "password": password}
        )
        if success and 'access_token' in response:
            self.agent_token = response['access_token']
            print(f"   Agent user: {response['user']['name']} ({response['user']['role']})")
            return True
        return False

    def test_upload_csv(self):
        """Test CSV upload functionality"""
        # Create test CSV data
        csv_content = """FirstName,Phone,Notes
John Doe,1234567890,Test note 1
Jane Smith,2345678901,Test note 2
Bob Johnson,3456789012,Test note 3
Alice Brown,4567890123,Test note 4
Charlie Wilson,5678901234,Test note 5
Diana Davis,6789012345,Test note 6
Eve Miller,7890123456,Test note 7
Frank Garcia,8901234567,Test note 8
Grace Lee,9012345678,Test note 9
Henry Taylor,0123456789,Test note 10"""

        headers = {'Authorization': f'Bearer {self.admin_token}'}
        files = {'file': ('test_data.csv', csv_content, 'text/csv')}
        
        success, response = self.run_test(
            "Upload CSV",
            "POST",
            "upload-csv",
            200,
            headers=headers,
            files=files
        )
        if success:
            print(f"   Uploaded {response['total_records']} records")
            print(f"   Distributed among {response['agents_count']} agents")
            print(f"   Distribution: {response['distributions']}")
        return success

    def test_upload_invalid_file(self):
        """Test uploading invalid file format"""
        headers = {'Authorization': f'Bearer {self.admin_token}'}
        files = {'file': ('test.txt', 'invalid content', 'text/plain')}
        
        success, response = self.run_test(
            "Upload Invalid File",
            "POST",
            "upload-csv",
            400,
            headers=headers,
            files=files
        )
        return success

    def test_upload_csv_missing_columns(self):
        """Test CSV upload with missing required columns"""
        csv_content = """Name,Email
John Doe,john@example.com"""

        headers = {'Authorization': f'Bearer {self.admin_token}'}
        files = {'file': ('invalid.csv', csv_content, 'text/csv')}
        
        success, response = self.run_test(
            "Upload CSV (Missing Columns)",
            "POST",
            "upload-csv",
            400,
            headers=headers,
            files=files
        )
        return success

    def test_get_all_distributions(self):
        """Test getting all distributions (admin only)"""
        headers = {'Authorization': f'Bearer {self.admin_token}'}
        success, response = self.run_test(
            "Get All Distributions",
            "GET",
            "distributions",
            200,
            headers=headers
        )
        if success:
            print(f"   Found {len(response)} distribution records")
        return success

    def test_get_my_distributions(self):
        """Test getting agent's own distributions"""
        headers = {'Authorization': f'Bearer {self.agent_token}'}
        success, response = self.run_test(
            "Get My Distributions",
            "GET",
            "distributions/my-lists",
            200,
            headers=headers
        )
        if success:
            print(f"   Agent has {len(response)} assigned records")
        return success

    def test_unauthorized_access(self):
        """Test unauthorized access to protected routes"""
        success, response = self.run_test(
            "Unauthorized Access to Agents",
            "GET",
            "agents",
            401  # Should require authentication
        )
        return success

    def test_agent_access_admin_route(self):
        """Test agent trying to access admin-only route"""
        headers = {'Authorization': f'Bearer {self.agent_token}'}
        success, response = self.run_test(
            "Agent Access to Admin Route",
            "GET",
            "agents",
            403,  # Should be forbidden
            headers=headers
        )
        return success

def main():
    print("🚀 Starting Agent Manager API Tests")
    print("=" * 50)
    
    tester = AgentManagerAPITester()
    
    # Test admin authentication
    if not tester.test_admin_login():
        print("❌ Admin login failed, stopping tests")
        return 1
    
    # Test invalid login
    tester.test_admin_login_invalid()
    
    # Test get current user
    tester.test_get_me_admin()
    
    # Test unauthorized access
    tester.test_unauthorized_access()
    
    # Test agent creation
    agent1_id = tester.test_create_agent("John Doe", "john@example.com", "1234567890", "password123")
    agent2_id = tester.test_create_agent("Jane Smith", "jane@example.com", "2345678901", "password123")
    agent3_id = tester.test_create_agent("Bob Johnson", "bob@example.com", "3456789012", "password123")
    
    # Test agent creation validations
    tester.test_create_agent_duplicate_email()
    tester.test_create_agent_invalid_mobile()
    
    # Test getting agents
    tester.test_get_agents()
    
    # Test agent login
    if not tester.test_agent_login("john@example.com", "password123"):
        print("❌ Agent login failed")
    
    # Test agent trying to access admin route
    tester.test_agent_access_admin_route()
    
    # Test CSV upload functionality
    tester.test_upload_csv()
    tester.test_upload_invalid_file()
    tester.test_upload_csv_missing_columns()
    
    # Test distribution retrieval
    tester.test_get_all_distributions()
    tester.test_get_my_distributions()
    
    # Print final results
    print("\n" + "=" * 50)
    print(f"📊 Test Results: {tester.tests_passed}/{tester.tests_run} passed")
    
    if tester.tests_passed == tester.tests_run:
        print("🎉 All tests passed!")
        return 0
    else:
        print(f"⚠️  {tester.tests_run - tester.tests_passed} tests failed")
        return 1

if __name__ == "__main__":
    sys.exit(main())
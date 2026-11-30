// Simple test script to check if dashboard endpoints are working
const axios = require('axios');

const API_BASE_URL = 'http://localhost:5000/api';

// Test admin login and dashboard access
async function testDashboard() {
    try {
        console.log('Testing dashboard endpoints...');
        
        // First, try to login as admin
        const loginResponse = await axios.post(`${API_BASE_URL}/auth/login`, {
            email: 'admin@marketplace.com',
            password: 'admin123'
        });
        
        console.log('Admin login successful');
        const token = loginResponse.data.token;
        
        // Test admin dashboard endpoint
        const dashboardResponse = await axios.get(`${API_BASE_URL}/admin/dashboard`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        console.log('Admin dashboard endpoint working:', dashboardResponse.data);
        
        // Test vendor dashboard endpoint (should fail for admin)
        try {
            const vendorResponse = await axios.get(`${API_BASE_URL}/vendor/dashboard`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            console.log('Vendor dashboard response:', vendorResponse.data);
        } catch (error) {
            console.log('Vendor dashboard correctly denied for admin user');
        }
        
    } catch (error) {
        console.error('Test failed:', error.response?.data || error.message);
    }
}

// Run the test
testDashboard();
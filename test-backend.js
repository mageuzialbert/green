const axios = require('axios');

const BASE_URL = 'http://localhost:5000/api';

async function testBackend() {
  console.log('🧪 Testing Ubuntu AfyaLink Backend...\n');

  try {
    // Test health endpoint
    console.log('1. Testing Health Check...');
    const healthResponse = await axios.get(`${BASE_URL.replace('/api', '')}/health`);
    console.log('✅ Health Check:', healthResponse.data);

    // Test auth endpoints
    console.log('\n2. Testing Authentication Endpoints...');
    
    // Test registration
    try {
      const registerResponse = await axios.post(`${BASE_URL}/auth/register`, {
        firstName: 'Test',
        lastName: 'User',
        email: 'test@example.com',
        password: 'testpassword123',
        confirmPassword: 'testpassword123',
        role: 'VIEWER'
      });
      console.log('✅ Registration:', registerResponse.data.message);
    } catch (error) {
      if (error.response?.status === 400 && error.response.data.error.includes('already exists')) {
        console.log('✅ Registration: User already exists (expected)');
      } else {
        console.log('❌ Registration Error:', error.response?.data?.error || error.message);
      }
    }

    // Test login
    try {
      const loginResponse = await axios.post(`${BASE_URL}/auth/login`, {
        email: 'test@example.com',
        password: 'testpassword123'
      });
      console.log('✅ Login:', loginResponse.data.message);
      
      const token = loginResponse.data.data.session.access_token;
      
      // Test authenticated endpoints
      console.log('\n3. Testing Authenticated Endpoints...');
      
      const headers = { Authorization: `Bearer ${token}` };
      
      // Test facilities endpoint
      try {
        const facilitiesResponse = await axios.get(`${BASE_URL}/facilities`, { headers });
        console.log('✅ Facilities:', `Found ${facilitiesResponse.data.data?.length || 0} facilities`);
      } catch (error) {
        console.log('❌ Facilities Error:', error.response?.data?.error || error.message);
      }
      
      // Test solar systems endpoint
      try {
        const solarSystemsResponse = await axios.get(`${BASE_URL}/solar-systems`, { headers });
        console.log('✅ Solar Systems:', `Found ${solarSystemsResponse.data.data?.length || 0} systems`);
      } catch (error) {
        console.log('❌ Solar Systems Error:', error.response?.data?.error || error.message);
      }
      
      // Test payments endpoint
      try {
        const paymentsResponse = await axios.get(`${BASE_URL}/payments`, { headers });
        console.log('✅ Payments:', `Found ${paymentsResponse.data.data?.length || 0} payments`);
      } catch (error) {
        console.log('❌ Payments Error:', error.response?.data?.error || error.message);
      }
      
      // Test carbon credits endpoint
      try {
        const carbonCreditsResponse = await axios.get(`${BASE_URL}/carbon-credits`, { headers });
        console.log('✅ Carbon Credits:', `Found ${carbonCreditsResponse.data.data?.length || 0} credits`);
      } catch (error) {
        console.log('❌ Carbon Credits Error:', error.response?.data?.error || error.message);
      }
      
      // Test maintenance endpoint
      try {
        const maintenanceResponse = await axios.get(`${BASE_URL}/maintenance`, { headers });
        console.log('✅ Maintenance:', `Found ${maintenanceResponse.data.data?.length || 0} records`);
      } catch (error) {
        console.log('❌ Maintenance Error:', error.response?.data?.error || error.message);
      }
      
    } catch (error) {
      console.log('❌ Login Error:', error.response?.data?.error || error.message);
    }

    console.log('\n🎉 Backend testing completed!');
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
    if (error.code === 'ECONNREFUSED') {
      console.log('💡 Make sure the backend server is running on port 5000');
    }
  }
}

// Run the test
testBackend();


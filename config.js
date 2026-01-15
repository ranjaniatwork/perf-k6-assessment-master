export default {
  // Base API URL
  "baseURL": "https://api.polanji.com",
  
  // Authentication credentials
  "credentials": {
    "username": "performancetest09@gmail.com",
    "password": "user123456"
  },
  
  // Test data - Add more IDs as needed for different endpoints
  "courseId": 19,
  "userId": 13,
  "enrollmentId": 1, // Example: for enrollment-related endpoints
  "searchQuery": "programming", // Example: for search endpoints
  
  // Load test configuration
  "loadTest": {
    "stages": [
      { "duration": "5s", "target": 5 },
      { "duration": "10s", "target": 5 },
      { "duration": "5s", "target": 0 }
    ]
  },
  
  // Stress test configuration
  "stressTest": {
    "stages": [
      { "duration": "2m", "target": 100 },
      { "duration": "5m", "target": 100 },
      { "duration": "2m", "target": 200 },
      { "duration": "5m", "target": 200 },
      { "duration": "2m", "target": 300 },
      { "duration": "5m", "target": 300 },
      { "duration": "10m", "target": 0 }
    ]
  },
  
  // Spike test configuration
  "spikeTest": {
    "stages": [
      { "duration": "10s", "target": 100 },
      { "duration": "1m", "target": 100 },
      { "duration": "10s", "target": 1400 },
      { "duration": "3m", "target": 1400 },
      { "duration": "10s", "target": 100 },
      { "duration": "3m", "target": 100 },
      { "duration": "10s", "target": 0 }
    ]
  },
  
  // Soak test configuration (long duration)
  "soakTest": {
    "stages": [
      { "duration": "2m", "target": 400 },
      { "duration": "3h56m", "target": 400 },
      { "duration": "2m", "target": 0 }
    ]
  }
};
# Quick Reference Guide

## 🚀 Common Commands

```bash
# Run default load test
k6 run .\src\endpointTest.js

# Run with custom VUs and duration
k6 run --vus 10 --duration 30s .\src\endpointTest.js

# Run smoke test (validation)
k6 run .\examples\smokeTest.js

# Run stress test
k6 run .\examples\stressTest.js

# Run spike test
k6 run .\examples\spikeTest.js

# Run single iteration (debugging)
k6 run --vus 1 --iterations 1 .\src\endpointTest.js

# Generate JSON results
k6 run --out json=results.json .\src\endpointTest.js

# Run with detailed output
k6 run --verbose .\src\endpointTest.js
```

## ➕ Add New Endpoint (30 seconds)

**File**: `src/endpoints.config.js`

```javascript
{
    name: 'yourEndpointName',        // Required: unique identifier
    method: 'GET',                    // Required: HTTP method
    path: '/your/path',               // Required: URL path
    requiresAuth: true,               // Required: needs auth token?
    group: 'yourGroup',               // Optional: logical grouping
    enabled: true,                    // Optional: include in tests?
    body: (config) => ({ /* ... */ }),// Optional: request body
    validate: (r) => r.status === 200 // Optional: custom validation
}
```

## ⚙️ Configure Execution Mode

**File**: `src/endpoints.config.js`

```javascript
export const executionConfig = {
    mode: 'mixed',  // 'parallel' | 'sequential' | 'mixed'
    
    groups: {
        yourGroup: {
            mode: 'parallel',  // or 'sequential'
            enabled: true      // or false to disable
        }
    }
};
```

## 🎯 Endpoint Patterns

### GET Request
```javascript
{
    name: 'getItem',
    method: 'GET',
    path: '/items/${config.itemId}',
    requiresAuth: true,
    group: 'items',
    enabled: true
}
```

### POST Request
```javascript
{
    name: 'createItem',
    method: 'POST',
    path: '/items',
    requiresAuth: true,
    group: 'items',
    enabled: true,
    body: (config) => ({
        name: 'New Item',
        user_id: config.userId
    })
}
```

### With Custom Validation
```javascript
{
    name: 'searchItems',
    method: 'GET',
    path: '/items/search?q=${config.searchQuery}',
    requiresAuth: false,
    group: 'search',
    enabled: true,
    validate: (response) => {
        return response.status === 200 && 
               response.json().results.length > 0;
    }
}
```

## 🔧 Configuration Files

### Add Test Data
**File**: `config.js`

```javascript
export default {
    baseURL: "https://api.example.com",
    credentials: {
        username: "test@example.com",
        password: "password123"
    },
    
    // Add your test data here
    itemId: 123,
    userId: 456,
    searchQuery: "test",
    // ... more data
};
```

### Change Test Type
**File**: `src/endpointTest.js`

```javascript
export const options = {
    stages: config.loadTest.stages,  // Change to stressTest, spikeTest, etc.
    
    thresholds: {
        http_req_duration: ['p(95)<500'],
        http_req_failed: ['rate<0.1'],
    },
};
```

## 📊 Execution Modes

### Parallel (Fastest)
```javascript
executionConfig = {
    mode: 'parallel',  // All endpoints execute simultaneously
    groups: { /* ... */ }
}
```

### Sequential (Realistic Flow)
```javascript
executionConfig = {
    mode: 'sequential',  // Endpoints execute one by one
    groups: { /* ... */ }
}
```

### Mixed (Best of Both)
```javascript
executionConfig = {
    mode: 'mixed',  // Each group uses its own mode
    groups: {
        auth: { mode: 'sequential', enabled: true },
        api: { mode: 'parallel', enabled: true }
    }
}
```

## 🎛️ Test Stages

### Load Test (Default)
```javascript
stages: [
    { duration: '5s', target: 5 },
    { duration: '10s', target: 5 },
    { duration: '5s', target: 0 }
]
```

### Stress Test
```javascript
stages: [
    { duration: '2m', target: 100 },
    { duration: '5m', target: 100 },
    { duration: '2m', target: 200 },
    { duration: '5m', target: 200 },
    { duration: '2m', target: 300 },
    { duration: '5m', target: 300 },
    { duration: '10m', target: 0 }
]
```

### Spike Test
```javascript
stages: [
    { duration: '10s', target: 100 },
    { duration: '1m', target: 100 },
    { duration: '10s', target: 1400 },  // Sudden spike
    { duration: '3m', target: 1400 },
    { duration: '10s', target: 100 },
    { duration: '3m', target: 100 },
    { duration: '10s', target: 0 }
]
```

## 🐛 Troubleshooting

### Test Not Running
```bash
# Check k6 installation
k6 version

# Verify file paths
cd "c:\Users\...\perf-k6-assessment-master"
k6 run .\src\endpointTest.js
```

### No Endpoints Executing
```javascript
// Check enabled flags in src/endpoints.config.js
enabled: true  // Make sure this is set

// Check group configuration
groups: {
    yourGroup: {
        enabled: true  // And this too
    }
}
```

### Authentication Errors
```javascript
// Verify credentials in config.js
credentials: {
    username: "correct@email.com",
    password: "correctPassword"
}

// Check if endpoint needs auth
requiresAuth: true  // Set correctly
```

### Path Variables Not Working
```javascript
// Add variable to config.js
userId: 123

// Use in path with ${config.variable}
path: '/users/${config.userId}'
```

## 📁 File Structure

```
perf-k6-assessment-master/
├── src/
│   ├── endpointTest.js         ← Main test file
│   ├── endpoints.config.js     ← Add endpoints here
│   └── endpointExecutor.js     ← Framework (don't modify)
├── examples/
│   ├── smokeTest.js
│   ├── stressTest.js
│   ├── spikeTest.js
│   └── customTest.js
├── docs/
│   ├── ADDING_ENDPOINTS.md     ← Detailed guide
│   └── ARCHITECTURE.md          ← System design
├── config.js                    ← Global config
├── auth.js                      ← Authentication
└── readme.md                    ← Full documentation
```

## 💡 Tips

### Starting New Tests
1. Run smoke test first: `k6 run .\examples\smokeTest.js`
2. Check results for errors
3. Gradually increase load
4. Monitor system resources

### Adding Many Endpoints
1. Plan your groups first
2. Add endpoints to config file
3. Enable one group at a time
4. Test incrementally

### Performance Tuning
1. Use parallel mode for independent endpoints
2. Use sequential mode for dependent operations
3. Disable unnecessary endpoints
4. Adjust thresholds based on requirements

### Best Practices
- ✅ Use descriptive endpoint names
- ✅ Group related endpoints together
- ✅ Start with low VU counts
- ✅ Disable destructive operations by default
- ✅ Add custom validation for critical endpoints
- ✅ Document any special configurations

## 📖 Further Reading

- **README.md**: Complete framework documentation
- **docs/ADDING_ENDPOINTS.md**: Step-by-step endpoint guide
- **docs/ARCHITECTURE.md**: System architecture details
- **examples/README.md**: Example test scenarios

## 🆘 Quick Help

| Need to... | Do this... |
|------------|------------|
| Add endpoint | Edit `src/endpoints.config.js` |
| Change execution mode | Edit `executionConfig` in `endpoints.config.js` |
| Update credentials | Edit `config.js` |
| Run test | `k6 run .\src\endpointTest.js` |
| Validate setup | `k6 run .\examples\smokeTest.js` |
| Disable endpoint | Set `enabled: false` |
| Debug single request | `k6 run --vus 1 --iterations 1 .\src\endpointTest.js` |

## ⚡ Quick Start (3 Steps)

```bash
# 1. Validate setup
k6 run .\examples\smokeTest.js

# 2. Add your endpoints to src/endpoints.config.js
# (Use examples in the file as templates)

# 3. Run your test
k6 run .\src\endpointTest.js
```

That's it! You're ready to test 100+ endpoints! 🎉

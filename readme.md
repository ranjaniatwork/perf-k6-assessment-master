# K6 Performance Testing Framework

An improved, scalable k6 performance testing framework that supports 100+ endpoints with configurable parallel and sequential execution.

## Features

### Performance Testing
✅ **Scalable Architecture**: Easily support 100+ endpoints with minimal code duplication  
✅ **Configurable Execution**: Choose between parallel, sequential, or mixed execution modes  
✅ **Reusable Components**: Modular design for endpoint definitions and execution logic  
✅ **Authentication Caching**: Efficient token management to reduce login overhead  
✅ **Validation Support**: Built-in response validation with custom validators  
✅ **Grouped Endpoints**: Organize endpoints by logical groups (courses, users, enrollment, etc.)  
✅ **Multiple Test Types**: Pre-configured for load, stress, spike, and soak tests

### Chaos Engineering
🔥 **Error Injection**: Randomly inject 5xx errors to test error handling  
🔥 **Latency Injection**: Add artificial delays to simulate poor network conditions  
🔥 **Intermittent Failures**: Sporadic failures to test retry mechanisms  
🔥 **Gradual Degradation**: Progressive failure increases to test auto-scaling  
🔥 **Circuit Breaker**: Validate circuit breaker patterns and fail-fast behavior  

## Quick Start

### Installation
```bash
# Install k6 (if not already installed)
# Windows (using Chocolatey)
choco install k6

# macOS
brew install k6

# Linux
sudo gpg -k
sudo gpg --no-default-keyring --keyring /usr/share/keyrings/k6-archive-keyring.gpg --keyserver hkp://keyserver.ubuntu.com:80 --recv-keys C5AD17C747E3415A3642D57D77C6C491D6AC1D69
echo "deb [signed-by=/usr/share/keyrings/k6-archive-keyring.gpg] https://dl.k6.io/deb stable main" | sudo tee /etc/apt/sources.list.d/k6.list
sudo apt-get update
sudo apt-get install k6
```

### Execute Tests
```bash
# Run the default load test
k6 run .\src\endpointTest.js

# Run with custom VU count and duration
k6 run --vus 10 --duration 30s .\src\endpointTest.js

# Run stress test
k6 run --stage "2m:100,5m:100,2m:200,5m:200" .\src\endpointTest.js

# Generate HTML report
k6 run --out json=results.json .\src\endpointTest.js

# Run chaos experiments
k6 run .\chaos_experiment\tests\errorInjection.js
k6 run .\chaos_experiment\tests\circuitBreaker.js
```

## Project Structure

```
perf-k6-assessment-master/
├── auth.js                          # Authentication logic
├── config.js                        # Global configuration
├── readme.md                        # This file
├── src/
│   ├── endpointTest.js             # Main test execution file
│   ├── endpoints.config.js         # Endpoint definitions
│   └── endpointExecutor.js         # Execution framework
├── chaos_experiment/                # Chaos engineering tests
│   ├── chaos.config.js             # Chaos experiment configurations
│   ├── chaosExecutor.js            # Chaos injection utilities
│   ├── README.md                   # Chaos engineering guide
│   └── tests/                      # Chaos test scenarios
│       ├── errorInjection.js       # Random error injection
│       ├── latencyInjection.js     # Network latency simulation
│       ├── intermittentFailures.js # Sporadic failure testing
│       ├── gradualDegradation.js   # Progressive degradation
│       └── circuitBreaker.js       # Circuit breaker validation
├── examples/                        # Example test scenarios
│   ├── smokeTest.js
│   ├── stressTest.js
│   ├── spikeTest.js
│   └── customTest.js
└── .github/
    └── workflows/                   # GitHub Actions workflows
        ├── k6-tests.yml            # Main CI/CD tests
        ├── k6-scheduled.yml        # Scheduled performance tests
        ├── k6-cloud.yml            # K6 Cloud integration
        ├── chaos-tests.yml         # Chaos engineering tests
        └── chaos-resilience-validation.yml  # Pre-release validation
```

## How to Add New Endpoints

Adding new endpoints is simple and requires NO code duplication. Just add a configuration object to the `endpoints` array in [src/endpoints.config.js](src/endpoints.config.js):

### Example 1: Simple GET Request
```javascript
{
    name: 'getUserProfile',
    method: 'GET',
    path: '/users/${config.userId}',
    requiresAuth: true,
    group: 'users',
    enabled: true,
    validate: (response) => response.status === 200
}
```

### Example 2: POST Request with Body
```javascript
{
    name: 'createCourse',
    method: 'POST',
    path: '/courses',
    requiresAuth: true,
    group: 'courses',
    enabled: true,
    body: (config) => ({
        title: 'New Course',
        description: 'Course Description',
        instructor_id: config.userId
    }),
    validate: (response) => response.status === 201
}
```

### Example 3: Endpoint with Custom Validation
```javascript
{
    name: 'searchCourses',
    method: 'GET',
    path: '/courses/search?q=${config.searchQuery}',
    requiresAuth: false,
    group: 'search',
    enabled: true,
    validate: (response) => {
        return response.status === 200 && 
               response.json().results !== undefined;
    }
}
```

## Endpoint Configuration Reference

Each endpoint configuration supports the following properties:

| Property | Type | Required | Description |
|----------|------|----------|-------------|
| `name` | string | Yes | Unique identifier for the endpoint |
| `method` | string | Yes | HTTP method (GET, POST, PUT, DELETE, etc.) |
| `path` | string | Yes | API endpoint path (supports ${config.variable} interpolation) |
| `requiresAuth` | boolean | Yes | Whether authentication token is needed |
| `group` | string | No | Logical grouping for organizing endpoints |
| `enabled` | boolean | No | Whether to include in test execution (default: true) |
| `body` | object/function | No | Request body (use function for dynamic values) |
| `headers` | object | No | Additional custom headers |
| `params` | object | No | Query parameters |
| `validate` | function | No | Custom validation function for response |

## Execution Modes

Configure how endpoints are executed by modifying the `executionConfig` in [src/endpoints.config.js](src/endpoints.config.js):

### Parallel Execution (Default)
Executes all enabled endpoints simultaneously using k6's batch requests:
```javascript
executionConfig = {
    mode: 'parallel',
    groups: { /* ... */ }
}
```

### Sequential Execution
Executes endpoints one after another:
```javascript
executionConfig = {
    mode: 'sequential',
    groups: { /* ... */ }
}
```

### Mixed Execution
Execute different groups with different strategies:
```javascript
executionConfig = {
    mode: 'mixed',
    groups: {
        courses: {
            mode: 'sequential',  // Execute course endpoints sequentially
            enabled: true
        },
        users: {
            mode: 'parallel',    // Execute user endpoints in parallel
            enabled: true
        }
    }
}
```

## Configuration

### Update Global Config
Modify [config.js](config.js) to update:
- Base URL
- Authentication credentials
- Test data (IDs, search queries, etc.)
- Load test stages
- Stress test stages
- Spike test stages
- Soak test stages

### Test Types

**Load Test** (Default):
```javascript
loadTest: {
    stages: [
        { duration: '5s', target: 5 },
        { duration: '10s', target: 5 },
        { duration: '5s', target: 0 }
    ]
}
```

**Stress Test**:
```javascript
stressTest: {
    stages: [
        { duration: '2m', target: 100 },
        { duration: '5m', target: 100 },
        { duration: '2m', target: 200 },
        { duration: '5m', target: 200 },
        { duration: '2m', target: 300 },
        { duration: '5m', target: 300 },
        { duration: '10m', target: 0 }
    ]
}
```

## Advanced Features

### Authentication Caching
The framework automatically caches authentication tokens for 5 minutes to reduce login overhead and improve performance.

### Path Interpolation
Use `${config.variable}` in paths to dynamically insert values:
```javascript
path: '/courses/${config.courseId}/lessons/${config.lessonId}'
```

### Custom Validation
Provide custom validation functions for complex response checks:
```javascript
validate: (response) => {
    const json = response.json();
    return response.status === 200 && 
           json.data.length > 0 &&
           json.data[0].id !== null;
}
```

### Group Management
Organize endpoints into logical groups and control their execution:
```javascript
groups: {
    courses: {
        mode: 'sequential',
        enabled: true
    },
    users: {
        mode: 'parallel',
        enabled: false  // Disable entire group
    }
}
```

## Performance Optimization Tips

1. **Use Parallel Execution**: For independent endpoints, parallel execution is faster
2. **Cache Authentication**: The framework automatically caches tokens
3. **Group Related Endpoints**: Organize endpoints by feature for better control
4. **Disable Unused Endpoints**: Set `enabled: false` for endpoints not needed in a test
5. **Use Thresholds**: Define performance thresholds in the test options

## Monitoring & Results

### View Real-time Results
k6 displays real-time metrics during test execution:
- HTTP request duration (p95, p99)
- Request rate
- Failure rate
- Virtual users

### Generate Reports
```bash
# JSON output
k6 run --out json=results.json .\src\endpointTest.js

# InfluxDB output
k6 run --out influxdb=http://localhost:8086/k6 .\src\endpointTest.js

# Cloud output (requires k6 cloud account)
k6 run --out cloud .\src\endpointTest.js
```

## Best Practices

### Performance Testing
1. **Start Small**: Begin with a few VUs and gradually increase
2. **Use Realistic Data**: Update config.js with production-like test data
3. **Monitor System Resources**: Watch CPU, memory, and network during tests
4. **Set Thresholds**: Define acceptable performance criteria
5. **Run Multiple Test Types**: Load, stress, spike, and soak tests provide different insights
6. **Version Control**: Keep endpoint configurations in version control
7. **Document Endpoints**: Add clear names and validation logic

### Chaos Engineering
1. **Start Small**: Begin with low failure rates (10-20%)
2. **Test in Isolation**: Run one chaos type at a time initially
3. **Monitor During Tests**: Watch application logs and system metrics
4. **Automate Regular Testing**: Use GitHub Actions for scheduled chaos tests
5. **Document Findings**: Record unexpected behaviors and recovery times
6. **Safety First**: Start in development/staging environments

## Chaos Engineering

### Quick Start
```bash
# Run error injection chaos test
k6 run .\chaos_experiment\tests\errorInjection.js

# Run latency injection test
k6 run .\chaos_experiment\tests\latencyInjection.js

# Run circuit breaker test
k6 run .\chaos_experiment\tests\circuitBreaker.js
```

### Available Chaos Tests

| Test | Chaos Type | Purpose |
|------|------------|---------|
| **Error Injection** | Random 5xx errors (20% rate) | Validate error handling & retry logic |
| **Latency Injection** | 1-5s delays (30% rate) | Test timeout handling & performance |
| **Intermittent Failures** | Sporadic failures (15% rate) | Validate retry mechanisms & idempotency |
| **Gradual Degradation** | 5% → 50% failure increase | Test auto-scaling & graceful degradation |
| **Circuit Breaker** | Consecutive failure triggers | Validate circuit breaker pattern |

### What Chaos Engineering Validates
- ✅ Error handling mechanisms
- ✅ Retry and fallback strategies
- ✅ Circuit breaker patterns
- ✅ Timeout configurations
- ✅ Service resilience under failures
- ✅ Recovery time measurements
- ✅ Graceful degradation behavior

**📚 Full Documentation:** See [chaos_experiment/README.md](chaos_experiment/README.md)

## Troubleshooting

### Performance Testing Issues

### Authentication Failures
- Verify credentials in config.js
- Check if the login endpoint is accessible
- Ensure the token format matches API expectations

### Endpoint Not Executing
- Verify `enabled: true` in endpoint configuration
- Check if the group is enabled in executionConfig
- Ensure the path interpolation is correct

### Performance Issues
- Reduce VU count if system resources are maxed
- Use parallel execution for independent endpoints
- Check network latency between test machine and API

### Chaos Testing Issues

#### No Chaos Injections Occurring
- Verify `enabled: true` in [chaos_experiment/chaos.config.js](chaos_experiment/chaos.config.js)
- Check experiment timing (`startAfter`, `duration`)
- Ensure test runs long enough to trigger chaos

#### All Requests Failing
- Reduce `errorRate` in chaos.config.js (try 0.1 for 10%)
- Check safety limits (`maxErrorRate`)
- Verify chaos is appropriate for test type

#### Circuit Breaker Not Opening
- Increase `failureRate` to ensure failures occur
- Verify `consecutiveFailures` threshold is reachable
- Ensure test duration is sufficient

**See [chaos_experiment/README.md](chaos_experiment/README.md) for detailed troubleshooting**

## GitHub Actions Automation

### Performance Tests
- **On PR:** Automatic smoke tests
- **On Push (main):** Load tests
- **Manual Trigger:** Stress, spike, or custom tests
- **Scheduled:** Daily comprehensive test suite

### Chaos Engineering Tests
- **Manual Trigger:** Run specific chaos experiments
- **Scheduled:** Weekly resilience validation (Sundays 3 AM UTC)
- **Pre-Release:** Resilience validation before deployments

**Run Manually:**
```bash
# Via GitHub CLI
gh workflow run chaos-tests.yml -f chaos_test=all
gh workflow run chaos-tests.yml -f chaos_test=error-injection
gh workflow run chaos-resilience-validation.yml -f release_version=v1.0.0
```

**📚 Full Workflow Documentation:** See [.github/workflows/README.md](.github/workflows/README.md)

## Examples

See [src/endpoints.config.js](src/endpoints.config.js) for commented examples of various endpoint types, including:
- GET requests
- POST requests with dynamic bodies
- PUT/DELETE operations
- Endpoints with custom validation
- Endpoints with query parameters
- Public endpoints (no auth required)

## Contributing

To contribute improvements:
1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is available for use in performance testing scenarios.

---

**Need Help?**  
- [k6 Documentation](https://k6.io/docs/)  
- [k6 Community Forum](https://community.k6.io/)  
- [k6 Examples](https://k6.io/docs/examples/)


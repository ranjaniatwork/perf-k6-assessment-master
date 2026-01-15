# Framework Architecture

## Overview

This k6 performance testing framework is designed to scale to 100+ endpoints with minimal code duplication through a configuration-driven approach.

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                      K6 Test Execution                          │
│                    (src/endpointTest.js)                        │
└────────────────┬────────────────────────────────────────────────┘
                 │
                 │ imports & uses
                 │
┌────────────────▼────────────────────────────────────────────────┐
│              Endpoint Executor Framework                        │
│              (src/endpointExecutor.js)                          │
│                                                                 │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  executeWithConfig()                                    │   │
│  │  • Reads execution configuration                       │   │
│  │  • Groups endpoints                                     │   │
│  │  • Routes to sequential or parallel execution          │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
│  ┌──────────────────────┐    ┌──────────────────────────┐      │
│  │ executeSequential()  │    │  executeParallel()       │      │
│  │ • Runs endpoints     │    │  • Batches requests      │      │
│  │   one by one         │    │  • Concurrent execution  │      │
│  └──────────────────────┘    └──────────────────────────┘      │
│                                                                 │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  executeEndpoint()                                      │   │
│  │  • Handles auth token                                   │   │
│  │  • Interpolates path variables                          │   │
│  │  • Builds request                                       │   │
│  │  • Validates response                                   │   │
│  └─────────────────────────────────────────────────────────┘   │
└────────────────┬────────────────────────────────────────────────┘
                 │
                 │ reads configuration from
                 │
┌────────────────▼────────────────────────────────────────────────┐
│          Endpoints Configuration                               │
│          (src/endpoints.config.js)                             │
│                                                                │
│  ┌──────────────────────────────────────────────────────────┐ │
│  │  endpoints = [                                           │ │
│  │    { name, method, path, requiresAuth, group, ... },    │ │
│  │    { name, method, path, requiresAuth, group, ... },    │ │
│  │    ... // 100+ endpoints                                │ │
│  │  ]                                                       │ │
│  └──────────────────────────────────────────────────────────┘ │
│                                                                │
│  ┌──────────────────────────────────────────────────────────┐ │
│  │  executionConfig = {                                     │ │
│  │    mode: 'parallel' | 'sequential' | 'mixed',           │ │
│  │    groups: {                                            │ │
│  │      groupName: { mode, enabled },                      │ │
│  │      ...                                                │ │
│  │    }                                                    │ │
│  │  }                                                      │ │
│  └──────────────────────────────────────────────────────────┘ │
└────────────────┬────────────────────────────────────────────────┘
                 │
                 │ uses config values
                 │
┌────────────────▼────────────────────────────────────────────────┐
│               Global Configuration                             │
│               (config.js)                                      │
│                                                                │
│  • baseURL                                                     │
│  • credentials (username, password)                            │
│  • Test data (courseId, userId, etc.)                          │
│  • Load test stages                                            │
│  • Stress test stages                                          │
│  • Spike test stages                                           │
│  • Soak test stages                                            │
└────────────────┬────────────────────────────────────────────────┘
                 │
                 │ uses for authentication
                 │
┌────────────────▼────────────────────────────────────────────────┐
│              Authentication Module                             │
│              (auth.js)                                         │
│                                                                │
│  • logIn(config)                                               │
│  • Returns access token                                        │
│  • Cached by endpointExecutor for 5 minutes                    │
└─────────────────────────────────────────────────────────────────┘
```

## Data Flow

### 1. Test Initialization
```
User runs: k6 run .\src\endpointTest.js
    ↓
K6 loads modules and configurations
    ↓
setup() function executes (one-time initialization)
    ↓
K6 spawns Virtual Users (VUs) based on options.stages
```

### 2. VU Execution (repeated throughout test)
```
Each VU runs default() function repeatedly
    ↓
default() calls executeWithConfig(endpoints, executionConfig, config)
    ↓
executeWithConfig() groups endpoints by 'group' property
    ↓
For each group, based on executionConfig:
    ├─ If parallel: executeParallel() → http.batch()
    └─ If sequential: executeSequential() → executeEndpoint() one by one
         ↓
executeEndpoint() for each endpoint:
    ├─ Get auth token (cached)
    ├─ Interpolate path variables
    ├─ Build request (headers, body, params)
    ├─ Execute http.request()
    ├─ Validate response
    └─ Return response
```

### 3. Test Completion
```
All VUs complete their iterations
    ↓
teardown() function executes (one-time cleanup)
    ↓
K6 outputs summary metrics
```

## Key Components

### 1. Endpoint Configuration Object
```javascript
{
    name: string,           // Unique identifier
    method: string,         // HTTP method
    path: string,           // URL path with ${config.var} support
    requiresAuth: boolean,  // Whether to include auth token
    group: string,          // Logical grouping
    enabled: boolean,       // Whether to execute
    body: function|object,  // Request body
    headers: object,        // Additional headers
    validate: function      // Custom validation
}
```

### 2. Execution Configuration Object
```javascript
{
    mode: 'parallel' | 'sequential' | 'mixed',
    groups: {
        groupName: {
            mode: 'parallel' | 'sequential',
            enabled: boolean
        }
    }
}
```

## Design Principles

### 1. **Separation of Concerns**
- **Configuration** (endpoints.config.js): What to test
- **Execution** (endpointExecutor.js): How to test
- **Test Script** (endpointTest.js): When to test
- **Global Config** (config.js): Environment settings

### 2. **DRY (Don't Repeat Yourself)**
- Single source of truth for each endpoint
- Reusable execution logic
- Shared authentication mechanism
- Common validation patterns

### 3. **Scalability**
- Add 100+ endpoints without new code
- Group management for organization
- Enable/disable endpoints easily
- Split configurations into multiple files

### 4. **Flexibility**
- Choose execution mode per group
- Custom validation per endpoint
- Dynamic request bodies
- Variable interpolation

### 5. **Performance**
- Token caching (5-minute cache)
- Parallel execution with http.batch()
- Minimal overhead per endpoint

## Execution Modes Explained

### Parallel Mode
```javascript
executionConfig.mode = 'parallel'
```
- All enabled endpoints execute simultaneously
- Uses k6's http.batch() for concurrent requests
- **Best for**: Independent endpoints, maximum throughput
- **Trade-off**: Less control over execution order

### Sequential Mode
```javascript
executionConfig.mode = 'sequential'
```
- Endpoints execute one after another
- Each request waits for previous to complete
- **Best for**: Dependent operations, realistic user flows
- **Trade-off**: Slower overall execution

### Mixed Mode
```javascript
executionConfig.mode = 'mixed'
```
- Each group uses its own mode
- Example: Login sequential, then parallel API calls
- **Best for**: Complex scenarios requiring both patterns
- **Trade-off**: Requires careful configuration

## Extension Points

### Adding New Features

#### 1. Custom Request Interceptor
```javascript
// In endpointExecutor.js
function executeEndpoint(endpoint, config, interceptor) {
    // ... existing code ...
    if (interceptor) {
        request = interceptor(request);
    }
    const response = http.request(...);
}
```

#### 2. Response Transformer
```javascript
// In endpointExecutor.js
function executeEndpoint(endpoint, config, transformer) {
    const response = http.request(...);
    if (transformer) {
        return transformer(response);
    }
    return response;
}
```

#### 3. Custom Metrics
```javascript
// In endpointTest.js
import { Counter, Trend } from 'k6/metrics';

const customCounter = new Counter('custom_metric');
const customTrend = new Trend('custom_duration');

export default function() {
    customCounter.add(1);
    // ... execute tests ...
}
```

## File Structure

```
perf-k6-assessment-master/
├── auth.js                      # Authentication logic
├── config.js                    # Global configuration
├── readme.md                    # Main documentation
│
├── src/
│   ├── endpointTest.js         # Main test execution
│   ├── endpoints.config.js     # Endpoint definitions
│   └── endpointExecutor.js     # Execution framework
│
├── examples/                    # Example test scenarios
│   ├── stressTest.js
│   ├── spikeTest.js
│   ├── customTest.js
│   └── README.md
│
└── docs/                        # Additional documentation
    ├── ADDING_ENDPOINTS.md     # Guide for adding endpoints
    └── ARCHITECTURE.md         # This file
```

## Benefits of This Architecture

### For Developers
- ✅ Add new endpoints in seconds
- ✅ No duplicate code
- ✅ Clear organization
- ✅ Easy to understand
- ✅ Simple to test

### For Test Execution
- ✅ Flexible execution modes
- ✅ Efficient resource usage
- ✅ Comprehensive validation
- ✅ Detailed metrics
- ✅ Easy debugging

### For Maintenance
- ✅ Single source of truth
- ✅ Easy to update
- ✅ Version control friendly
- ✅ Modular structure
- ✅ Self-documenting

## Performance Considerations

### Authentication Optimization
- Tokens cached for 5 minutes
- Reduces login requests by ~99%
- Improves test performance significantly

### Parallel Execution
- Uses k6's http.batch() for true parallelism
- Reduces test duration
- Better resource utilization

### Memory Efficiency
- Minimal per-endpoint overhead
- Shared configuration objects
- Efficient request batching

## Comparison: Old vs New

### Old Approach (3 endpoints)
```javascript
// 67 lines of code
// Duplicate logic in each function
// Hard to add new endpoints
// No flexible execution modes

export function getCourses() {
    const token = logIn(config);
    const headers = { Authorization: `Bearer ${token}` };
    http.get(`${config.baseURL}/courses/${config.courseId}`, { headers });
}

export function listAllCourses() {
    const token = logIn(config);
    // ... duplicate code ...
}

export function enrollCourse() {
    const token = logIn(config);
    // ... duplicate code ...
}
```

### New Approach (3 endpoints, scalable to 100+)
```javascript
// ~10 lines for 3 endpoints
// Zero duplicate logic
// Trivial to add new endpoints
// Flexible execution modes

export const endpoints = [
    {
        name: 'getCourse',
        method: 'GET',
        path: '/courses/${config.courseId}',
        requiresAuth: true,
        group: 'courses',
        enabled: true
    },
    // ... just add more objects
];
```

**Code Reduction**: 85% less code for same functionality  
**Scalability**: Linear vs exponential growth  
**Maintainability**: Single file vs multiple functions

## Future Enhancements

### Potential Improvements
1. **Data-driven testing**: Load endpoints from CSV/JSON
2. **Environment support**: Dev, staging, prod configs
3. **Retry logic**: Automatic retry on failures
4. **Rate limiting**: Configurable request throttling
5. **Dynamic data**: Faker.js integration for test data
6. **Monitoring integration**: Datadog, Grafana, etc.
7. **CI/CD integration**: Automated test execution
8. **Report generation**: HTML/PDF performance reports

### Implementation Ideas
```javascript
// Example: Environment support
import devConfig from './configs/dev.config.js';
import prodConfig from './configs/prod.config.js';

const config = ENV === 'prod' ? prodConfig : devConfig;

// Example: Retry logic
{
    name: 'flaky Endpoint',
    retries: 3,
    retryDelay: 1000
}
```

## Conclusion

This architecture provides:
- **Scalability**: Easily support 100+ endpoints
- **Maintainability**: DRY principle, single source of truth
- **Flexibility**: Multiple execution modes
- **Performance**: Token caching, parallel execution
- **Simplicity**: Minimal learning curve

The configuration-driven approach eliminates code duplication and makes adding new endpoints trivial, while the modular design allows for future enhancements without major refactoring.

# Examples Directory

This directory contains various example test scenarios that demonstrate different capabilities of the performance testing framework.

## Available Examples

### 1. Stress Test ([stressTest.js](stressTest.js))
**Purpose**: Find the breaking point of your API by gradually increasing load.

**When to use**:
- To determine maximum capacity
- To identify resource bottlenecks
- To test auto-scaling capabilities

**Run**:
```bash
k6 run .\examples\stressTest.js
```

**What it does**:
- Gradually increases virtual users from 100 to 300
- Maintains each load level for 5 minutes
- Monitors when performance starts degrading

---

### 2. Spike Test ([spikeTest.js](spikeTest.js))
**Purpose**: Test how the system handles sudden traffic spikes.

**When to use**:
- To test auto-scaling response time
- To verify system stability during sudden load
- To test rate limiting and throttling

**Run**:
```bash
k6 run .\examples\spikeTest.js
```

**What it does**:
- Maintains steady load of 100 VUs
- Suddenly spikes to 1400 VUs
- Monitors recovery after spike

---

### 3. Custom Test ([customTest.js](customTest.js))
**Purpose**: Demonstrate custom endpoint selection and execution patterns.

**When to use**:
- To test specific features in isolation
- To create custom test scenarios
- To combine different execution modes

**Run**:
```bash
k6 run .\examples\customTest.js
```

**What it demonstrates**:
- Filtering endpoints by group
- Filtering endpoints by name
- Mixing sequential and parallel execution
- Using the filterEndpoints utility

---

## Creating Your Own Examples

To create a custom test scenario:

1. **Copy an existing example** as a template
2. **Modify the options** to set VUs and duration
3. **Select endpoints** using filterEndpoints or custom logic
4. **Choose execution mode** (sequential, parallel, or mixed)
5. **Set thresholds** appropriate for your test goals

### Template Structure

```javascript
import config from '../config.js';
import { endpoints } from '../src/endpoints.config.js';
import { executeWithConfig, filterEndpoints } from '../src/endpointExecutor.js';

export const options = {
    // Define your test parameters
    vus: 10,
    duration: '1m',
    thresholds: {
        http_req_duration: ['p(95)<500'],
    },
};

export default function () {
    // Your test logic here
}

export function setup() {
    console.log('Starting test...');
    return { startTime: new Date() };
}

export function teardown(data) {
    console.log('Test completed.');
}
```

## Tips for Effective Testing

1. **Start Small**: Begin with low VU counts and short durations
2. **Monitor Resources**: Watch server CPU, memory, and network
3. **Analyze Results**: Look at p95 and p99 latencies, not just averages
4. **Run Multiple Times**: Single runs can have anomalies
5. **Test Incrementally**: Change one variable at a time
6. **Document Findings**: Keep notes on what works and what doesn't

## Common Use Cases

### Testing a New Feature
```javascript
const featureEndpoints = filterEndpoints(endpoints, { 
    names: ['newEndpoint1', 'newEndpoint2'] 
});
executeSequential(featureEndpoints, config, 'New Feature');
```

### Testing Critical Path
```javascript
// Test the most important user journey
const criticalPath = filterEndpoints(endpoints, {
    names: ['login', 'getUserProfile', 'getCourse', 'enrollCourse']
});
executeSequential(criticalPath, config, 'Critical User Path');
```

### Load Testing Specific Module
```javascript
const moduleEndpoints = filterEndpoints(endpoints, { 
    group: 'enrollment' 
});
executeParallel(moduleEndpoints, config, 'Enrollment Module');
```

## Further Reading

- [k6 Test Types](https://k6.io/docs/test-types/)
- [k6 Options](https://k6.io/docs/using-k6/k6-options/)
- [k6 Thresholds](https://k6.io/docs/using-k6/thresholds/)
- [k6 Metrics](https://k6.io/docs/using-k6/metrics/)

# 🔥 Chaos Engineering with K6

This directory contains chaos engineering experiments to validate system resilience under failure conditions.

## 📋 Table of Contents

- [What is Chaos Engineering?](#what-is-chaos-engineering)
- [Quick Start](#quick-start)
- [Available Chaos Tests](#available-chaos-tests)
- [Configuration](#configuration)
- [Running Tests](#running-tests)
- [Understanding Results](#understanding-results)
- [Best Practices](#best-practices)
- [Troubleshooting](#troubleshooting)

---

## What is Chaos Engineering?

Chaos engineering is the practice of intentionally injecting failures into a system to test its resilience and identify weaknesses before they cause real problems in production.

**Benefits:**
- ✅ Validate error handling mechanisms
- ✅ Test retry and fallback strategies
- ✅ Verify circuit breaker patterns
- ✅ Measure system recovery time
- ✅ Identify single points of failure
- ✅ Improve monitoring and alerting

---

## Quick Start

### 1. Run Your First Chaos Test

```bash
# Error injection chaos (20% random failures)
k6 run .\chaos_experiment\tests\errorInjection.js

# Latency injection chaos (30% delayed requests)
k6 run .\chaos_experiment\tests\latencyInjection.js

# Circuit breaker validation
k6 run .\chaos_experiment\tests\circuitBreaker.js
```

### 2. Review Results

Check console output for:
- 🔥 Chaos injection events
- 📊 Resilience metrics
- ⚡ Circuit breaker state transitions
- ✅ Validation results

---

## Available Chaos Tests

### 1. Error Injection (`errorInjection.js`)
**Purpose:** Test error handling and retry mechanisms

**Chaos Behavior:**
- 20% of requests randomly fail with 5xx errors
- Starts after 10 seconds
- Continues for 30 seconds

**Validates:**
- Error detection and logging
- Retry logic effectiveness
- Graceful degradation
- User-facing error messages

**Run:**
```bash
k6 run .\chaos_experiment\tests\errorInjection.js
```

---

### 2. Latency Injection (`latencyInjection.js`)
**Purpose:** Test timeout handling and performance degradation

**Chaos Behavior:**
- 30% of requests delayed by 1-5 seconds
- Uniform distribution of delays
- Starts after 5 seconds
- Continues for 40 seconds

**Validates:**
- Timeout configuration
- User experience with delays
- Performance monitoring
- SLA compliance

**Run:**
```bash
k6 run .\chaos_experiment\tests\latencyInjection.js
```

---

### 3. Intermittent Failures (`intermittentFailures.js`)
**Purpose:** Test retry mechanisms and idempotency

**Chaos Behavior:**
- 15% sporadic failures
- Burst pattern failures
- Starts after 15 seconds
- Continues for 45 seconds

**Validates:**
- Retry strategies
- Request idempotency
- User notifications
- Fallback mechanisms

**Run:**
```bash
k6 run .\chaos_experiment\tests\intermittentFailures.js
```

---

### 4. Gradual Degradation (`gradualDegradation.js`)
**Purpose:** Test system behavior under increasing failure rates

**Chaos Behavior:**
- Failure rate increases from 5% to 50%
- Gradual increase over 60 seconds
- Progressive degradation simulation

**Validates:**
- Auto-scaling triggers
- Alert escalation
- Graceful service degradation
- Resource allocation

**Run:**
```bash
k6 run .\chaos_experiment\tests\gradualDegradation.js
```

**Expected Phases:**
- Phase 1 (0-20s): ~10% failure rate
- Phase 2 (20-40s): ~22% failure rate
- Phase 3 (40-60s): ~35% failure rate

---

### 5. Circuit Breaker (`circuitBreaker.js`)
**Purpose:** Validate circuit breaker pattern implementation

**Chaos Behavior:**
- 80% failure rate when active
- Circuit opens after 5 consecutive failures
- 10-second recovery period
- Automatic circuit closing attempts

**Validates:**
- Circuit breaker state transitions
- Fail-fast behavior
- Recovery mechanisms
- Health check implementation

**Run:**
```bash
k6 run .\chaos_experiment\tests\circuitBreaker.js
```

**Watch For:**
- `Circuit: CLOSED → OPEN` transitions
- `Circuit: OPEN → CLOSED` recovery
- Consecutive failure tracking

---

## Configuration

### Customize Chaos Experiments

Edit [`chaos.config.js`](chaos.config.js) to adjust chaos parameters:

```javascript
export const chaosExperiments = {
    errorInjection: {
        enabled: true,           // Enable/disable experiment
        errorRate: 0.2,          // 20% failure rate
        errorCodes: [500, 503],  // Error codes to inject
        startAfter: '10s',       // When to start chaos
        duration: '30s',         // How long chaos lasts
    },
    // ... other experiments
};
```

### Common Adjustments

**Increase Failure Rate:**
```javascript
errorRate: 0.5,  // 50% failures (aggressive testing)
```

**Extend Chaos Duration:**
```javascript
duration: '2m',  // 2 minutes of chaos
```

**Change Error Codes:**
```javascript
errorCodes: [500, 502, 503, 504],  // More variety
```

**Adjust Latency:**
```javascript
minLatencyMs: 2000,  // 2-10 second delays
maxLatencyMs: 10000,
```

---

## Running Tests

### Local Testing

```bash
# Single chaos test
k6 run .\chaos_experiment\tests\errorInjection.js

# All chaos tests sequentially
k6 run .\chaos_experiment\tests\errorInjection.js
k6 run .\chaos_experiment\tests\latencyInjection.js
k6 run .\chaos_experiment\tests\intermittentFailures.js
k6 run .\chaos_experiment\tests\gradualDegradation.js
k6 run .\chaos_experiment\tests\circuitBreaker.js
```

### With Custom Parameters

```bash
# Override VUs and duration
k6 run --vus 20 --duration 2m .\chaos_experiment\tests\errorInjection.js

# Generate JSON output
k6 run --out json=chaos-results.json .\chaos_experiment\tests\errorInjection.js
```

### GitHub Actions

**Manual Trigger:**
1. Go to **Actions** → **Chaos Engineering Tests**
2. Click **Run workflow**
3. Select chaos test type
4. Click **Run workflow**

**Scheduled (Weekly):**
- Runs automatically every Sunday at 3 AM UTC
- Executes all chaos tests
- Stores results for 90 days

**Pre-Release Validation:**
1. Go to **Actions** → **Pre-Release Resilience Validation**
2. Enter release version
3. Choose full or essential suite
4. Review resilience report in artifacts

---

## Understanding Results

### Console Output

```
[CHAOS] ERROR_INJECTION: getCourse - {"errorCode":500,"iteration":5,"vu":2}
[VU 2] Chaos injected on getCourse: 500
```

**Key Information:**
- Chaos type and affected endpoint
- Error code or latency added
- VU (Virtual User) and iteration number

### Metrics

**Custom Chaos Metrics:**
- `chaos_injections_total`: Total chaos events
- `chaos_errors_injected`: Number of errors injected
- `chaos_latency_added`: Latency added (in ms)
- `chaos_recovery_time`: Circuit breaker recovery time

**Standard Metrics:**
- `http_req_failed`: Request failure rate
- `http_req_duration`: Request duration (p95, p99)

### Thresholds

```javascript
thresholds: {
    'http_req_failed': ['rate<0.95'],      // <95% failure (chaos allowed)
    'http_req_duration': ['p(95)<10000'],  // P95 <10s (with chaos)
    'chaos_recovery_time': ['max<5000'],   // Recovery <5s
}
```

### Success Criteria

✅ **Test Passed If:**
- Chaos was successfully injected
- System handled failures gracefully
- Recovery occurred within thresholds
- No unexpected crashes or hangs

⚠️ **Review Needed If:**
- Thresholds exceeded significantly
- No chaos injections occurred
- Recovery time too long
- Unexpected error patterns

---

## Best Practices

### 1. Start Small
```bash
# Begin with low failure rates
errorRate: 0.1,  # 10% failures

# Gradually increase
errorRate: 0.2,  # 20% failures
errorRate: 0.5,  # 50% failures (aggressive)
```

### 2. Test in Isolation
- Run one chaos type at a time initially
- Understand baseline behavior
- Then combine multiple chaos types

### 3. Monitor During Tests
- Watch application logs
- Monitor system resources
- Check alerting systems
- Observe user-facing behavior

### 4. Document Findings
- Record unexpected behaviors
- Note recovery times
- Document failure patterns
- Share learnings with team

### 5. Automate Regular Testing
- Use GitHub Actions for scheduled tests
- Run before major releases
- Include in CI/CD pipeline
- Track resilience over time

### 6. Safety First
- Start in development/staging
- Have rollback plan ready
- Monitor production carefully
- Limit blast radius initially

---

## Troubleshooting

### No Chaos Injections Occurring

**Check:**
```javascript
// Verify experiment is enabled
enabled: true,

// Check timing
startAfter: '10s',  // Ensure test runs long enough
duration: '30s',

// Verify chaos rate
errorRate: 0.2,  // Should be > 0
```

**Solution:**
- Increase test duration
- Verify `enabled: true`
- Check console for timing logs

### All Requests Failing

**Symptoms:**
- 100% failure rate
- Test completes too quickly

**Solutions:**
```javascript
// Reduce failure rate
errorRate: 0.1,  // Lower rate

// Check safety limits
maxErrorRate: 0.9,  // Ensure not too high
```

### Circuit Breaker Not Opening

**Check:**
```javascript
// Verify configuration
consecutiveFailures: 5,  // Threshold to open
failureRate: 0.8,        // Should be high enough

// Ensure enough iterations
stages: [
    { duration: '30s', target: 5 }  // Run long enough
]
```

### Latency Not Being Added

**Verify:**
```javascript
// Check percentage
affectedPercentage: 0.3,  // 30% of requests

// Check latency range
minLatencyMs: 1000,  // Should be noticeable
maxLatencyMs: 5000,
```

### Metrics Not Appearing

**Ensure:**
- Custom metrics are imported
- Chaos functions are called
- Check JSON output for metric data

---

## Example Workflow

### Daily Chaos Testing Routine

```bash
# Morning: Quick smoke test with chaos
k6 run .\chaos_experiment\tests\errorInjection.js

# Review results, adjust if needed

# Afternoon: Full chaos suite
k6 run .\chaos_experiment\tests\errorInjection.js
k6 run .\chaos_experiment\tests\latencyInjection.js
k6 run .\chaos_experiment\tests\circuitBreaker.js

# Analyze patterns and trends
# Document any new failure modes discovered
```

### Pre-Release Validation

```bash
# 1. Run essential chaos tests
k6 run .\chaos_experiment\tests\errorInjection.js
k6 run .\chaos_experiment\tests\circuitBreaker.js

# 2. Review critical metrics
# - Error handling: ✅
# - Circuit breaker: ✅
# - Recovery time: ✅

# 3. Run full suite if needed
k6 run .\chaos_experiment\tests\latencyInjection.js
k6 run .\chaos_experiment\tests\intermittentFailures.js
k6 run .\chaos_experiment\tests\gradualDegradation.js

# 4. Generate resilience report
# 5. Approve or defer release based on results
```

---

## Advanced Topics

### Combining Multiple Chaos Types

Edit `chaos.config.js`:
```javascript
experiments: [
    'errorInjection',
    'latencyInjection',
    'intermittentFailures'
]
```

### Custom Chaos Experiments

Create new experiment in `chaos.config.js`:
```javascript
customChaos: {
    enabled: true,
    name: 'My Custom Chaos',
    customParameter: 'value',
    // ... your configuration
}
```

### Integrating with Monitoring

Export metrics to external systems:
```bash
# InfluxDB
k6 run --out influxdb=http://localhost:8086/k6 .\chaos_experiment\tests\errorInjection.js

# Datadog
k6 run --out datadog .\chaos_experiment\tests\errorInjection.js
```

---

## Resources

- [Principles of Chaos Engineering](https://principlesofchaos.org/)
- [k6 Documentation](https://k6.io/docs/)
- [Circuit Breaker Pattern](https://martinfowler.com/bliki/CircuitBreaker.html)
- [Chaos Engineering: System Resiliency in Practice](https://www.oreilly.com/library/view/chaos-engineering/9781491988459/)

---

## Contributing

To add new chaos experiments:
1. Define experiment in `chaos.config.js`
2. Create test file in `tests/`
3. Add chaos injection logic in `chaosExecutor.js`
4. Document the experiment
5. Update GitHub Actions if needed

---

**Status:** ✅ Production Ready  
**Version:** 1.0  
**Last Updated:** January 15, 2026

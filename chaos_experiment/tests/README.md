# Chaos Experiment Test Examples

This directory contains ready-to-run chaos engineering test scenarios for validating system resilience.

## 📁 Available Tests

| Test File | Chaos Type | Duration | Purpose |
|-----------|------------|----------|---------|
| [`errorInjection.js`](errorInjection.js) | Random Errors | 80s | Error handling validation |
| [`latencyInjection.js`](latencyInjection.js) | Network Delays | 60s | Timeout & performance testing |
| [`intermittentFailures.js`](intermittentFailures.js) | Sporadic Failures | 80s | Retry & idempotency testing |
| [`gradualDegradation.js`](gradualDegradation.js) | Progressive Failures | 90s | Auto-scaling & degradation |
| [`circuitBreaker.js`](circuitBreaker.js) | Circuit Breaker | 60s | Circuit breaker validation |

---

## 🚀 Quick Start

### Run a Single Test

```bash
# Error injection test
k6 run .\chaos_experiment\tests\errorInjection.js

# Latency injection test
k6 run .\chaos_experiment\tests\latencyInjection.js

# Circuit breaker test
k6 run .\chaos_experiment\tests\circuitBreaker.js
```

### Run All Tests

```bash
# Windows PowerShell
Get-ChildItem .\chaos_experiment\tests\*.js | ForEach-Object { k6 run $_.FullName }

# Linux/Mac
for file in chaos_experiment/tests/*.js; do k6 run "$file"; done
```

---

## 📊 Test Details

### 1. Error Injection Test

**File:** `errorInjection.js`

**What it does:**
- Injects 500, 503, 504 errors randomly
- 20% of requests fail
- Chaos starts after 10 seconds
- Continues for 30 seconds

**Expected Output:**
```
[CHAOS] ERROR_INJECTION: getCourse - {"errorCode":503,"iteration":12,"vu":3}
[VU 3] Chaos injected on getCourse: 503
```

**Validation:**
- ✅ Error rate stays below 95%
- ✅ System logs errors correctly
- ✅ Retry mechanisms activate
- ✅ User sees appropriate error messages

---

### 2. Latency Injection Test

**File:** `latencyInjection.js`

**What it does:**
- Adds 1-5 second delays
- 30% of requests affected
- Uniform distribution
- Chaos starts after 5 seconds

**Expected Output:**
```
[CHAOS] LATENCY_INJECTION: listAllCourses - {"latencyMs":"3542","iteration":8}
[VU 2] Latency chaos: listAllCourses took 3598ms
```

**Validation:**
- ✅ Timeouts handled properly
- ✅ P95 latency under 10 seconds
- ✅ User experience acceptable
- ✅ Performance monitoring works

---

### 3. Intermittent Failures Test

**File:** `intermittentFailures.js`

**What it does:**
- 15% sporadic failures
- Burst failure pattern
- 5-second bursts every 20 seconds
- Tests retry logic

**Expected Output:**
```
[VU 4 Iter 23] Intermittent failure on enrollCourse
[VU 4] Success: 67, Failures: 18 (21.2% failure rate)
```

**Validation:**
- ✅ Requests retry automatically
- ✅ Idempotency maintained
- ✅ Fallback strategies work
- ✅ User notifications appear

---

### 4. Gradual Degradation Test

**File:** `gradualDegradation.js`

**What it does:**
- Failure rate increases 5% → 50%
- Ramps up over 60 seconds
- Simulates progressive service degradation
- Tests auto-scaling triggers

**Expected Output:**
```
[15s] Degradation at 12.5% - getCourse failed
[35s] Degradation at 28.3% - getCourse failed
[55s] Degradation at 44.2% - getCourse failed
```

**Phase Analysis:**
```
Phase 1 (0-20s):  9.8% failure rate (Expected: ~10%)
Phase 2 (20-40s): 23.1% failure rate (Expected: ~22%)
Phase 3 (40-60s): 36.7% failure rate (Expected: ~35%)
```

**Validation:**
- ✅ Auto-scaling triggers at thresholds
- ✅ Alerts escalate appropriately
- ✅ Service degrades gracefully
- ✅ Resource allocation adjusts

---

### 5. Circuit Breaker Test

**File:** `circuitBreaker.js`

**What it does:**
- Triggers circuit breaker after 5 failures
- Circuit opens for 10 seconds
- Tests fail-fast behavior
- Validates recovery mechanism

**Expected Output:**
```
[VU 2] 🔄 Circuit Breaker: CLOSED → OPEN
[VU 2] ⚡ Circuit OPEN - Request failed fast
[VU 2] 🔄 Circuit Breaker: OPEN → CLOSED
```

**State Transitions:**
```
1. CLOSED → OPEN at 2026-01-15T10:23:45Z
   Consecutive Failures: 5
2. OPEN → CLOSED at 2026-01-15T10:23:55Z
   Consecutive Failures: 0
```

**Validation:**
- ✅ Circuit opens after threshold
- ✅ Requests fail fast when open
- ✅ Circuit closes after recovery
- ✅ Recovery time < 5 seconds

---

## 🎯 Use Cases

### Development Testing
```bash
# Quick validation during development
k6 run .\chaos_experiment\tests\errorInjection.js
```

### Pre-Deployment Validation
```bash
# Run essential tests before deployment
k6 run .\chaos_experiment\tests\errorInjection.js
k6 run .\chaos_experiment\tests\circuitBreaker.js
```

### Weekly Resilience Check
```bash
# Full chaos suite for trend analysis
k6 run .\chaos_experiment\tests\errorInjection.js
k6 run .\chaos_experiment\tests\latencyInjection.js
k6 run .\chaos_experiment\tests\intermittentFailures.js
k6 run .\chaos_experiment\tests\gradualDegradation.js
k6 run .\chaos_experiment\tests\circuitBreaker.js
```

### Production Readiness
```bash
# All tests with strict thresholds
k6 run --thresholds 'http_req_failed=rate<0.5' .\chaos_experiment\tests\errorInjection.js
```

---

## 📈 Interpreting Results

### Successful Test
```
✓ checks.........................: 100.00% ✓ 145 ✗ 0
✓ chaos_injections_total.......: 42
✓ chaos_errors_injected........: 29
✓ http_req_duration............: avg=245ms min=98ms med=201ms max=5.2s p(95)=1.8s
```

### Review Needed
```
✗ checks.........................: 95.00% ✓ 190 ✗ 10
⚠ chaos_recovery_time..........: max=8234ms (threshold: max<5000)
⚠ http_req_failed..............: 96.3% (threshold: rate<95%)
```

---

## 🔧 Customization

### Adjust Chaos Intensity

Edit `../chaos.config.js`:

```javascript
// Less aggressive
errorRate: 0.1,  // 10% failures
latencyMs: 500,  // 0.5s delays

// More aggressive
errorRate: 0.5,  // 50% failures
latencyMs: 10000,  // 10s delays
```

### Extend Test Duration

```bash
# Override in command line
k6 run --stage "2m:10,5m:10,2m:0" .\chaos_experiment\tests\errorInjection.js
```

### Add Custom Validation

Edit test files:
```javascript
check(response, {
    'custom check': (r) => r.status === 200 || myCustomValidation(r),
});
```

---

## 💡 Tips

1. **Start Small:** Begin with error injection before advanced tests
2. **Monitor Logs:** Watch application logs during tests
3. **Compare Baselines:** Run normal load test first, then chaos
4. **Document Findings:** Note unexpected behaviors
5. **Automate:** Use GitHub Actions for regular testing

---

## 🐛 Common Issues

### Test Completes Too Quickly
**Solution:** Increase VUs or duration in test file

### No Chaos Injections
**Solution:** Check `chaos.config.js` - ensure `enabled: true`

### All Requests Failing
**Solution:** Reduce `errorRate` in `chaos.config.js`

---

## 📚 Related Documentation

- [Main Chaos README](../README.md)
- [Chaos Configuration](../chaos.config.js)
- [Chaos Executor](../chaosExecutor.js)
- [GitHub Actions Workflows](../../.github/workflows/)

---

**Need Help?**  
See the main [Chaos Engineering README](../README.md) for detailed documentation.

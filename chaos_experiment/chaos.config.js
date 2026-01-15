import { config } from '../config.js';

/**
 * Chaos Engineering Configuration
 * Define chaos experiments to test system resilience
 */

// Chaos experiment definitions
export const chaosExperiments = {
    // Error Injection Chaos
    errorInjection: {
        enabled: true,
        name: 'Random Error Injection',
        description: 'Randomly inject 5xx errors to test error handling',
        errorRate: 0.2,              // 20% of requests will fail
        errorCodes: [500, 503, 504], // Possible error codes to inject
        startAfter: '10s',           // Start chaos after 10 seconds
        duration: '30s',             // Continue chaos for 30 seconds
        affectedEndpoints: 'all',    // 'all' or array of endpoint names
    },

    // Latency Injection Chaos
    latencyInjection: {
        enabled: true,
        name: 'Network Latency Injection',
        description: 'Add artificial delays to simulate slow networks',
        minLatencyMs: 1000,          // Minimum delay in milliseconds
        maxLatencyMs: 5000,          // Maximum delay in milliseconds
        affectedPercentage: 0.3,     // 30% of requests affected
        startAfter: '5s',
        duration: '40s',
        distribution: 'uniform',     // 'uniform', 'normal', or 'spike'
    },

    // Intermittent Failures Chaos
    intermittentFailures: {
        enabled: true,
        name: 'Intermittent Service Failures',
        description: 'Simulate sporadic service unavailability',
        failureRate: 0.15,           // 15% requests fail
        failurePattern: 'random',    // 'random', 'burst', or 'periodic'
        burstDuration: '5s',         // If pattern is 'burst'
        burstInterval: '20s',        // Time between bursts
        startAfter: '15s',
        duration: '45s',
    },

    // Timeout Chaos
    timeoutChaos: {
        enabled: true,
        name: 'Request Timeout Simulation',
        description: 'Simulate requests that never complete',
        timeoutRate: 0.1,            // 10% of requests timeout
        timeoutMs: 30000,            // Timeout after 30 seconds
        startAfter: '20s',
        duration: '30s',
    },

    // Gradual Degradation Chaos
    gradualDegradation: {
        enabled: true,
        name: 'Gradual Service Degradation',
        description: 'Progressively increase failure rate over time',
        startFailureRate: 0.05,      // Start at 5% failure
        endFailureRate: 0.5,         // End at 50% failure
        rampDuration: '60s',         // Gradual increase over 60 seconds
        startAfter: '10s',
    },

    // Circuit Breaker Test
    circuitBreakerTest: {
        enabled: true,
        name: 'Circuit Breaker Validation',
        description: 'Test circuit breaker behavior with consecutive failures',
        consecutiveFailures: 5,      // Trigger after 5 failures
        failureRate: 0.8,            // 80% failure rate when active
        startAfter: '5s',
        duration: '20s',
        recoveryTime: '10s',         // Time to wait before retry
    },

    // Dependency Failure Chaos
    dependencyFailure: {
        enabled: true,
        name: 'Auth Service Degradation',
        description: 'Simulate authentication service failures',
        authFailureRate: 0.3,        // 30% auth requests fail
        cascadeToEndpoints: true,    // Affect authenticated endpoints
        startAfter: '15s',
        duration: '30s',
    },

    // Rate Limit Chaos
    rateLimitChaos: {
        enabled: true,
        name: 'Rate Limit Testing',
        description: 'Trigger rate limiting conditions',
        requestBurst: 100,           // Send 100 requests at once
        burstInterval: '10s',        // Every 10 seconds
        expectedStatusCode: 429,     // Expect rate limit response
        startAfter: '5s',
        duration: '30s',
    },
};

// Chaos execution configuration
export const chaosExecutionConfig = {
    // Overall chaos settings
    mode: 'controlled',              // 'controlled' or 'random'
    randomSeed: 12345,               // For reproducible chaos
    logChaosEvents: true,            // Log when chaos is injected
    
    // Metrics collection
    collectMetrics: true,
    metrics: {
        trackErrorRate: true,
        trackLatency: true,
        trackRecoveryTime: true,
        trackCircuitBreakerState: true,
    },

    // Safety settings
    safety: {
        maxErrorRate: 0.9,           // Stop if error rate exceeds 90%
        emergencyStop: true,         // Enable emergency stop
        cooldownPeriod: '5s',        // Time between chaos experiments
    },

    // Experiment selection
    experiments: [
        'errorInjection',
        'latencyInjection',
        'intermittentFailures',
        'timeoutChaos',
        'gradualDegradation',
    ],
};

// Chaos test thresholds
export const chaosThresholds = {
    // Even with chaos, certain thresholds should be maintained
    http_req_failed: ['rate<0.95'],      // Less than 95% failure rate
    http_req_duration: ['p(95)<10000'],  // P95 under 10 seconds (with chaos)
    chaos_recovery_time: ['max<5000'],   // Recovery within 5 seconds
};

// Helper function to check if chaos is active at given time
export function isChaosActive(experiment, elapsedTime) {
    const exp = chaosExperiments[experiment];
    if (!exp || !exp.enabled) return false;

    const startMs = parseTime(exp.startAfter);
    const endMs = startMs + parseTime(exp.duration);
    
    return elapsedTime >= startMs && elapsedTime <= endMs;
}

// Helper function to parse time strings
export function parseTime(timeStr) {
    const match = timeStr.match(/^(\d+)(s|m|h)$/);
    if (!match) return 0;
    
    const value = parseInt(match[1]);
    const unit = match[2];
    
    switch (unit) {
        case 's': return value * 1000;
        case 'm': return value * 60 * 1000;
        case 'h': return value * 60 * 60 * 1000;
        default: return 0;
    }
}

// Helper function to get failure rate for gradual degradation
export function getGradualFailureRate(experiment, elapsedTime) {
    const exp = chaosExperiments[experiment];
    if (!exp || experiment !== 'gradualDegradation') return 0;

    const startMs = parseTime(exp.startAfter);
    const rampMs = parseTime(exp.rampDuration);
    
    if (elapsedTime < startMs) return 0;
    if (elapsedTime > startMs + rampMs) return exp.endFailureRate;
    
    // Linear interpolation
    const progress = (elapsedTime - startMs) / rampMs;
    return exp.startFailureRate + (exp.endFailureRate - exp.startFailureRate) * progress;
}

// Export config for use in chaos tests
export { config };

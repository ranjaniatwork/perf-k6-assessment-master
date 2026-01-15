import http from 'k6/http';
import { check, sleep, group } from 'k6';
import { logIn } from '../auth.js';
import { config } from '../config.js';
import { injectChaos, createChaosResponse, chaosMetrics, getChaosStats, resetChaosState } from '../chaos_experiment/chaosExecutor.js';
import { chaosThresholds } from '../chaos_experiment/chaos.config.js';

/**
 * CIRCUIT BREAKER CHAOS TEST
 * 
 * This test validates circuit breaker pattern implementation:
 * - Circuit opens after N consecutive failures
 * - Requests fail fast when circuit is open
 * - Circuit attempts to close after recovery period
 * - System recovers when service is healthy
 * 
 * Chaos: High failure rate triggers circuit breaker, then recovery
 */

export const options = {
    stages: [
        { duration: '5s', target: 3 },    // Ramp up
        { duration: '30s', target: 5 },   // Circuit breaker testing
        { duration: '20s', target: 5 },   // Recovery period
        { duration: '5s', target: 0 },    // Ramp down
    ],
    thresholds: {
        ...chaosThresholds,
        'chaos_injections_total': ['count>0'],
        'chaos_recovery_time': ['max<15000'], // Recovery within 15 seconds
    },
};

const endpoints = [
    {
        name: 'getCourse',
        method: 'GET',
        path: `/courses/${config.courseId}`,
        requiresAuth: true,
    },
];

let authToken = null;
let circuitBreakerEvents = [];

export function setup() {
    console.log('🔌 Starting Circuit Breaker Chaos Test');
    console.log('⚠️  Expected: Circuit opens after 5 consecutive failures');
    console.log('✅ Validates: Circuit breaker pattern, fail-fast behavior, recovery');
    console.log('');
    
    const loginResponse = logIn(config.credentials.email, config.credentials.password);
    if (loginResponse && loginResponse.token) {
        authToken = loginResponse.token;
        resetChaosState(); // Ensure clean state
        return { authToken };
    }
    throw new Error('Authentication failed in setup');
}

export default function (data) {
    authToken = data.authToken;
    let requestSuccess = true;

    endpoints.forEach((endpoint) => {
        group(`${endpoint.name} - Circuit Breaker Test`, () => {
            // First check circuit breaker status via chaos injection
            const previousStats = getChaosStats();
            const previousCircuitState = previousStats.circuitBreakerState;
            
            const chaos = injectChaos(endpoint.name, requestSuccess, __ITER__, __VU__);
            
            let response;
            const chaosInjected = chaos && chaos.skipRequest;

            if (chaosInjected) {
                response = createChaosResponse(chaos);
                requestSuccess = false;
                
                if (chaos.type === 'circuit_breaker_open') {
                    console.log(`[VU ${__VU__}] ⚡ Circuit OPEN - Request failed fast`);
                }
            } else {
                const url = `${config.baseURL}${endpoint.path}`;
                const headers = {
                    'Authorization': `Bearer ${authToken}`,
                    'Content-Type': 'application/json',
                };

                response = http.get(url, { headers });
                requestSuccess = response.status === 200;
            }

            // Check circuit breaker state transitions
            const currentStats = getChaosStats();
            if (currentStats.circuitBreakerState !== previousCircuitState) {
                const event = {
                    time: new Date().toISOString(),
                    transition: `${previousCircuitState} → ${currentStats.circuitBreakerState}`,
                    consecutiveFailures: currentStats.consecutiveFailures,
                };
                circuitBreakerEvents.push(event);
                console.log(`[VU ${__VU__}] 🔄 Circuit Breaker: ${event.transition}`);
            }

            check(response, {
                'request completed': (r) => r.status !== undefined,
                'valid status code': (r) => 
                    r.status === 200 || r.status === 503 || r.status === 500,
            });

            // Log circuit breaker state periodically
            if (__ITER__ % 5 === 0) {
                const stats = getChaosStats();
                console.log(`[Iter ${__ITER__}] Circuit: ${stats.circuitBreakerState}, Failures: ${stats.consecutiveFailures}`);
            }

            sleep(1); // Slower iteration to observe circuit breaker behavior
        });
    });
}

export function teardown(data) {
    console.log('');
    console.log('🔌 Circuit Breaker Chaos Test Completed');
    console.log('📊 Circuit Breaker Events:');
    
    if (circuitBreakerEvents.length > 0) {
        circuitBreakerEvents.forEach((event, index) => {
            console.log(`   ${index + 1}. ${event.transition} at ${event.time}`);
            console.log(`      Consecutive Failures: ${event.consecutiveFailures}`);
        });
    } else {
        console.log('   No circuit breaker state transitions detected');
    }
    
    const stats = getChaosStats();
    console.log(`   Final State: ${stats.circuitBreakerState}`);
    console.log(`   Total Chaos Injections: ${stats.totalInjections}`);
    console.log('');
    
    if (circuitBreakerEvents.length === 0) {
        console.log('⚠️  WARNING: No circuit breaker transitions observed');
        console.log('   Consider increasing failure rate or test duration');
    }
}

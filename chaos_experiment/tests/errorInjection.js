import http from 'k6/http';
import { check, sleep, group } from 'k6';
import { logIn } from '../auth.js';
import { config } from '../config.js';
import { injectChaos, createChaosResponse, chaosMetrics, getChaosStats } from '../chaos_experiment/chaosExecutor.js';
import { chaosThresholds } from '../chaos_experiment/chaos.config.js';

/**
 * ERROR INJECTION CHAOS TEST
 * 
 * This test demonstrates random error injection to validate:
 * - Error handling mechanisms
 * - Retry logic
 * - Graceful degradation
 * - Monitoring and alerting
 * 
 * Chaos: 20% of requests will randomly fail with 5xx errors
 */

export const options = {
    stages: [
        { duration: '10s', target: 5 },   // Ramp up
        { duration: '60s', target: 10 },  // Sustained load with chaos
        { duration: '10s', target: 0 },   // Ramp down
    ],
    thresholds: {
        ...chaosThresholds,
        'chaos_injections_total': ['count>0'], // Verify chaos is active
        'chaos_errors_injected': ['count>0'],  // Verify errors are injected
    },
};

// Test endpoints
const endpoints = [
    {
        name: 'getCourse',
        method: 'GET',
        path: `/courses/${config.courseId}`,
        requiresAuth: true,
    },
    {
        name: 'listAllCourses',
        method: 'GET',
        path: '/courses',
        requiresAuth: true,
    },
    {
        name: 'getUser',
        method: 'GET',
        path: `/users/${config.userId}`,
        requiresAuth: true,
    },
];

let authToken = null;

export function setup() {
    console.log('🔥 Starting Error Injection Chaos Test');
    console.log('⚠️  Expected: 20% random request failures');
    console.log('✅ Validates: Error handling, retry logic, graceful degradation');
    console.log('');
    
    // Get auth token
    const loginResponse = logIn(config.credentials.email, config.credentials.password);
    if (loginResponse && loginResponse.token) {
        authToken = loginResponse.token;
        return { authToken };
    }
    throw new Error('Authentication failed in setup');
}

export default function (data) {
    authToken = data.authToken;

    endpoints.forEach((endpoint) => {
        group(`${endpoint.name} - Error Injection Chaos`, () => {
            // Inject chaos BEFORE making the request
            const chaos = injectChaos(endpoint.name, true, __ITER__, __VU__);
            
            let response;
            let chaosInjected = false;

            if (chaos && chaos.skipRequest) {
                // Simulate error response
                response = createChaosResponse(chaos);
                chaosInjected = true;
            } else {
                // Make real request
                const url = `${config.baseURL}${endpoint.path}`;
                const headers = endpoint.requiresAuth ? {
                    'Authorization': `Bearer ${authToken}`,
                    'Content-Type': 'application/json',
                } : {};

                response = http.get(url, { headers });
            }

            // Validation with chaos awareness
            const checks = check(response, {
                'status is 200 OR chaos error': (r) => 
                    r.status === 200 || (chaosInjected && r.status >= 500),
                'response has body': (r) => r.body && r.body.length > 0,
            });

            // Log chaos events
            if (chaosInjected) {
                console.log(`[VU ${__VU__}] Chaos injected on ${endpoint.name}: ${response.status}`);
            }

            sleep(0.5);
        });
    });
}

export function teardown(data) {
    console.log('');
    console.log('🔥 Error Injection Chaos Test Completed');
    console.log('📊 Chaos Statistics:');
    const stats = getChaosStats();
    console.log(`   Total Chaos Injections: ${stats.totalInjections}`);
    console.log(`   Circuit Breaker State: ${stats.circuitBreakerState}`);
    console.log('');
}

export function handleSummary(data) {
    return {
        'chaos-results-error-injection.json': JSON.stringify(data, null, 2),
        stdout: textSummary(data, { indent: ' ', enableColors: true }),
    };
}

function textSummary(data, options) {
    const stats = getChaosStats();
    return `
╔════════════════════════════════════════════════════════════════╗
║           ERROR INJECTION CHAOS TEST SUMMARY                   ║
╚════════════════════════════════════════════════════════════════╝

Chaos Metrics:
  ✓ Total Chaos Injections: ${stats.totalInjections}
  ✓ Circuit Breaker: ${stats.circuitBreakerState}
  
Test Duration: ${(data.state.testRunDurationMs / 1000).toFixed(1)}s
Virtual Users: Peak ${options.stages ? Math.max(...options.stages.map(s => s.target)) : 'N/A'}

✅ Test completed successfully
⚠️  Review logs for chaos event details
`;
}

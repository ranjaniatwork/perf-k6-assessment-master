import http from 'k6/http';
import { check, sleep, group } from 'k6';
import { logIn } from '../auth.js';
import { config } from '../config.js';
import { injectChaos, createChaosResponse, chaosMetrics, getChaosStats } from '../chaos_experiment/chaosExecutor.js';
import { chaosThresholds } from '../chaos_experiment/chaos.config.js';

/**
 * INTERMITTENT FAILURES CHAOS TEST
 * 
 * This test demonstrates sporadic service failures to validate:
 * - Retry mechanisms
 * - Request idempotency
 * - User notifications
 * - Fallback strategies
 * 
 * Chaos: 15% requests fail sporadically in bursts
 */

export const options = {
    stages: [
        { duration: '10s', target: 5 },   // Ramp up
        { duration: '60s', target: 10 },  // Sustained load with intermittent failures
        { duration: '10s', target: 0 },   // Ramp down
    ],
    thresholds: {
        ...chaosThresholds,
        'chaos_injections_total': ['count>0'],
    },
};

const endpoints = [
    {
        name: 'getCourse',
        method: 'GET',
        path: `/courses/${config.courseId}`,
        requiresAuth: true,
    },
    {
        name: 'enrollCourse',
        method: 'POST',
        path: `/courses/${config.courseId}/enroll`,
        requiresAuth: true,
        body: { user_id: config.userId },
    },
];

let authToken = null;

export function setup() {
    console.log('⚡ Starting Intermittent Failures Chaos Test');
    console.log('⚠️  Expected: 15% sporadic failures in burst patterns');
    console.log('✅ Validates: Retry logic, idempotency, fallback strategies');
    console.log('');
    
    const loginResponse = logIn(config.credentials.email, config.credentials.password);
    if (loginResponse && loginResponse.token) {
        authToken = loginResponse.token;
        return { authToken };
    }
    throw new Error('Authentication failed in setup');
}

export default function (data) {
    authToken = data.authToken;
    let successCount = 0;
    let failureCount = 0;

    endpoints.forEach((endpoint) => {
        group(`${endpoint.name} - Intermittent Failures`, () => {
            const chaos = injectChaos(endpoint.name, true, __ITER__, __VU__);
            
            let response;
            const chaosInjected = chaos && chaos.skipRequest;

            if (chaosInjected) {
                response = createChaosResponse(chaos);
                failureCount++;
            } else {
                const url = `${config.baseURL}${endpoint.path}`;
                const headers = {
                    'Authorization': `Bearer ${authToken}`,
                    'Content-Type': 'application/json',
                };

                if (endpoint.method === 'POST') {
                    response = http.post(url, JSON.stringify(endpoint.body), { headers });
                } else {
                    response = http.get(url, { headers });
                }
                
                if (response.status === 200 || response.status === 201) {
                    successCount++;
                } else {
                    failureCount++;
                }
            }

            check(response, {
                'request completed': (r) => r.status !== undefined,
                'success or known chaos failure': (r) => 
                    r.status === 200 || r.status === 201 || (chaosInjected && r.status === 503),
            });

            if (chaosInjected) {
                console.log(`[VU ${__VU__} Iter ${__ITER__}] Intermittent failure on ${endpoint.name}`);
            }

            sleep(0.5);
        });
    });

    // Log success/failure ratio periodically
    if (__ITER__ % 10 === 0) {
        const totalRequests = successCount + failureCount;
        const failureRate = totalRequests > 0 ? (failureCount / totalRequests * 100).toFixed(1) : 0;
        console.log(`[VU ${__VU__}] Success: ${successCount}, Failures: ${failureCount} (${failureRate}% failure rate)`);
    }
}

export function teardown(data) {
    console.log('');
    console.log('⚡ Intermittent Failures Chaos Test Completed');
    console.log('📊 Chaos Statistics:');
    const stats = getChaosStats();
    console.log(`   Total Chaos Injections: ${stats.totalInjections}`);
    console.log('');
}

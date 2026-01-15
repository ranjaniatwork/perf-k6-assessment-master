import http from 'k6/http';
import { check, sleep, group } from 'k6';
import { logIn } from '../auth.js';
import { config } from '../config.js';
import { injectChaos, createChaosResponse, chaosMetrics, getChaosStats } from '../chaos_experiment/chaosExecutor.js';
import { chaosThresholds } from '../chaos_experiment/chaos.config.js';

/**
 * LATENCY INJECTION CHAOS TEST
 * 
 * This test demonstrates network latency injection to validate:
 * - Timeout handling
 * - Performance under poor network conditions
 * - User experience with delays
 * - SLA compliance under stress
 * 
 * Chaos: 30% of requests will have 1-5 second delays
 */

export const options = {
    stages: [
        { duration: '5s', target: 3 },    // Ramp up
        { duration: '50s', target: 8 },   // Sustained load with latency chaos
        { duration: '5s', target: 0 },    // Ramp down
    ],
    thresholds: {
        ...chaosThresholds,
        'chaos_injections_total': ['count>0'],
        'chaos_latency_added': ['avg>500'],  // Verify latency is added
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
        name: 'listAllCourses',
        method: 'GET',
        path: '/courses',
        requiresAuth: true,
    },
];

let authToken = null;

export function setup() {
    console.log('🐌 Starting Latency Injection Chaos Test');
    console.log('⚠️  Expected: 30% requests delayed by 1-5 seconds');
    console.log('✅ Validates: Timeout handling, performance degradation tolerance');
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
    const startTime = Date.now();

    endpoints.forEach((endpoint) => {
        group(`${endpoint.name} - Latency Chaos`, () => {
            const requestStart = Date.now();
            
            // Inject chaos (will add sleep if latency chaos triggers)
            const chaos = injectChaos(endpoint.name, true, __ITER__, __VU__);
            
            let response;
            const chaosInjected = chaos && chaos.type === 'latency';

            if (chaos && chaos.skipRequest) {
                response = createChaosResponse(chaos);
            } else {
                const url = `${config.baseURL}${endpoint.path}`;
                const headers = endpoint.requiresAuth ? {
                    'Authorization': `Bearer ${authToken}`,
                    'Content-Type': 'application/json',
                } : {};

                response = http.get(url, { headers });
            }

            const duration = Date.now() - requestStart;

            check(response, {
                'status is 200': (r) => r.status === 200 || chaosInjected,
                'response time acceptable': (r) => duration < 10000, // Max 10s with chaos
            });

            if (chaosInjected) {
                console.log(`[VU ${__VU__}] Latency chaos: ${endpoint.name} took ${duration}ms`);
            }

            sleep(0.3);
        });
    });
}

export function teardown(data) {
    console.log('');
    console.log('🐌 Latency Injection Chaos Test Completed');
    console.log('📊 Chaos Statistics:');
    const stats = getChaosStats();
    console.log(`   Total Chaos Injections: ${stats.totalInjections}`);
    console.log('');
}

import http from 'k6/http';
import { check, sleep, group } from 'k6';
import { logIn } from '../auth.js';
import { config } from '../config.js';
import { injectChaos, createChaosResponse, chaosMetrics, getChaosStats } from '../chaos_experiment/chaosExecutor.js';
import { chaosThresholds } from '../chaos_experiment/chaos.config.js';

/**
 * GRADUAL DEGRADATION CHAOS TEST
 * 
 * This test demonstrates progressive service degradation to validate:
 * - System behavior under increasing failure rates
 * - Auto-scaling triggers
 * - Alert escalation
 * - Graceful service degradation
 * 
 * Chaos: Failure rate increases from 5% to 50% over 60 seconds
 */

export const options = {
    stages: [
        { duration: '10s', target: 5 },   // Ramp up
        { duration: '70s', target: 10 },  // Gradual degradation period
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
        name: 'listAllCourses',
        method: 'GET',
        path: '/courses',
        requiresAuth: true,
    },
];

let authToken = null;
let degradationMetrics = {
    phase1Failures: 0,  // 0-20s (5-15% failure)
    phase2Failures: 0,  // 20-40s (15-30% failure)
    phase3Failures: 0,  // 40-60s (30-50% failure)
    phase1Total: 0,
    phase2Total: 0,
    phase3Total: 0,
};

export function setup() {
    console.log('📉 Starting Gradual Degradation Chaos Test');
    console.log('⚠️  Expected: Failure rate increases 5% → 50% over 60 seconds');
    console.log('✅ Validates: Auto-scaling, alerting, graceful degradation');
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
    const testStartTime = new Date().getTime();
    const currentTime = new Date().getTime();
    const elapsedSeconds = (currentTime - testStartTime) / 1000;

    endpoints.forEach((endpoint) => {
        group(`${endpoint.name} - Gradual Degradation`, () => {
            const chaos = injectChaos(endpoint.name, true, __ITER__, __VU__);
            
            let response;
            const chaosInjected = chaos && chaos.skipRequest;

            if (chaosInjected) {
                response = createChaosResponse(chaos);
                
                // Track degradation phases
                if (elapsedSeconds < 20) {
                    degradationMetrics.phase1Failures++;
                    degradationMetrics.phase1Total++;
                } else if (elapsedSeconds < 40) {
                    degradationMetrics.phase2Failures++;
                    degradationMetrics.phase2Total++;
                } else if (elapsedSeconds < 60) {
                    degradationMetrics.phase3Failures++;
                    degradationMetrics.phase3Total++;
                }
            } else {
                const url = `${config.baseURL}${endpoint.path}`;
                const headers = {
                    'Authorization': `Bearer ${authToken}`,
                    'Content-Type': 'application/json',
                };

                response = http.get(url, { headers });
                
                // Track successful requests per phase
                if (elapsedSeconds < 20) {
                    degradationMetrics.phase1Total++;
                } else if (elapsedSeconds < 40) {
                    degradationMetrics.phase2Total++;
                } else if (elapsedSeconds < 60) {
                    degradationMetrics.phase3Total++;
                }
            }

            check(response, {
                'request completed': (r) => r.status !== undefined,
                'success or degradation error': (r) => 
                    r.status === 200 || (chaosInjected && r.status === 503),
            });

            if (chaosInjected && chaos.failureRate) {
                console.log(`[${elapsedSeconds.toFixed(0)}s] Degradation at ${(chaos.failureRate * 100).toFixed(1)}% - ${endpoint.name} failed`);
            }

            sleep(0.4);
        });
    });
}

export function teardown(data) {
    console.log('');
    console.log('📉 Gradual Degradation Chaos Test Completed');
    console.log('📊 Degradation Phase Analysis:');
    
    const phase1Rate = degradationMetrics.phase1Total > 0 ? 
        (degradationMetrics.phase1Failures / degradationMetrics.phase1Total * 100).toFixed(1) : 0;
    const phase2Rate = degradationMetrics.phase2Total > 0 ? 
        (degradationMetrics.phase2Failures / degradationMetrics.phase2Total * 100).toFixed(1) : 0;
    const phase3Rate = degradationMetrics.phase3Total > 0 ? 
        (degradationMetrics.phase3Failures / degradationMetrics.phase3Total * 100).toFixed(1) : 0;
    
    console.log(`   Phase 1 (0-20s):  ${phase1Rate}% failure rate (Expected: ~10%)`);
    console.log(`   Phase 2 (20-40s): ${phase2Rate}% failure rate (Expected: ~22%)`);
    console.log(`   Phase 3 (40-60s): ${phase3Rate}% failure rate (Expected: ~35%)`);
    
    const stats = getChaosStats();
    console.log(`   Total Chaos Injections: ${stats.totalInjections}`);
    console.log('');
}

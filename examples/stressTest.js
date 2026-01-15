/**
 * Stress Test Example
 * 
 * This example shows how to run a stress test with increasing load
 * to find the breaking point of your API.
 * 
 * To run: k6 run .\examples\stressTest.js
 */

import config from '../config.js';
import { endpoints, executionConfig } from '../src/endpoints.config.js';
import { executeWithConfig } from '../src/endpointExecutor.js';

// Override with stress test configuration
export const options = {
    stages: config.stressTest.stages,
    
    thresholds: {
        http_req_duration: ['p(95)<1000'], // 95% of requests under 1s
        http_req_failed: ['rate<0.2'], // Allow higher error rate for stress test
    },
};

export default function () {
    executeWithConfig(endpoints, executionConfig, config);
}

export function setup() {
    console.log('Starting STRESS test...');
    console.log('This test will gradually increase load to find breaking points.');
    return { startTime: new Date().toISOString() };
}

export function teardown(data) {
    console.log('Stress test completed.');
    console.log(`Duration: ${data.startTime} to ${new Date().toISOString()}`);
}

/**
 * Performance Test Suite
 * 
 * This is the main test file that uses the improved framework
 * to execute endpoint tests with configurable parallel and sequential execution.
 * 
 * To run: k6 run .\src\endpointTest.js
 */

import config from '../config.js';
import { endpoints, executionConfig } from './endpoints.config.js';
import { executeWithConfig } from './endpointExecutor.js';

// Export k6 options for load testing
export const options = {
    stages: config.loadTest.stages,
    
    // Thresholds for success criteria
    thresholds: {
        http_req_duration: ['p(95)<500'], // 95% of requests should be below 500ms
        http_req_failed: ['rate<0.1'], // Error rate should be below 10%
    },
};

/**
 * Main test function executed by each VU (Virtual User)
 * This function is called repeatedly during the test duration
 */
export default function () {
    // Execute all configured endpoints based on execution configuration
    executeWithConfig(endpoints, executionConfig, config);
}

/**
 * Setup function - runs once before the test starts
 * Use this for any one-time initialization
 */
export function setup() {
    console.log('Starting performance test...');
    console.log(`Base URL: ${config.baseURL}`);
    console.log(`Enabled endpoints: ${endpoints.filter(e => e.enabled !== false).length}`);
    return { startTime: new Date().toISOString() };
}

/**
 * Teardown function - runs once after the test completes
 * Use this for cleanup or final reporting
 */
export function teardown(data) {
    console.log('Performance test completed.');
    console.log(`Started at: ${data.startTime}`);
    console.log(`Ended at: ${new Date().toISOString()}`);
}

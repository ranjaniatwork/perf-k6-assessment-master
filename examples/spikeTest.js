/**
 * Spike Test Example
 * 
 * This example demonstrates a spike test where load suddenly increases
 * to test how the system handles sudden traffic spikes.
 * 
 * To run: k6 run .\examples\spikeTest.js
 */

import config from '../config.js';
import { endpoints, executionConfig } from '../src/endpoints.config.js';
import { executeWithConfig } from '../src/endpointExecutor.js';

// Override with spike test configuration
export const options = {
    stages: config.spikeTest.stages,
    
    thresholds: {
        http_req_duration: ['p(95)<2000'], // Allow higher latency during spike
        http_req_failed: ['rate<0.3'], // Allow higher error rate during spike
    },
};

export default function () {
    executeWithConfig(endpoints, executionConfig, config);
}

export function setup() {
    console.log('Starting SPIKE test...');
    console.log('This test will suddenly increase load to simulate traffic spikes.');
    return { startTime: new Date().toISOString() };
}

export function teardown(data) {
    console.log('Spike test completed.');
    console.log(`Duration: ${data.startTime} to ${new Date().toISOString()}`);
}

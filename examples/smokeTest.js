/**
 * Smoke Test
 * 
 * A minimal test to verify the framework is working correctly.
 * Run this first to validate your setup.
 * 
 * To run: k6 run .\examples\smokeTest.js
 */

import config from '../config.js';
import { endpoints } from '../src/endpoints.config.js';
import { executeSequential } from '../src/endpointExecutor.js';

// Minimal test options - just 1 VU for 10 seconds
export const options = {
    vus: 1,
    duration: '10s',
    
    thresholds: {
        http_req_failed: ['rate<0.5'], // Allow 50% error rate for smoke test
    },
};

export default function () {
    // Only run enabled endpoints
    const enabledEndpoints = endpoints.filter(e => e.enabled === true);
    
    if (enabledEndpoints.length === 0) {
        console.log('WARNING: No enabled endpoints found!');
        return;
    }
    
    // Run sequentially to see each endpoint clearly
    executeSequential(enabledEndpoints, config, 'smoke_test');
}

export function setup() {
    console.log('===================================');
    console.log('  K6 Framework Smoke Test');
    console.log('===================================');
    console.log(`Base URL: ${config.baseURL}`);
    console.log(`Total endpoints: ${endpoints.length}`);
    console.log(`Enabled endpoints: ${endpoints.filter(e => e.enabled === true).length}`);
    console.log('===================================\n');
    
    return { startTime: new Date().toISOString() };
}

export function teardown(data) {
    console.log('\n===================================');
    console.log('  Smoke Test Complete');
    console.log('===================================');
    console.log(`Started: ${data.startTime}`);
    console.log(`Ended: ${new Date().toISOString()}`);
    console.log('===================================');
}

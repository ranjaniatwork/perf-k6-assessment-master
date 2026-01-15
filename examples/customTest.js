/**
 * Custom Execution Example
 * 
 * This example shows how to create a custom test with specific
 * endpoint selection and execution configuration.
 * 
 * To run: k6 run .\examples\customTest.js
 */

import config from '../config.js';
import { endpoints } from '../src/endpoints.config.js';
import { 
    executeSequential, 
    executeParallel, 
    filterEndpoints 
} from '../src/endpointExecutor.js';

// Custom test options
export const options = {
    vus: 10,
    duration: '30s',
    
    thresholds: {
        http_req_duration: ['p(95)<500'],
        http_req_failed: ['rate<0.05'],
    },
};

export default function () {
    // Example 1: Execute only course-related endpoints sequentially
    const courseEndpoints = filterEndpoints(endpoints, { group: 'courses' });
    executeSequential(courseEndpoints, config, 'Course Operations');
    
    // Example 2: Execute only enrollment endpoints in parallel
    const enrollmentEndpoints = filterEndpoints(endpoints, { group: 'enrollment' });
    executeParallel(enrollmentEndpoints, config, 'Enrollment Operations');
    
    // Example 3: Execute specific endpoints by name
    const specificEndpoints = filterEndpoints(endpoints, { 
        names: ['getCourse', 'listAllCourses'] 
    });
    executeParallel(specificEndpoints, config, 'Specific Endpoints');
}

export function setup() {
    console.log('Starting CUSTOM test...');
    console.log('This test demonstrates custom endpoint selection and execution.');
    return { startTime: new Date().toISOString() };
}

export function teardown(data) {
    console.log('Custom test completed.');
}

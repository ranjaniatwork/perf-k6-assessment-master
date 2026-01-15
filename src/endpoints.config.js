/**
 * Endpoints Configuration
 * 
 * This file defines all the endpoints to be tested.
 * Each endpoint configuration includes:
 * - name: Unique identifier for the endpoint
 * - method: HTTP method (GET, POST, PUT, DELETE, etc.)
 * - path: API endpoint path
 * - requiresAuth: Whether authentication is needed
 * - body: Request body (for POST/PUT requests)
 * - params: Query parameters
 * - headers: Additional headers
 * - validate: Custom validation function
 * - group: Logical grouping for sequential/parallel execution
 * - enabled: Whether to include in test execution
 */

export const endpoints = [
    // Course Management Endpoints
    {
        name: 'getCourse',
        method: 'GET',
        path: '/courses/${config.courseId}',
        requiresAuth: true,
        group: 'courses',
        enabled: true,
        validate: (response) => response.status === 200
    },
    {
        name: 'listAllCourses',
        method: 'GET',
        path: '/courses',
        requiresAuth: true,
        group: 'courses',
        enabled: true,
        validate: (response) => response.status === 200
    },
    {
        name: 'enrollCourse',
        method: 'POST',
        path: '/enroll',
        requiresAuth: true,
        group: 'enrollment',
        enabled: true,
        body: (config) => ({
            course_id: config.courseId,
            user_id: config.userId
        }),
        validate: (response) => response.status === 200 || response.status === 201
    },

    // Example: Additional endpoints (can easily add 100+ endpoints)
    // Uncomment and customize as needed:
    
    /*
    {
        name: 'createCourse',
        method: 'POST',
        path: '/courses',
        requiresAuth: true,
        group: 'courses',
        enabled: false,
        body: (config) => ({
            title: 'New Course',
            description: 'Course Description',
            instructor_id: config.userId
        }),
        validate: (response) => response.status === 201
    },
    {
        name: 'updateCourse',
        method: 'PUT',
        path: '/courses/${config.courseId}',
        requiresAuth: true,
        group: 'courses',
        enabled: false,
        body: (config) => ({
            title: 'Updated Course Title'
        }),
        validate: (response) => response.status === 200
    },
    {
        name: 'deleteCourse',
        method: 'DELETE',
        path: '/courses/${config.courseId}',
        requiresAuth: true,
        group: 'courses',
        enabled: false,
        validate: (response) => response.status === 204 || response.status === 200
    },
    {
        name: 'getUserProfile',
        method: 'GET',
        path: '/users/${config.userId}',
        requiresAuth: true,
        group: 'users',
        enabled: false,
        validate: (response) => response.status === 200
    },
    {
        name: 'updateUserProfile',
        method: 'PUT',
        path: '/users/${config.userId}',
        requiresAuth: true,
        group: 'users',
        enabled: false,
        body: (config) => ({
            email: config.credentials.username,
            name: 'Test User'
        }),
        validate: (response) => response.status === 200
    },
    {
        name: 'listEnrollments',
        method: 'GET',
        path: '/users/${config.userId}/enrollments',
        requiresAuth: true,
        group: 'enrollment',
        enabled: false,
        validate: (response) => response.status === 200
    },
    {
        name: 'getEnrollmentDetails',
        method: 'GET',
        path: '/enrollments/${config.enrollmentId}',
        requiresAuth: true,
        group: 'enrollment',
        enabled: false,
        validate: (response) => response.status === 200
    },
    {
        name: 'unenrollCourse',
        method: 'DELETE',
        path: '/enrollments/${config.enrollmentId}',
        requiresAuth: true,
        group: 'enrollment',
        enabled: false,
        validate: (response) => response.status === 204 || response.status === 200
    },
    {
        name: 'searchCourses',
        method: 'GET',
        path: '/courses/search?q=${config.searchQuery}',
        requiresAuth: false,
        group: 'search',
        enabled: false,
        validate: (response) => response.status === 200
    },
    {
        name: 'getCategories',
        method: 'GET',
        path: '/categories',
        requiresAuth: false,
        group: 'metadata',
        enabled: false,
        validate: (response) => response.status === 200
    }
    */
];

/**
 * Execution Configuration
 * Defines how endpoint groups should be executed
 */
export const executionConfig = {
    // Execute all groups in parallel
    mode: 'parallel', // 'parallel' | 'sequential' | 'mixed'
    
    // Group-specific execution settings
    groups: {
        courses: {
            mode: 'sequential', // Execute all endpoints in this group sequentially
            enabled: true
        },
        enrollment: {
            mode: 'sequential',
            enabled: true
        },
        users: {
            mode: 'parallel',
            enabled: false
        },
        search: {
            mode: 'parallel',
            enabled: false
        },
        metadata: {
            mode: 'parallel',
            enabled: false
        }
    }
};

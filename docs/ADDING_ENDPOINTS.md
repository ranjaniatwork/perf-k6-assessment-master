# How to Add 100+ Endpoints

This guide demonstrates how to easily add many endpoints to the testing framework without code duplication.

## Quick Reference

To add a new endpoint, simply add an object to the `endpoints` array in [src/endpoints.config.js](../src/endpoints.config.js):

```javascript
{
    name: 'yourEndpointName',
    method: 'GET',
    path: '/your/path',
    requiresAuth: true,
    group: 'yourGroup',
    enabled: true
}
```

That's it! No need to write any execution code.

## Step-by-Step Guide

### Step 1: Define Your Endpoint Groups

First, plan your endpoint organization:

```javascript
// Example groups:
- courses: All course-related endpoints
- users: User management endpoints  
- enrollment: Enrollment operations
- assignments: Assignment endpoints
- grades: Grading endpoints
- notifications: Notification endpoints
```

### Step 2: Add Endpoints to Configuration

Open [src/endpoints.config.js](../src/endpoints.config.js) and add your endpoints:

#### Example: Adding 10 User Endpoints

```javascript
export const endpoints = [
    // ... existing endpoints ...
    
    // User Management - 10 endpoints
    {
        name: 'getUserProfile',
        method: 'GET',
        path: '/users/${config.userId}',
        requiresAuth: true,
        group: 'users',
        enabled: true,
        validate: (response) => response.status === 200
    },
    {
        name: 'updateUserProfile',
        method: 'PUT',
        path: '/users/${config.userId}',
        requiresAuth: true,
        group: 'users',
        enabled: true,
        body: (config) => ({
            email: config.credentials.username,
            name: 'Updated Name'
        }),
        validate: (response) => response.status === 200
    },
    {
        name: 'deleteUser',
        method: 'DELETE',
        path: '/users/${config.userId}',
        requiresAuth: true,
        group: 'users',
        enabled: false, // Disabled by default
        validate: (response) => response.status === 204
    },
    {
        name: 'listAllUsers',
        method: 'GET',
        path: '/users',
        requiresAuth: true,
        group: 'users',
        enabled: true,
        validate: (response) => response.status === 200
    },
    {
        name: 'getUserSettings',
        method: 'GET',
        path: '/users/${config.userId}/settings',
        requiresAuth: true,
        group: 'users',
        enabled: true,
        validate: (response) => response.status === 200
    },
    {
        name: 'updateUserSettings',
        method: 'PUT',
        path: '/users/${config.userId}/settings',
        requiresAuth: true,
        group: 'users',
        enabled: true,
        body: (config) => ({
            notifications_enabled: true,
            theme: 'dark'
        }),
        validate: (response) => response.status === 200
    },
    {
        name: 'getUserCourses',
        method: 'GET',
        path: '/users/${config.userId}/courses',
        requiresAuth: true,
        group: 'users',
        enabled: true,
        validate: (response) => response.status === 200
    },
    {
        name: 'getUserAchievements',
        method: 'GET',
        path: '/users/${config.userId}/achievements',
        requiresAuth: true,
        group: 'users',
        enabled: true,
        validate: (response) => response.status === 200
    },
    {
        name: 'uploadUserAvatar',
        method: 'POST',
        path: '/users/${config.userId}/avatar',
        requiresAuth: true,
        group: 'users',
        enabled: false,
        headers: {
            'Content-Type': 'multipart/form-data'
        },
        validate: (response) => response.status === 201
    },
    {
        name: 'searchUsers',
        method: 'GET',
        path: '/users/search?q=${config.searchQuery}',
        requiresAuth: true,
        group: 'users',
        enabled: true,
        validate: (response) => response.status === 200
    }
];
```

### Step 3: Configure Group Execution

Update the `executionConfig` in the same file:

```javascript
export const executionConfig = {
    mode: 'mixed',
    
    groups: {
        courses: {
            mode: 'sequential',
            enabled: true
        },
        users: {
            mode: 'parallel', // New group
            enabled: true
        },
        enrollment: {
            mode: 'sequential',
            enabled: true
        }
    }
};
```

### Step 4: Add Required Config Values

If your endpoints use new config variables, add them to [config.js](../config.js):

```javascript
export default {
  baseURL: "https://api.polanji.com",
  credentials: { /* ... */ },
  
  // Test data
  courseId: 19,
  userId: 13,
  searchQuery: "programming", // Add new variables here
  avatarUrl: "https://example.com/avatar.jpg",
  // ... add more as needed
};
```

## Bulk Adding Endpoints

### Using a Template Pattern

For similar endpoints, use a pattern:

```javascript
// Template for CRUD operations
const createCRUDEndpoints = (resource, groupName) => [
    {
        name: `list${resource}`,
        method: 'GET',
        path: `/${resource.toLowerCase()}`,
        requiresAuth: true,
        group: groupName,
        enabled: true,
        validate: (r) => r.status === 200
    },
    {
        name: `get${resource}`,
        method: 'GET',
        path: `/${resource.toLowerCase()}/\${config.${resource.toLowerCase()}Id}`,
        requiresAuth: true,
        group: groupName,
        enabled: true,
        validate: (r) => r.status === 200
    },
    {
        name: `create${resource}`,
        method: 'POST',
        path: `/${resource.toLowerCase()}`,
        requiresAuth: true,
        group: groupName,
        enabled: true,
        body: (config) => ({ name: `New ${resource}` }),
        validate: (r) => r.status === 201
    },
    {
        name: `update${resource}`,
        method: 'PUT',
        path: `/${resource.toLowerCase()}/\${config.${resource.toLowerCase()}Id}`,
        requiresAuth: true,
        group: groupName,
        enabled: true,
        body: (config) => ({ name: `Updated ${resource}` }),
        validate: (r) => r.status === 200
    },
    {
        name: `delete${resource}`,
        method: 'DELETE',
        path: `/${resource.toLowerCase()}/\${config.${resource.toLowerCase()}Id}`,
        requiresAuth: true,
        group: groupName,
        enabled: false,
        validate: (r) => r.status === 204
    }
];

// Generate endpoints for multiple resources
export const endpoints = [
    ...createCRUDEndpoints('Course', 'courses'),
    ...createCRUDEndpoints('Assignment', 'assignments'),
    ...createCRUDEndpoints('Grade', 'grades'),
    ...createCRUDEndpoints('Notification', 'notifications'),
    // ... etc - easily add 100+ endpoints
];
```

### Using External Files

For very large endpoint sets, split them into multiple files:

```javascript
// src/endpoints/courses.js
export const courseEndpoints = [
    { /* endpoint 1 */ },
    { /* endpoint 2 */ },
    // ... 50 endpoints
];

// src/endpoints/users.js
export const userEndpoints = [
    { /* endpoint 1 */ },
    { /* endpoint 2 */ },
    // ... 30 endpoints
];

// src/endpoints.config.js
import { courseEndpoints } from './endpoints/courses.js';
import { userEndpoints } from './endpoints/users.js';

export const endpoints = [
    ...courseEndpoints,
    ...userEndpoints,
    // ... can easily manage 100+ endpoints
];
```

## Common Patterns

### Pattern 1: GET with ID
```javascript
{
    name: 'getResource',
    method: 'GET',
    path: '/resources/${config.resourceId}',
    requiresAuth: true,
    group: 'resources',
    enabled: true
}
```

### Pattern 2: POST with Dynamic Body
```javascript
{
    name: 'createResource',
    method: 'POST',
    path: '/resources',
    requiresAuth: true,
    group: 'resources',
    enabled: true,
    body: (config) => ({
        title: 'New Resource',
        user_id: config.userId,
        timestamp: new Date().toISOString()
    })
}
```

### Pattern 3: GET with Query Parameters
```javascript
{
    name: 'searchResources',
    method: 'GET',
    path: '/resources?query=${config.searchQuery}&limit=10',
    requiresAuth: true,
    group: 'resources',
    enabled: true
}
```

### Pattern 4: Complex Validation
```javascript
{
    name: 'getResourceList',
    method: 'GET',
    path: '/resources',
    requiresAuth: true,
    group: 'resources',
    enabled: true,
    validate: (response) => {
        if (response.status !== 200) return false;
        const data = response.json();
        return Array.isArray(data) && data.length > 0;
    }
}
```

### Pattern 5: Custom Headers
```javascript
{
    name: 'createWithCustomHeader',
    method: 'POST',
    path: '/resources',
    requiresAuth: true,
    group: 'resources',
    enabled: true,
    headers: {
        'X-Custom-Header': 'custom-value',
        'X-Request-ID': '12345'
    },
    body: (config) => ({ data: 'value' })
}
```

## Best Practices

### 1. Use Descriptive Names
```javascript
// ✅ Good
name: 'getUserEnrollments'
name: 'submitAssignment'
name: 'calculateFinalGrade'

// ❌ Bad
name: 'endpoint1'
name: 'test'
name: 'api'
```

### 2. Group Logically
```javascript
// ✅ Good - grouped by feature
group: 'courses'
group: 'enrollment'
group: 'grades'

// ❌ Bad - unclear grouping
group: 'misc'
group: 'other'
```

### 3. Disable Destructive Operations
```javascript
// ✅ Good - disabled by default
{
    name: 'deleteAllUsers',
    method: 'DELETE',
    path: '/users',
    enabled: false // Explicitly disabled
}
```

### 4. Validate Responses
```javascript
// ✅ Good - specific validation
validate: (r) => r.status === 200 && r.json().id !== null

// ❌ Okay but less specific
validate: (r) => r.status === 200
```

### 5. Use Config Variables
```javascript
// ✅ Good - uses config
path: '/users/${config.userId}/courses/${config.courseId}'

// ❌ Bad - hardcoded
path: '/users/123/courses/456'
```

## Scaling to 100+ Endpoints

### Recommended Structure for Large Projects

```
src/
├── endpoints/
│   ├── auth.endpoints.js       (10 endpoints)
│   ├── courses.endpoints.js    (20 endpoints)
│   ├── users.endpoints.js      (15 endpoints)
│   ├── enrollment.endpoints.js (10 endpoints)
│   ├── assignments.endpoints.js (20 endpoints)
│   ├── grades.endpoints.js     (15 endpoints)
│   ├── notifications.endpoints.js (10 endpoints)
│   └── analytics.endpoints.js  (10 endpoints)
├── endpoints.config.js          (imports all)
├── endpointExecutor.js
└── endpointTest.js
```

### Managing Execution at Scale

```javascript
// Enable/disable entire features
executionConfig = {
    mode: 'mixed',
    groups: {
        // Always enabled
        auth: { mode: 'sequential', enabled: true },
        courses: { mode: 'parallel', enabled: true },
        users: { mode: 'parallel', enabled: true },
        
        // Feature flags
        enrollment: { mode: 'sequential', enabled: true },
        assignments: { mode: 'parallel', enabled: false }, // Temporarily disabled
        grades: { mode: 'sequential', enabled: false },
        
        // Optional features
        notifications: { mode: 'parallel', enabled: false },
        analytics: { mode: 'sequential', enabled: false }
    }
};
```

## Testing Your New Endpoints

After adding endpoints:

1. **Enable One at a Time**: Test each endpoint individually first
2. **Check Logs**: Verify requests are being made correctly
3. **Validate Responses**: Ensure validation logic is working
4. **Start Small**: Use low VU counts initially
5. **Monitor**: Watch for errors in the console

```bash
# Test with minimal load first
k6 run --vus 1 --duration 10s .\src\endpointTest.js

# Gradually increase
k6 run --vus 5 --duration 30s .\src\endpointTest.js

# Full test
k6 run .\src\endpointTest.js
```

## Troubleshooting

### Endpoint Not Running
- Check `enabled: true`
- Verify group is enabled in executionConfig
- Ensure path interpolation variables exist in config

### Authentication Errors
- Verify `requiresAuth: true` is set correctly
- Check token is being passed correctly
- Ensure auth.js login is working

### Validation Failures
- Check validation function logic
- Verify expected response status codes
- Log response body to debug

## Summary

Adding 100+ endpoints is simple:

1. **Add endpoint objects** to endpoints.config.js
2. **Configure groups** in executionConfig
3. **Add config variables** if needed
4. **Run tests** - no code changes needed!

The framework handles all the execution, authentication, validation, and reporting automatically.

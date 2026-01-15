/**
 * Endpoint Executor Module
 * 
 * This module provides a reusable framework for executing API endpoints
 * with support for parallel and sequential execution modes.
 */

import http from 'k6/http';
import { check, group } from 'k6';
import { logIn } from '../auth.js';

/**
 * Cache for authentication token to avoid repeated login calls
 */
let authTokenCache = null;
let authTokenTimestamp = null;
const TOKEN_CACHE_DURATION = 300000; // 5 minutes in milliseconds

/**
 * Get authentication token with caching
 */
function getAuthToken(config) {
    const now = Date.now();
    
    // Return cached token if still valid
    if (authTokenCache && authTokenTimestamp && (now - authTokenTimestamp < TOKEN_CACHE_DURATION)) {
        return authTokenCache;
    }
    
    // Get new token
    authTokenCache = logIn(config);
    authTokenTimestamp = now;
    return authTokenCache;
}

/**
 * Interpolate variables in path string
 * Example: '/courses/${config.courseId}' -> '/courses/19'
 */
function interpolatePath(path, config) {
    return path.replace(/\$\{config\.(\w+)\}/g, (match, key) => {
        return config[key] !== undefined ? config[key] : match;
    });
}

/**
 * Execute a single endpoint
 * 
 * @param {Object} endpoint - Endpoint configuration
 * @param {Object} config - Global configuration
 * @returns {Object} HTTP response
 */
export function executeEndpoint(endpoint, config) {
    const { name, method, path, requiresAuth, body, params, headers = {}, validate } = endpoint;
    
    // Build full URL
    const interpolatedPath = interpolatePath(path, config);
    const fullUrl = `${config.baseURL}${interpolatedPath}`;
    
    // Prepare headers
    const requestHeaders = { ...headers };
    
    // Add authentication if required
    if (requiresAuth) {
        const token = getAuthToken(config);
        requestHeaders.Authorization = `Bearer ${token}`;
    }
    
    // Add Content-Type for POST/PUT requests
    if ((method === 'POST' || method === 'PUT') && !requestHeaders['Content-Type']) {
        requestHeaders['Content-Type'] = 'application/json';
    }
    
    // Prepare request body
    let requestBody = null;
    if (body && typeof body === 'function') {
        requestBody = JSON.stringify(body(config));
    } else if (body) {
        requestBody = JSON.stringify(body);
    }
    
    // Prepare request params
    const requestParams = {
        headers: requestHeaders,
        tags: { name: name }
    };
    
    // Execute request
    const response = http.request(method, fullUrl, requestBody, requestParams);
    
    // Perform validation if provided
    if (validate) {
        check(response, {
            [`${name}: validation passed`]: (r) => validate(r)
        });
    } else {
        // Default validation
        check(response, {
            [`${name}: status is 2xx`]: (r) => r.status >= 200 && r.status < 300
        });
    }
    
    return response;
}

/**
 * Execute multiple endpoints sequentially
 * 
 * @param {Array} endpoints - Array of endpoint configurations
 * @param {Object} config - Global configuration
 * @param {String} groupName - Optional group name for k6 grouping
 */
export function executeSequential(endpoints, config, groupName = null) {
    const executor = () => {
        endpoints.forEach(endpoint => {
            if (endpoint.enabled !== false) {
                executeEndpoint(endpoint, config);
            }
        });
    };
    
    if (groupName) {
        group(groupName, executor);
    } else {
        executor();
    }
}

/**
 * Execute multiple endpoints in parallel
 * 
 * @param {Array} endpoints - Array of endpoint configurations
 * @param {Object} config - Global configuration
 * @param {String} groupName - Optional group name for k6 grouping
 */
export function executeParallel(endpoints, config, groupName = null) {
    const executor = () => {
        // In k6, parallel execution within a VU is simulated by batching requests
        const requests = endpoints
            .filter(endpoint => endpoint.enabled !== false)
            .map(endpoint => {
                const { name, method, path, requiresAuth, body, params, headers = {} } = endpoint;
                
                const interpolatedPath = interpolatePath(path, config);
                const fullUrl = `${config.baseURL}${interpolatedPath}`;
                
                const requestHeaders = { ...headers };
                
                if (requiresAuth) {
                    const token = getAuthToken(config);
                    requestHeaders.Authorization = `Bearer ${token}`;
                }
                
                if ((method === 'POST' || method === 'PUT') && !requestHeaders['Content-Type']) {
                    requestHeaders['Content-Type'] = 'application/json';
                }
                
                let requestBody = null;
                if (body && typeof body === 'function') {
                    requestBody = JSON.stringify(body(config));
                } else if (body) {
                    requestBody = JSON.stringify(body);
                }
                
                return {
                    method: method,
                    url: fullUrl,
                    body: requestBody,
                    params: {
                        headers: requestHeaders,
                        tags: { name: name }
                    }
                };
            });
        
        // Execute batch request
        const responses = http.batch(requests);
        
        // Validate responses
        responses.forEach((response, index) => {
            const endpoint = endpoints.filter(e => e.enabled !== false)[index];
            if (endpoint && endpoint.validate) {
                check(response, {
                    [`${endpoint.name}: validation passed`]: (r) => endpoint.validate(r)
                });
            } else if (endpoint) {
                check(response, {
                    [`${endpoint.name}: status is 2xx`]: (r) => r.status >= 200 && r.status < 300
                });
            }
        });
        
        return responses;
    };
    
    if (groupName) {
        group(groupName, executor);
    } else {
        executor();
    }
}

/**
 * Execute endpoints based on execution configuration
 * 
 * @param {Array} endpoints - Array of endpoint configurations
 * @param {Object} executionConfig - Execution configuration
 * @param {Object} config - Global configuration
 */
export function executeWithConfig(endpoints, executionConfig, config) {
    // Group endpoints by their group property
    const groupedEndpoints = endpoints.reduce((acc, endpoint) => {
        if (endpoint.enabled === false) return acc;
        
        const groupName = endpoint.group || 'default';
        if (!acc[groupName]) {
            acc[groupName] = [];
        }
        acc[groupName].push(endpoint);
        return acc;
    }, {});
    
    // Execute each group according to its configuration
    const groupNames = Object.keys(groupedEndpoints);
    
    if (executionConfig.mode === 'sequential') {
        // Execute all groups sequentially
        groupNames.forEach(groupName => {
            const groupConfig = executionConfig.groups?.[groupName] || { mode: 'sequential', enabled: true };
            
            if (groupConfig.enabled === false) return;
            
            if (groupConfig.mode === 'parallel') {
                executeParallel(groupedEndpoints[groupName], config, groupName);
            } else {
                executeSequential(groupedEndpoints[groupName], config, groupName);
            }
        });
    } else if (executionConfig.mode === 'parallel') {
        // Execute enabled groups in parallel (batch all enabled endpoints)
        const allEnabledEndpoints = groupNames.reduce((acc, groupName) => {
            const groupConfig = executionConfig.groups?.[groupName] || { mode: 'sequential', enabled: true };
            if (groupConfig.enabled !== false) {
                acc.push(...groupedEndpoints[groupName]);
            }
            return acc;
        }, []);
        
        if (allEnabledEndpoints.length > 0) {
            executeParallel(allEnabledEndpoints, config, 'all_endpoints');
        }
    } else if (executionConfig.mode === 'mixed') {
        // Execute each group according to its own configuration
        groupNames.forEach(groupName => {
            const groupConfig = executionConfig.groups?.[groupName] || { mode: 'sequential', enabled: true };
            
            if (groupConfig.enabled === false) return;
            
            if (groupConfig.mode === 'parallel') {
                executeParallel(groupedEndpoints[groupName], config, groupName);
            } else {
                executeSequential(groupedEndpoints[groupName], config, groupName);
            }
        });
    }
}

/**
 * Get enabled endpoints filtered by group or name
 * 
 * @param {Array} allEndpoints - All endpoint configurations
 * @param {Object} filters - Filter criteria { group: 'groupName', names: ['endpoint1', 'endpoint2'] }
 * @returns {Array} Filtered endpoints
 */
export function filterEndpoints(allEndpoints, filters = {}) {
    return allEndpoints.filter(endpoint => {
        if (endpoint.enabled === false) return false;
        
        if (filters.group && endpoint.group !== filters.group) return false;
        
        if (filters.names && !filters.names.includes(endpoint.name)) return false;
        
        return true;
    });
}

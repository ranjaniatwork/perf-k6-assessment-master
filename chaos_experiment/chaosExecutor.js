import { sleep } from 'k6';
import { Counter, Trend } from 'k6/metrics';
import { chaosExperiments, isChaosActive, getGradualFailureRate, parseTime } from './chaos.config.js';

/**
 * Chaos Executor - Utilities for injecting chaos into k6 tests
 */

// Custom metrics for chaos tracking
export const chaosMetrics = {
    chaosInjections: new Counter('chaos_injections_total'),
    chaosErrors: new Counter('chaos_errors_injected'),
    chaosLatency: new Trend('chaos_latency_added'),
    chaosRecovery: new Trend('chaos_recovery_time'),
};

// Track chaos state
let chaosState = {
    startTime: Date.now(),
    consecutiveFailures: 0,
    circuitBreakerOpen: false,
    circuitBreakerOpenTime: 0,
    totalChaosInjections: 0,
    experimentLogs: [],
};

/**
 * Inject error chaos - randomly fail requests
 */
export function injectErrorChaos(endpointName, __ITER__, __VU__) {
    const elapsedTime = Date.now() - chaosState.startTime;
    const experiment = chaosExperiments.errorInjection;
    
    if (!isChaosActive('errorInjection', elapsedTime)) {
        return null; // No chaos
    }

    // Check if this endpoint is affected
    if (experiment.affectedEndpoints !== 'all' && 
        !experiment.affectedEndpoints.includes(endpointName)) {
        return null;
    }

    // Random error injection based on error rate
    if (Math.random() < experiment.errorRate) {
        const errorCode = experiment.errorCodes[
            Math.floor(Math.random() * experiment.errorCodes.length)
        ];
        
        chaosMetrics.chaosInjections.add(1);
        chaosMetrics.chaosErrors.add(1);
        
        logChaosEvent('ERROR_INJECTION', endpointName, {
            errorCode,
            iteration: __ITER__,
            vu: __VU__,
        });

        return {
            chaos: true,
            type: 'error',
            errorCode,
            skipRequest: true,
        };
    }

    return null;
}

/**
 * Inject latency chaos - add artificial delays
 */
export function injectLatencyChaos(endpointName, __ITER__, __VU__) {
    const elapsedTime = Date.now() - chaosState.startTime;
    const experiment = chaosExperiments.latencyInjection;
    
    if (!isChaosActive('latencyInjection', elapsedTime)) {
        return null;
    }

    // Random latency injection based on affected percentage
    if (Math.random() < experiment.affectedPercentage) {
        let latencyMs;
        
        switch (experiment.distribution) {
            case 'uniform':
                latencyMs = experiment.minLatencyMs + 
                    Math.random() * (experiment.maxLatencyMs - experiment.minLatencyMs);
                break;
            case 'normal':
                // Simplified normal distribution
                const mean = (experiment.minLatencyMs + experiment.maxLatencyMs) / 2;
                const stdDev = (experiment.maxLatencyMs - experiment.minLatencyMs) / 4;
                latencyMs = mean + (Math.random() - 0.5) * 2 * stdDev;
                break;
            case 'spike':
                // 90% low latency, 10% high spikes
                latencyMs = Math.random() < 0.9 ? 
                    experiment.minLatencyMs : experiment.maxLatencyMs;
                break;
            default:
                latencyMs = experiment.minLatencyMs;
        }

        chaosMetrics.chaosInjections.add(1);
        chaosMetrics.chaosLatency.add(latencyMs);
        
        logChaosEvent('LATENCY_INJECTION', endpointName, {
            latencyMs: latencyMs.toFixed(0),
            iteration: __ITER__,
        });

        sleep(latencyMs / 1000); // k6 sleep takes seconds
        
        return {
            chaos: true,
            type: 'latency',
            latencyMs,
        };
    }

    return null;
}

/**
 * Inject intermittent failure chaos
 */
export function injectIntermittentFailure(endpointName, __ITER__, __VU__) {
    const elapsedTime = Date.now() - chaosState.startTime;
    const experiment = chaosExperiments.intermittentFailures;
    
    if (!isChaosActive('intermittentFailures', elapsedTime)) {
        return null;
    }

    let shouldFail = false;

    switch (experiment.failurePattern) {
        case 'random':
            shouldFail = Math.random() < experiment.failureRate;
            break;
        
        case 'burst':
            const burstMs = parseTime(experiment.burstDuration);
            const intervalMs = parseTime(experiment.burstInterval);
            const startMs = parseTime(experiment.startAfter);
            const timeSinceStart = elapsedTime - startMs;
            const positionInCycle = timeSinceStart % intervalMs;
            
            shouldFail = positionInCycle < burstMs;
            break;
        
        case 'periodic':
            // Fail every Nth request
            const period = Math.floor(1 / experiment.failureRate);
            shouldFail = __ITER__ % period === 0;
            break;
    }

    if (shouldFail) {
        chaosMetrics.chaosInjections.add(1);
        chaosMetrics.chaosErrors.add(1);
        
        logChaosEvent('INTERMITTENT_FAILURE', endpointName, {
            pattern: experiment.failurePattern,
            iteration: __ITER__,
        });

        return {
            chaos: true,
            type: 'intermittent_failure',
            errorCode: 503,
            skipRequest: true,
        };
    }

    return null;
}

/**
 * Inject timeout chaos
 */
export function injectTimeoutChaos(endpointName, __ITER__) {
    const elapsedTime = Date.now() - chaosState.startTime;
    const experiment = chaosExperiments.timeoutChaos;
    
    if (!isChaosActive('timeoutChaos', elapsedTime)) {
        return null;
    }

    if (Math.random() < experiment.timeoutRate) {
        chaosMetrics.chaosInjections.add(1);
        
        logChaosEvent('TIMEOUT_INJECTION', endpointName, {
            timeoutMs: experiment.timeoutMs,
            iteration: __ITER__,
        });

        sleep(experiment.timeoutMs / 1000); // Simulate timeout
        
        return {
            chaos: true,
            type: 'timeout',
            errorCode: 504,
            skipRequest: true,
        };
    }

    return null;
}

/**
 * Inject gradual degradation chaos
 */
export function injectGradualDegradation(endpointName, __ITER__) {
    const elapsedTime = Date.now() - chaosState.startTime;
    const experiment = chaosExperiments.gradualDegradation;
    const startMs = parseTime(experiment.startAfter);
    const rampMs = parseTime(experiment.rampDuration);
    
    if (elapsedTime < startMs || elapsedTime > startMs + rampMs) {
        return null;
    }

    const currentFailureRate = getGradualFailureRate('gradualDegradation', elapsedTime);
    
    if (Math.random() < currentFailureRate) {
        chaosMetrics.chaosInjections.add(1);
        chaosMetrics.chaosErrors.add(1);
        
        logChaosEvent('GRADUAL_DEGRADATION', endpointName, {
            failureRate: (currentFailureRate * 100).toFixed(1) + '%',
            iteration: __ITER__,
        });

        return {
            chaos: true,
            type: 'gradual_degradation',
            errorCode: 503,
            failureRate: currentFailureRate,
            skipRequest: true,
        };
    }

    return null;
}

/**
 * Test circuit breaker behavior
 */
export function injectCircuitBreakerChaos(endpointName, requestSuccess, __ITER__) {
    const elapsedTime = Date.now() - chaosState.startTime;
    const experiment = chaosExperiments.circuitBreakerTest;
    
    if (!isChaosActive('circuitBreakerTest', elapsedTime)) {
        // Reset circuit breaker when chaos period ends
        chaosState.consecutiveFailures = 0;
        chaosState.circuitBreakerOpen = false;
        return null;
    }

    // Check if circuit breaker should open
    if (!chaosState.circuitBreakerOpen) {
        if (!requestSuccess) {
            chaosState.consecutiveFailures++;
            
            if (chaosState.consecutiveFailures >= experiment.consecutiveFailures) {
                chaosState.circuitBreakerOpen = true;
                chaosState.circuitBreakerOpenTime = Date.now();
                
                logChaosEvent('CIRCUIT_BREAKER_OPEN', endpointName, {
                    consecutiveFailures: chaosState.consecutiveFailures,
                });
            }
        } else {
            chaosState.consecutiveFailures = 0;
        }
    }

    // Circuit breaker is open
    if (chaosState.circuitBreakerOpen) {
        const openDuration = Date.now() - chaosState.circuitBreakerOpenTime;
        const recoveryMs = parseTime(experiment.recoveryTime);
        
        // Try to close after recovery time
        if (openDuration >= recoveryMs) {
            chaosState.circuitBreakerOpen = false;
            chaosState.consecutiveFailures = 0;
            chaosMetrics.chaosRecovery.add(openDuration);
            
            logChaosEvent('CIRCUIT_BREAKER_CLOSED', endpointName, {
                recoveryTime: openDuration,
            });
            
            return null;
        }

        // Fail fast while circuit is open
        if (Math.random() < experiment.failureRate) {
            chaosMetrics.chaosInjections.add(1);
            
            return {
                chaos: true,
                type: 'circuit_breaker_open',
                errorCode: 503,
                skipRequest: true,
            };
        }
    }

    return null;
}

/**
 * Master chaos injector - combines all chaos types
 */
export function injectChaos(endpointName, requestSuccess = true, __ITER__ = 0, __VU__ = 1) {
    // Try each chaos experiment in order
    let chaos;

    // Error injection
    chaos = injectErrorChaos(endpointName, __ITER__, __VU__);
    if (chaos) return chaos;

    // Latency injection
    chaos = injectLatencyChaos(endpointName, __ITER__, __VU__);
    if (chaos) return chaos;

    // Intermittent failures
    chaos = injectIntermittentFailure(endpointName, __ITER__, __VU__);
    if (chaos) return chaos;

    // Timeout chaos
    chaos = injectTimeoutChaos(endpointName, __ITER__);
    if (chaos) return chaos;

    // Gradual degradation
    chaos = injectGradualDegradation(endpointName, __ITER__);
    if (chaos) return chaos;

    // Circuit breaker (requires request success state)
    chaos = injectCircuitBreakerChaos(endpointName, requestSuccess, __ITER__);
    if (chaos) return chaos;

    return null; // No chaos injected
}

/**
 * Create a simulated error response
 */
export function createChaosResponse(chaosResult) {
    return {
        status: chaosResult.errorCode || 500,
        body: JSON.stringify({
            error: 'Chaos Experiment Active',
            chaosType: chaosResult.type,
            message: `This is a simulated ${chaosResult.errorCode} error for chaos testing`,
        }),
        headers: {
            'Content-Type': 'application/json',
            'X-Chaos-Injected': 'true',
            'X-Chaos-Type': chaosResult.type,
        },
        json: () => ({
            error: 'Chaos Experiment Active',
            chaosType: chaosResult.type,
        }),
    };
}

/**
 * Log chaos events for debugging
 */
function logChaosEvent(eventType, endpointName, details) {
    const event = {
        timestamp: new Date().toISOString(),
        type: eventType,
        endpoint: endpointName,
        ...details,
    };
    
    chaosState.experimentLogs.push(event);
    chaosState.totalChaosInjections++;
    
    // Console log for real-time monitoring
    console.log(`[CHAOS] ${eventType}: ${endpointName} - ${JSON.stringify(details)}`);
}

/**
 * Get chaos statistics
 */
export function getChaosStats() {
    return {
        totalInjections: chaosState.totalChaosInjections,
        circuitBreakerState: chaosState.circuitBreakerOpen ? 'OPEN' : 'CLOSED',
        consecutiveFailures: chaosState.consecutiveFailures,
        eventCount: chaosState.experimentLogs.length,
    };
}

/**
 * Reset chaos state (useful between test iterations)
 */
export function resetChaosState() {
    chaosState = {
        startTime: Date.now(),
        consecutiveFailures: 0,
        circuitBreakerOpen: false,
        circuitBreakerOpenTime: 0,
        totalChaosInjections: 0,
        experimentLogs: [],
    };
}

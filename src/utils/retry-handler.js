/**
 * Retry Handler - Exponential backoff with circuit breaker pattern
 */

export class RetryHandler {
    constructor(maxRetries = 3, baseDelay = 1000) {
        this.maxRetries = maxRetries;
        this.baseDelay = baseDelay;
        this.failures = new Map(); // Track failures per operation
    }

    async executeWithRetry(operation, operationName = 'operation') {
        let lastError;

        for (let attempt = 0; attempt <= this.maxRetries; attempt++) {
            try {
                const result = await operation();

                // Reset failure count on success
                this.failures.delete(operationName);

                return { success: true, data: result };
            } catch (error) {
                lastError = error;

                // Track failure
                const failureCount = (this.failures.get(operationName) || 0) + 1;
                this.failures.set(operationName, failureCount);

                // Check if we should retry
                if (attempt < this.maxRetries && this.isRetriable(error)) {
                    const delay = this.calculateDelay(attempt);
                    console.log(`[Retry] Attempt ${attempt + 1}/${this.maxRetries} failed. Retrying in ${delay}ms...`);
                    await this.sleep(delay);
                } else {
                    break;
                }
            }
        }

        // All retries exhausted
        return {
            success: false,
            error: lastError,
            message: this.getUserFriendlyError(lastError, operationName)
        };
    }

    isRetriable(error) {
        // Determine if error is transient and worth retrying
        const retriablePatterns = [
            /503/i,
            /timeout/i,
            /overloaded/i,
            /ECONNREFUSED/i,
            /ETIMEDOUT/i,
            /rate limit/i,
            /too many requests/i
        ];

        const errorMessage = error.message || String(error);
        return retriablePatterns.some(pattern => pattern.test(errorMessage));
    }

    calculateDelay(attempt) {
        // Exponential backoff: 1s, 2s, 4s, 8s...
        return Math.min(this.baseDelay * Math.pow(2, attempt), 30000); // Max 30s
    }

    getUserFriendlyError(error, operationName) {
        const errorMessage = error.message || String(error);

        if (/503|overloaded/i.test(errorMessage)) {
            return `The AI service is currently overloaded. I tried ${this.maxRetries + 1} times but it's still busy. Please try again in a few minutes.`;
        }

        if (/ECONNREFUSED|ETIMEDOUT/i.test(errorMessage)) {
            return `Cannot connect to the service. Please check your internet connection.`;
        }

        if (/rate limit|too many requests/i.test(errorMessage)) {
            return `We've hit the rate limit. Please wait a moment before trying again.`;
        }

        if (/404|not found/i.test(errorMessage)) {
            return `The requested resource was not found. This might be a configuration issue.`;
        }

        if (/401|403|unauthorized/i.test(errorMessage)) {
            return `Authentication failed. Please check your API credentials.`;
        }

        // Generic error
        return `${operationName} failed: ${errorMessage}`;
    }

    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    // Circuit breaker: check if operation has failed too many times
    isCircuitOpen(operationName, threshold = 10) {
        const failureCount = this.failures.get(operationName) || 0;
        return failureCount >= threshold;
    }

    resetCircuit(operationName) {
        this.failures.delete(operationName);
    }
}

export default new RetryHandler();

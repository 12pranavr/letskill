/**
 * Simple Rate Limiter and Retry Utility for Gemini API
 */
export class RateLimiter {
    constructor(maxRequestsPerMinute = 15) {
        this.queue = [];
        this.interval = 60000 / maxRequestsPerMinute; // ms between requests
        this.lastCallTime = 0;
        this.processing = false;
    }

    async schedule(fn) {
        return new Promise((resolve, reject) => {
            this.queue.push({ fn, resolve, reject });
            this.processQueue();
        });
    }

    async processQueue() {
        if (this.processing || this.queue.length === 0) return;
        this.processing = true;

        while (this.queue.length > 0) {
            const now = Date.now();
            const timeSinceLastCall = now - this.lastCallTime;
            const waitTime = Math.max(0, this.interval - timeSinceLastCall);

            if (waitTime > 0) {
                await new Promise(resolve => setTimeout(resolve, waitTime));
            }

            const { fn, resolve, reject } = this.queue.shift();

            try {
                this.lastCallTime = Date.now();
                const result = await this.executeWithRetry(fn);
                resolve(result);
            } catch (error) {
                reject(error);
            }
        }

        this.processing = false;
    }

    async executeWithRetry(fn, retries = 3) {
        for (let i = 0; i < retries; i++) {
            try {
                return await fn();
            } catch (error) {
                const isRateLimit = error.status === 429 || (error.message && error.message.includes('429'));

                if (isRateLimit && i < retries - 1) {
                    const delay = (Math.pow(2, i) * 1000) + (Math.random() * 1000); // Exponential backoff
                    console.warn(`[RateLimiter] 429 hit. Retrying in ${Math.round(delay)}ms...`);
                    await new Promise(resolve => setTimeout(resolve, delay));
                    continue;
                }
                throw error;
            }
        }
    }
}

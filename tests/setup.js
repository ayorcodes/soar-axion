// Test setup file
process.env.NODE_ENV = 'test';
process.env.ENV = 'test';

// Mock environment variables
process.env.LONG_TOKEN_SECRET = 'test-long-token-secret-key-for-testing-purposes-only';
process.env.SHORT_TOKEN_SECRET = 'test-short-token-secret-key-for-testing-purposes-only';
process.env.NACL_SECRET = 'dGVzdC1uYWNsLXNlY3JldC1rZXktZm9yLXRlc3RpbmctcHVycG9zZXMtb25seQ=='; // base64 encoded
process.env.MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/axion-test';
process.env.REDIS_URI = process.env.REDIS_URI || 'redis://localhost:6379';
process.env.CACHE_PREFIX = 'test:cache';
process.env.CORTEX_PREFIX = 'test:cortex';
process.env.OYSTER_PREFIX = 'test:oyster';
process.env.USER_PORT = '5111';

// Suppress console logs during tests (optional)
// console.log = jest.fn();
// console.error = jest.fn();

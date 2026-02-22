/**
 * Centralized error handling utilities
 */

/**
 * Handle database errors
 * @param {Error} error - Database error
 * @returns {object} - Formatted error response
 */
const handleDatabaseError = (error) => {
    console.error('Database error:', error);

    // MongoDB duplicate key error
    if (error.code === 11000 || error.name === 'MongoError') {
        const field = Object.keys(error.keyPattern || {})[0] || 'field';
        return {
            error: `${field} already exists`,
            code: 409
        };
    }

    // MongoDB validation error
    if (error.name === 'ValidationError') {
        const errors = {};
        Object.keys(error.errors || {}).forEach(key => {
            errors[key] = error.errors[key].message;
        });
        return {
            errors,
            code: 400
        };
    }

    // Cast error (invalid ID format)
    if (error.name === 'CastError') {
        return {
            error: 'Invalid ID format',
            code: 400
        };
    }

    // Generic database error
    return {
        error: 'Database operation failed',
        code: 500
    };
};

/**
 * Handle validation errors
 * @param {object} validationResult - Validation result from validators
 * @returns {object|null} - Error response or null if valid
 */
const handleValidationError = (validationResult) => {
    if (!validationResult) return null;

    if (validationResult.errors) {
        return {
            errors: validationResult.errors,
            code: 400
        };
    }

    if (validationResult.error) {
        return {
            error: validationResult.error,
            code: 400
        };
    }

    return validationResult;
};

/**
 * Handle authorization errors
 * @param {string} message - Error message
 * @returns {object} - Error response
 */
const handleAuthorizationError = (message = 'Unauthorized') => {
    return {
        error: message,
        code: 403
    };
};

/**
 * Handle not found errors
 * @param {string} resource - Resource name
 * @returns {object} - Error response
 */
const handleNotFoundError = (resource = 'Resource') => {
    return {
        error: `${resource} not found`,
        code: 404
    };
};

/**
 * Wrap async function with error handling
 * @param {Function} fn - Async function to wrap
 * @returns {Function} - Wrapped function
 */
const asyncHandler = (fn) => {
    return async (...args) => {
        try {
            return await fn(...args);
        } catch (error) {
            console.error('Async handler error:', error);
            return handleDatabaseError(error);
        }
    };
};

module.exports = {
    handleDatabaseError,
    handleValidationError,
    handleAuthorizationError,
    handleNotFoundError,
    asyncHandler
};

/**
 * Security utilities for input sanitization and validation
 */

/**
 * Sanitize string input - remove potentially dangerous characters
 * @param {string} input - Input string to sanitize
 * @returns {string} - Sanitized string
 */
const sanitizeString = (input) => {
    if (typeof input !== 'string') return input;
    
    return input
        .trim()
        .replace(/[<>]/g, '') // Remove < and > to prevent XSS
        .replace(/javascript:/gi, '') // Remove javascript: protocol
        .replace(/on\w+=/gi, '') // Remove event handlers like onclick=
        .replace(/&lt;/g, '')
        .replace(/&gt;/g, '')
        .replace(/&amp;/g, '&')
        .replace(/&quot;/g, '"')
        .replace(/&#x27;/g, "'")
        .replace(/&#x2F;/g, '/');
};

/**
 * Sanitize object recursively
 * @param {object} obj - Object to sanitize
 * @returns {object} - Sanitized object
 */
const sanitizeObject = (obj) => {
    if (!obj || typeof obj !== 'object') return obj;
    if (Array.isArray(obj)) {
        return obj.map(item => sanitizeObject(item));
    }
    
    const sanitized = {};
    for (const key in obj) {
        if (obj.hasOwnProperty(key)) {
            const value = obj[key];
            if (typeof value === 'string') {
                sanitized[key] = sanitizeString(value);
            } else if (typeof value === 'object' && value !== null) {
                sanitized[key] = sanitizeObject(value);
            } else {
                sanitized[key] = value;
            }
        }
    }
    return sanitized;
};

/**
 * Sanitize email - basic email sanitization
 * @param {string} email - Email to sanitize
 * @returns {string} - Sanitized email
 */
const sanitizeEmail = (email) => {
    if (!email || typeof email !== 'string') return email;
    return email.trim().toLowerCase().replace(/[<>]/g, '');
};

/**
 * Sanitize phone number - remove non-digit characters except + and spaces
 * @param {string} phone - Phone number to sanitize
 * @returns {string} - Sanitized phone number
 */
const sanitizePhone = (phone) => {
    if (!phone || typeof phone !== 'string') return phone;
    return phone.replace(/[^\d+\s-()]/g, '').trim();
};

/**
 * Escape HTML special characters
 * @param {string} input - Input string
 * @returns {string} - Escaped string
 */
const escapeHtml = (input) => {
    if (typeof input !== 'string') return input;
    const map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#x27;',
        '/': '&#x2F;'
    };
    return input.replace(/[&<>"'/]/g, (m) => map[m]);
};

/**
 * Validate and sanitize MongoDB ObjectId or custom ID
 * @param {string|Object} id - ID to validate (can be string or MongoDB ObjectId)
 * @returns {string|null} - Sanitized ID or null if invalid
 */
const sanitizeId = (id) => {
    if (!id) return null;
    
    // Handle MongoDB ObjectId objects
    if (id.toString && typeof id.toString === 'function') {
        id = id.toString();
    }
    
    if (typeof id !== 'string') return null;
    
    // Allow alphanumeric, hyphens, underscores (for custom IDs like nanoid)
    const sanitized = id.trim().replace(/[^a-zA-Z0-9_-]/g, '');
    if (sanitized.length === 0 || sanitized.length > 50) return null;
    return sanitized;
};

/**
 * Validate number input
 * @param {*} input - Input to validate
 * @param {object} options - { min, max, integer }
 * @returns {number|null} - Validated number or null
 */
const sanitizeNumber = (input, options = {}) => {
    const num = Number(input);
    if (isNaN(num)) return null;
    
    if (options.integer && !Number.isInteger(num)) return null;
    if (options.min !== undefined && num < options.min) return null;
    if (options.max !== undefined && num > options.max) return null;
    
    return num;
};

/**
 * Sanitize date string
 * @param {string} dateString - Date string to sanitize
 * @returns {Date|null} - Valid Date object or null
 */
const sanitizeDate = (dateString) => {
    if (!dateString) return null;
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return null;
    return date;
};

/**
 * Check for SQL injection patterns (defensive, Mongoose handles this but good to check)
 * @param {string} input - Input to check
 * @returns {boolean} - True if potentially dangerous
 */
const hasSqlInjectionPattern = (input) => {
    if (typeof input !== 'string') return false;
    const dangerousPatterns = [
        /(\b(SELECT|INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|EXEC|EXECUTE|UNION|SCRIPT)\b)/gi,
        /(--|;|\*|'|"|`)/g,
        /(\bOR\b.*=.*)/gi,
        /(\bAND\b.*=.*)/gi
    ];
    return dangerousPatterns.some(pattern => pattern.test(input));
};

/**
 * Sanitize request body
 * @param {object} body - Request body
 * @returns {object} - Sanitized body
 */
const sanitizeRequestBody = (body) => {
    if (!body || typeof body !== 'object') return body;
    return sanitizeObject(body);
};

module.exports = {
    sanitizeString,
    sanitizeObject,
    sanitizeEmail,
    sanitizePhone,
    escapeHtml,
    sanitizeId,
    sanitizeNumber,
    sanitizeDate,
    hasSqlInjectionPattern,
    sanitizeRequestBody
};

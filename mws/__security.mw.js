const security = require('../libs/security');

module.exports = ({ meta, config, managers }) => {
    return ({ req, res, next, end, results }) => {
        try {
            // Sanitize request body
            if (req.body && typeof req.body === 'object') {
                req.body = security.sanitizeRequestBody(req.body);
            }

            // Sanitize query parameters
            if (req.query && typeof req.query === 'object') {
                req.query = security.sanitizeObject(req.query);
            }

            // Sanitize route parameters
            if (req.params && typeof req.params === 'object') {
                for (const key in req.params) {
                    if (req.params.hasOwnProperty(key)) {
                        const value = req.params[key];
                        if (typeof value === 'string') {
                            // Use sanitizeId for ID-like parameters (ends with 'Id' or 'id')
                            if (key.toLowerCase().endsWith('id')) {
                                req.params[key] = security.sanitizeId(value) || value;
                            } else {
                                req.params[key] = security.sanitizeString(value);
                            }
                        }
                    }
                }
            }

            // Check for SQL injection patterns in string inputs
            const checkForSqlInjection = (obj) => {
                if (!obj || typeof obj !== 'object') return false;
                for (const key in obj) {
                    if (obj.hasOwnProperty(key)) {
                        const value = obj[key];
                        if (typeof value === 'string' && security.hasSqlInjectionPattern(value)) {
                            return true;
                        } else if (typeof value === 'object' && value !== null) {
                            if (checkForSqlInjection(value)) return true;
                        }
                    }
                }
                return false;
            };

            if (checkForSqlInjection(req.body) || checkForSqlInjection(req.query)) {
                return managers.responseDispatcher.dispatch(res, {
                    ok: false,
                    code: 400,
                    message: 'Invalid input detected'
                });
            }

            next();
        } catch (err) {
            console.error('Security middleware error:', err);
            return managers.responseDispatcher.dispatch(res, {
                ok: false,
                code: 500,
                message: 'Security validation error'
            });
        }
    }
}

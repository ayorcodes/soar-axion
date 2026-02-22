const { nanoid } = require('nanoid');
const md5 = require('md5');
const security = require('../../libs/security');
const errorHandler = require('../_common/errorHandler');

module.exports = class Auth {
    constructor({ config, cache, managers, validators, mongomodels }) {
        this.config = config;
        this.cache = cache;
        this.managers = managers;
        this.validators = validators;
        this.mongomodels = mongomodels;
        this.tokenManager = managers.token;
        
        this.httpExposed = ['login', 'refreshToken', 'logout'];
    }

    async login({ usernameOrEmail, password, __device }) {
        try {
            // Sanitize inputs
            const sanitizedUsernameOrEmail = security.sanitizeString(usernameOrEmail);
            
            // Validation
            const validation = errorHandler.handleValidationError(
                await this.validators.user.login({ usernameOrEmail: sanitizedUsernameOrEmail, password })
            );
            if (validation) return validation;

            // Find user by username or email
            let user;
            if (this.mongomodels && this.mongomodels.user) {
                user = await this.mongomodels.user.findByCredentials(sanitizedUsernameOrEmail);
            } else {
                // Fallback: try cache (not ideal, but for development)
                return { error: 'Database connection required for login', code: 503 };
            }

            if (!user) {
                // Don't reveal if username/email exists (security best practice)
                return { error: 'Invalid credentials', code: 401 };
            }

            // Check if user is active
            if (user.status !== 'active') {
                return { error: 'Account is inactive or suspended', code: 403 };
            }

            // Verify password
            const isPasswordValid = await user.comparePassword(password);
            if (!isPasswordValid) {
                // Don't reveal if username/email exists (security best practice)
                return { error: 'Invalid credentials', code: 401 };
            }

        // Update last login
        user.lastLogin = Date.now();
        await user.save();

        // Generate tokens
        const userId = user._id || user.id;
        const userKey = user.getUserKey ? user.getUserKey() : `${userId}:${user.email}`;
        const deviceId = __device ? md5(JSON.stringify(__device)) : md5('default');
        const sessionId = nanoid();

        const longToken = this.tokenManager.genLongToken({
            userId,
            userKey,
            role: user.role,
            schoolId: user.schoolId
        });

        const shortToken = this.tokenManager.genShortToken({
            userId,
            userKey,
            sessionId,
            deviceId,
            role: user.role,
            schoolId: user.schoolId
        });

        // Store session in cache
        await this.cache.hash.set({
            key: `session:${sessionId}`,
            data: {
                userId,
                deviceId,
                createdAt: Date.now(),
                lastActivity: Date.now()
            }
        });

        // Cache user data
        await this.cache.hash.set({
            key: `user:${userId}`,
            data: {
                id: userId,
                username: user.username,
                email: user.email,
                role: user.role,
                schoolId: user.schoolId,
                status: user.status
            }
        });

            return {
                data: {
                    user: {
                        id: userId,
                        username: user.username,
                        email: user.email,
                        role: user.role,
                        schoolId: user.schoolId
                    },
                    longToken,
                    shortToken
                }
            };
        } catch (error) {
            console.error('login error:', error);
            const dbError = errorHandler.handleDatabaseError(error);
            return dbError;
        }
    }

    async refreshToken({ __longToken, __device }) {
        if (!__longToken || !__longToken.userId) {
            return { error: 'Invalid or expired token' };
        }

        const userId = __longToken.userId;
        const userKey = __longToken.userKey;
        const role = __longToken.role;
        const schoolId = __longToken.schoolId;

        // Verify user still exists and is active
        let user;
        if (this.mongomodels && this.mongomodels.user) {
            user = await this.mongomodels.user.findOne({ 
                $or: [{ id: userId }, { _id: userId }] 
            });
        } else {
            user = await this.cache.hash.get({ key: `user:${userId}` });
        }

        if (!user) {
            return { error: 'User not found' };
        }

        if (user.status !== 'active') {
            return { error: 'Account is inactive or suspended' };
        }

        // Generate new short token
        const deviceId = __device ? md5(JSON.stringify(__device)) : md5('default');
        const sessionId = nanoid();

        const shortToken = this.tokenManager.genShortToken({
            userId,
            userKey,
            sessionId,
            deviceId,
            role: role || user.role,
            schoolId: schoolId !== undefined ? schoolId : user.schoolId
        });

        // Store session
        await this.cache.hash.set({
            key: `session:${sessionId}`,
            data: {
                userId,
                deviceId,
                createdAt: Date.now(),
                lastActivity: Date.now()
            }
        });

        return {
            data: {
                shortToken
            }
        };
    }

    async logout({ __token }) {
        if (!__token || !__token.sessionId) {
            return { error: 'Invalid session' };
        }

        // Remove session from cache
        try {
            await this.cache.string.delete({ key: `session:${__token.sessionId}` });
        } catch (err) {
            // If session doesn't exist, that's okay
            console.log('Session removal note:', err.message);
        }

        return {
            data: {
                message: 'Logged out successfully'
            }
        };
    }
}

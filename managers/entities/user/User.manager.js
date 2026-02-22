const { nanoid } = require('nanoid');

module.exports = class User { 

    constructor({utils, cache, config, cortex, managers, validators, mongomodels }={}){
        this.config              = config;
        this.cortex              = cortex;
        this.validators          = validators; 
        this.mongomodels         = mongomodels;
        this.tokenManager        = managers.token;
        this.cache               = cache;
        this.usersCollection     = "users";
        this.httpExposed         = ['createUser', 'get=getProfile', 'updateProfile'];
    }

    async createUser({username, email, password, role, schoolId, __token, __role}){
        // Only superadmin can create users
        if (__role && __role.role !== 'superadmin') {
            return { error: 'Unauthorized: Only superadmin can create users' };
        }

        const userData = {username, email, password, role, schoolId};

        // Data validation
        let result = await this.validators.user.createUser(userData);
        if(result) return result;
        
        // Validate role
        if (role && !['superadmin', 'school_admin'].includes(role)) {
            return { error: 'Invalid role. Must be superadmin or school_admin' };
        }

        // Validate schoolId for school_admin
        if (role === 'school_admin' && !schoolId) {
            return { error: 'schoolId is required for school_admin role' };
        }

        // Check if user already exists
        if (this.mongomodels && this.mongomodels.user) {
            const existingUser = await this.mongomodels.user.findOne({
                $or: [
                    { username },
                    { email }
                ]
            });
            
            if (existingUser) {
                return { error: 'User with this username or email already exists' };
            }
        }
        
        // Creation Logic
        const userDoc = {
            id: nanoid(),
            username,
            email,
            password, // Will be hashed by mongoose pre-save hook
            role: role || 'school_admin',
            schoolId: role === 'superadmin' ? null : schoolId,
            status: 'active'
        };

        let createdUser;
        if (this.mongomodels && this.mongomodels.user) {
            createdUser = await this.mongomodels.user.create(userDoc);
        } else {
            // Fallback to cache if MongoDB not available
            createdUser = userDoc;
            await this.cache.hash.set({
                key: `user:${userDoc.id}`,
                data: userDoc
            });
        }

        // Generate tokens
        const userKey = createdUser.getUserKey ? createdUser.getUserKey() : `${createdUser.id}:${createdUser.email}`;
        const userId = createdUser._id || createdUser.id;
        const longToken = this.tokenManager.genLongToken({
            userId,
            userKey,
            role: createdUser.role,
            schoolId: createdUser.schoolId
        });
        
        // Cache user data
        await this.cache.hash.set({
            key: `user:${userId}`,
            data: {
                id: userId,
                username: createdUser.username,
                email: createdUser.email,
                role: createdUser.role,
                schoolId: createdUser.schoolId,
                status: createdUser.status
            }
        });
        
        // Response (don't send password)
        const responseUser = {
            id: userId,
            username: createdUser.username,
            email: createdUser.email,
            role: createdUser.role,
            schoolId: createdUser.schoolId,
            status: createdUser.status
        };
        
        return {
            user: responseUser, 
            longToken 
        };
    }

    async getProfile({ __token }) {
        if (!__token || !__token.userId) {
            return { error: 'Authentication required' };
        }

        const userId = __token.userId;

        // Try cache first
        let user = await this.cache.hash.get({ key: `user:${userId}` });

        if (!user || Object.keys(user).length === 0) {
            // Fetch from MongoDB
            if (this.mongomodels && this.mongomodels.user) {
                user = await this.mongomodels.user.findOne({ 
                    $or: [{ id: userId }, { _id: userId }] 
                });
                
                if (!user) {
                    return { error: 'User not found' };
                }

                // Cache user data
                await this.cache.hash.set({
                    key: `user:${userId}`,
                    data: {
                        id: user._id || user.id,
                        username: user.username,
                        email: user.email,
                        role: user.role,
                        schoolId: user.schoolId,
                        status: user.status
                    }
                });
            } else {
                return { error: 'User not found' };
            }
        }

        // Don't send sensitive data
        return {
            data: {
                id: user._id || user.id,
                username: user.username,
                email: user.email,
                role: user.role,
                schoolId: user.schoolId,
                status: user.status,
                createdAt: user.createdAt,
                lastLogin: user.lastLogin
            }
        };
    }

    async updateProfile({ username, email, __token }) {
        if (!__token || !__token.userId) {
            return { error: 'Authentication required' };
        }

        const userId = __token.userId;
        const updateData = {};

        // Validation
        if (username || email) {
            const validation = await this.validators.user.updateProfile({ username, email });
            if (validation) return validation;
        }

        if (username) updateData.username = username;
        if (email) updateData.email = email;
        updateData.updatedAt = Date.now();

        if (Object.keys(updateData).length === 0) {
            return { error: 'No fields to update' };
        }

        // Check for duplicates
        if (this.mongomodels && this.mongomodels.user) {
            const existingUser = await this.mongomodels.user.findOne({
                _id: { $ne: userId },
                $or: [
                    username ? { username } : {},
                    email ? { email } : {}
                ].filter(obj => Object.keys(obj).length > 0)
            });

            if (existingUser) {
                return { error: 'Username or email already in use' };
            }

            // Update in MongoDB
            const updatedUser = await this.mongomodels.user.findOneAndUpdate(
                { $or: [{ id: userId }, { _id: userId }] },
                { $set: updateData },
                { new: true }
            );

            if (!updatedUser) {
                return { error: 'User not found' };
            }

            // Update cache
            await this.cache.hash.set({
                key: `user:${userId}`,
                data: {
                    id: updatedUser._id || updatedUser.id,
                    username: updatedUser.username,
                    email: updatedUser.email,
                    role: updatedUser.role,
                    schoolId: updatedUser.schoolId,
                    status: updatedUser.status
                }
            });

            return {
                data: {
                    id: updatedUser._id || updatedUser.id,
                    username: updatedUser.username,
                    email: updatedUser.email,
                    role: updatedUser.role,
                    schoolId: updatedUser.schoolId,
                    status: updatedUser.status
                }
            };
        }

        return { error: 'Update not available' };
    }

}

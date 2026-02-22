const { nanoid } = require('nanoid');
const mongoose = require('mongoose');
const security = require('../../../libs/security');
const errorHandler = require('../../_common/errorHandler');

module.exports = class School {
    constructor({ config, cache, managers, validators, mongomodels }) {
        this.config = config;
        this.cache = cache;
        this.managers = managers;
        this.validators = validators;
        this.mongomodels = mongomodels;
        
        this.httpExposed = [
            'createSchool',
            'get=getSchool',
            'get=listSchools',
            'updateSchool',
            'deleteSchool'
        ];
    }

    async createSchool({ name, email, address, phone, establishedDate, __token, __role }) {
        try {
            // Authorization: Only superadmin can create schools
            if (!__role || __role.role !== 'superadmin') {
                return { error: 'Unauthorized: Only superadmin can create schools' };
            }

            // Sanitize inputs
            const schoolData = {
                name: security.sanitizeString(name),
                email: security.sanitizeEmail(email),
                address: address ? security.sanitizeString(address) : null,
                phone: phone ? security.sanitizePhone(phone) : null,
                establishedDate: establishedDate
            };

            // Validation
            const validation = errorHandler.handleValidationError(
                await this.validators.school.createSchool(schoolData)
            );
            if (validation) return validation;

            // Check if school with same email already exists
            if (this.mongomodels && this.mongomodels.school) {
                const existingSchool = await this.mongomodels.school.findOne({ email: schoolData.email });
                if (existingSchool) {
                    return { error: 'School with this email already exists', code: 409 };
                }
            }

            // Use sanitized date
            const parsedDate = schoolData.establishedDate;

            // Create school
            const schoolDoc = {
                id: nanoid(),
                name: schoolData.name,
                email: schoolData.email,
                address: schoolData.address,
                phone: schoolData.phone,
                establishedDate: parsedDate,
                status: 'active',
                createdBy: __token.userId
            };

            let createdSchool;
            if (this.mongomodels && this.mongomodels.school) {
                createdSchool = await this.mongomodels.school.create(schoolDoc);
            } else {
                // Fallback to cache if MongoDB not available
                createdSchool = schoolDoc;
                await this.cache.hash.set({
                    key: `school:${schoolDoc.id}`,
                    data: schoolDoc
                });
            }

            const schoolId = createdSchool._id || createdSchool.id;

            // Cache school data (1 hour TTL)
            await this.cache.hash.set({
                key: `school:${schoolId}`,
                data: {
                    id: schoolId,
                    name: createdSchool.name,
                    email: createdSchool.email,
                    address: createdSchool.address,
                    phone: createdSchool.phone,
                    establishedDate: createdSchool.establishedDate,
                    status: createdSchool.status,
                    createdAt: createdSchool.createdAt,
                    createdBy: createdSchool.createdBy
                }
            });

            return {
                data: {
                    id: schoolId,
                    name: createdSchool.name,
                    email: createdSchool.email,
                    address: createdSchool.address,
                    phone: createdSchool.phone,
                    establishedDate: createdSchool.establishedDate,
                    status: createdSchool.status,
                    createdAt: createdSchool.createdAt,
                    createdBy: createdSchool.createdBy
                }
            };
        } catch (error) {
            console.error('createSchool error:', error);
            const dbError = errorHandler.handleDatabaseError(error);
            return dbError;
        }
    }

    async getSchool({ schoolId, __token, __role }) {
        try {
            // Sanitize schoolId
            const sanitizedSchoolId = security.sanitizeId(schoolId);
            if (!sanitizedSchoolId) {
                return { error: 'Invalid schoolId format', code: 400 };
            }

            // Authorization: Superadmin can access any school, School Admin only their own
            if (__role.role === 'school_admin' && __role.schoolId !== sanitizedSchoolId) {
                return { error: 'Unauthorized: You can only access your assigned school', code: 403 };
            }

            // Try cache first
            let school = await this.cache.hash.get({ key: `school:${sanitizedSchoolId}` });

            if (!school || Object.keys(school).length === 0) {
                // Fetch from MongoDB
                if (this.mongomodels && this.mongomodels.school) {
                    // Build query - handle both custom id and MongoDB _id
                    const queryConditions = [{ id: sanitizedSchoolId }];
                    // If it's a valid MongoDB ObjectId format (24 hex chars), also query _id
                    if (mongoose.Types.ObjectId.isValid(sanitizedSchoolId) && sanitizedSchoolId.length === 24) {
                        queryConditions.push({ _id: sanitizedSchoolId });
                    }
                    school = await this.mongomodels.school.findOne({
                        $or: queryConditions
                    });

                    if (!school) {
                        return errorHandler.handleNotFoundError('School');
                    }

                    // Cache school data (1 hour TTL)
                    const schoolIdValue = school._id || school.id;
                    await this.cache.hash.set({
                        key: `school:${schoolIdValue}`,
                        data: {
                            id: schoolIdValue,
                            name: school.name,
                            email: school.email,
                            address: school.address,
                            phone: school.phone,
                            establishedDate: school.establishedDate,
                            status: school.status,
                            createdAt: school.createdAt,
                            updatedAt: school.updatedAt,
                            createdBy: school.createdBy
                        }
                    });
                } else {
                    return errorHandler.handleNotFoundError('School');
                }
            }

            return {
                data: {
                    id: school.id || school._id || sanitizedSchoolId,
                    name: school.name,
                    email: school.email,
                    address: school.address,
                    phone: school.phone,
                    establishedDate: school.establishedDate,
                    status: school.status,
                    createdAt: school.createdAt,
                    updatedAt: school.updatedAt,
                    createdBy: school.createdBy
                }
            };
        } catch (error) {
            console.error('getSchool error:', error);
            const dbError = errorHandler.handleDatabaseError(error);
            return dbError;
        }
    }

    async listSchools({ limit = 50, offset = 0, status, __token, __role }) {
        // Authorization: Only superadmin can list all schools
        if (!__role || __role.role !== 'superadmin') {
            return { error: 'Unauthorized: Only superadmin can list all schools' };
        }

        // Parse limit and offset
        limit = parseInt(limit) || 50;
        offset = parseInt(offset) || 0;
        if (limit > 100) limit = 100; // Max limit
        if (limit < 1) limit = 1;
        if (offset < 0) offset = 0;

        // Build query
        const query = {};
        if (status && ['active', 'inactive', 'suspended'].includes(status)) {
            query.status = status;
        }

        let schools = [];
        let totalCount = 0;

        if (this.mongomodels && this.mongomodels.school) {
            // Fetch from MongoDB
            totalCount = await this.mongomodels.school.countDocuments(query);
            schools = await this.mongomodels.school
                .find(query)
                .sort({ createdAt: -1 })
                .limit(limit)
                .skip(offset)
                .lean();

            // Cache individual schools
            for (const school of schools) {
                const schoolId = school._id || school.id;
                await this.cache.hash.set({
                    key: `school:${schoolId}`,
                    data: {
                        id: schoolId,
                        name: school.name,
                        email: school.email,
                        address: school.address,
                        phone: school.phone,
                        establishedDate: school.establishedDate,
                        status: school.status,
                        createdAt: school.createdAt,
                        updatedAt: school.updatedAt,
                        createdBy: school.createdBy
                    }
                });
            }
        } else {
            // Fallback: return empty list if MongoDB not available
            return {
                data: {
                    schools: [],
                    total: 0,
                    limit,
                    offset
                }
            };
        }

        return {
            data: {
                schools: schools.map(school => ({
                    id: school._id || school.id,
                    name: school.name,
                    email: school.email,
                    address: school.address,
                    phone: school.phone,
                    establishedDate: school.establishedDate,
                    status: school.status,
                    createdAt: school.createdAt,
                    updatedAt: school.updatedAt,
                    createdBy: school.createdBy
                })),
                total: totalCount,
                limit,
                offset
            }
        };
    }

    async updateSchool({ schoolId, name, email, address, phone, establishedDate, status, __token, __role }) {
        if (!schoolId) {
            return { error: 'schoolId is required' };
        }

        // Sanitize schoolId
        const sanitizedSchoolId = security.sanitizeId(schoolId);
        if (!sanitizedSchoolId) {
            return { error: 'Invalid schoolId format', code: 400 };
        }

        // Authorization: Superadmin can update any school, School Admin only their own
        if (__role.role === 'school_admin' && __role.schoolId !== sanitizedSchoolId) {
            return { error: 'Unauthorized: You can only update your assigned school' };
        }

        // School Admin cannot change status
        if (__role.role === 'school_admin' && status) {
            return { error: 'Unauthorized: School admins cannot change school status' };
        }

        const updateData = {};

        // Validation
        if (name || email || address || phone || establishedDate || status) {
            const validation = await this.validators.school.updateSchool({
                name, email, address, phone, establishedDate, status
            });
            if (validation) return validation;
        }

        // Build update object
        if (name) updateData.name = name;
        if (email) updateData.email = email;
        if (address !== undefined) updateData.address = address;
        if (phone !== undefined) updateData.phone = phone;
        if (status && ['active', 'inactive', 'suspended'].includes(status)) {
            updateData.status = status;
        }
        if (establishedDate) {
            const parsedDate = new Date(establishedDate);
            if (isNaN(parsedDate.getTime())) {
                return { error: 'Invalid establishedDate format' };
            }
            updateData.establishedDate = parsedDate;
        }

        if (Object.keys(updateData).length === 0) {
            return { error: 'No fields to update' };
        }

        updateData.updatedAt = Date.now();

        if (this.mongomodels && this.mongomodels.school) {
            // Check if school exists
            const queryConditions = [{ id: sanitizedSchoolId }];
            if (mongoose.Types.ObjectId.isValid(sanitizedSchoolId) && sanitizedSchoolId.length === 24) {
                queryConditions.push({ _id: sanitizedSchoolId });
            }
            const existingSchool = await this.mongomodels.school.findOne({
                $or: queryConditions
            });

            if (!existingSchool) {
                return { error: 'School not found' };
            }

            // Check email uniqueness if email is being updated
            if (email && email !== existingSchool.email) {
                const emailExists = await this.mongomodels.school.findOne({
                    email,
                    _id: { $ne: existingSchool._id }
                });
                if (emailExists) {
                    return { error: 'School with this email already exists' };
                }
            }

            // Update in MongoDB
            const updatedSchool = await this.mongomodels.school.findOneAndUpdate(
                { $or: queryConditions },
                { $set: updateData },
                { new: true }
            );

            if (!updatedSchool) {
                return { error: 'Failed to update school' };
            }

            // Update cache
            const schoolIdValue = updatedSchool._id || updatedSchool.id;
            await this.cache.hash.set({
                key: `school:${schoolIdValue}`,
                data: {
                    id: schoolIdValue,
                    name: updatedSchool.name,
                    email: updatedSchool.email,
                    address: updatedSchool.address,
                    phone: updatedSchool.phone,
                    establishedDate: updatedSchool.establishedDate,
                    status: updatedSchool.status,
                    createdAt: updatedSchool.createdAt,
                    updatedAt: updatedSchool.updatedAt,
                    createdBy: updatedSchool.createdBy
                }
            });

            return {
                data: {
                    id: schoolIdValue,
                    name: updatedSchool.name,
                    email: updatedSchool.email,
                    address: updatedSchool.address,
                    phone: updatedSchool.phone,
                    establishedDate: updatedSchool.establishedDate,
                    status: updatedSchool.status,
                    createdAt: updatedSchool.createdAt,
                    updatedAt: updatedSchool.updatedAt,
                    createdBy: updatedSchool.createdBy
                }
            };
        }

        return { error: 'Update not available' };
    }

    async deleteSchool({ schoolId, __token, __role }) {
        if (!schoolId) {
            return { error: 'schoolId is required' };
        }

        // Sanitize schoolId
        const sanitizedSchoolId = security.sanitizeId(schoolId);
        if (!sanitizedSchoolId) {
            return { error: 'Invalid schoolId format', code: 400 };
        }

        // Authorization: Only superadmin can delete schools
        if (!__role || __role.role !== 'superadmin') {
            return { error: 'Unauthorized: Only superadmin can delete schools' };
        }

        if (this.mongomodels && this.mongomodels.school) {
            // Check if school exists
            const queryConditions = [{ id: sanitizedSchoolId }];
            if (mongoose.Types.ObjectId.isValid(sanitizedSchoolId) && sanitizedSchoolId.length === 24) {
                queryConditions.push({ _id: sanitizedSchoolId });
            }
            const school = await this.mongomodels.school.findOne({
                $or: queryConditions
            });

            if (!school) {
                return { error: 'School not found' };
            }

            // TODO: Check if school has classrooms or students before deletion
            // For now, we'll allow deletion but this should be checked in Phase 3/4

            // Delete from MongoDB
            await this.mongomodels.school.findOneAndDelete({
                $or: queryConditions
            });

            // Remove from cache (delete entire hash key)
            try {
                const cacheKey = `school:${sanitizedSchoolId}`;
                // Use string.delete which uses Redis DEL (works on any key type)
                await this.cache.string.delete({ key: cacheKey });
            } catch (err) {
                // If cache key doesn't exist, that's okay
                console.log('Cache removal note:', err.message);
            }

            return {
                data: {
                    message: 'School deleted successfully',
                    id: sanitizedSchoolId
                }
            };
        }

        return { error: 'Delete not available' };
    }
}

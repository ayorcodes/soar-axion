const { nanoid } = require('nanoid');

module.exports = class Classroom {
    constructor({ config, cache, managers, validators, mongomodels }) {
        this.config = config;
        this.cache = cache;
        this.managers = managers;
        this.validators = validators;
        this.mongomodels = mongomodels;
        
        this.httpExposed = [
            'createClassroom',
            'get=getClassroom',
            'get=listClassrooms',
            'updateClassroom',
            'deleteClassroom',
            'get=getClassroomCapacity'
        ];
    }

    async createClassroom({ schoolId, name, grade, capacity, roomNumber, resources, __token, __role }) {
        // Authorization: School admin can only create classrooms in their school
        if (!__role || __role.role !== 'school_admin') {
            return { error: 'Unauthorized: Only school administrators can create classrooms' };
        }

        if (__role.schoolId !== schoolId) {
            return { error: 'Unauthorized: You can only create classrooms in your assigned school' };
        }

        const classroomData = { schoolId, name, grade, capacity, roomNumber, resources };

        // Validation
        const validation = await this.validators.classroom.createClassroom(classroomData);
        if (validation) return validation;

        // Validate capacity
        if (capacity && (capacity < 1 || capacity > 1000)) {
            return { error: 'Capacity must be between 1 and 1000' };
        }

        // Verify school exists
        if (this.mongomodels && this.mongomodels.school) {
            const school = await this.mongomodels.school.findOne({
                $or: [{ id: schoolId }, { _id: schoolId }]
            });
            if (!school) {
                return { error: 'School not found' };
            }
            if (school.status !== 'active') {
                return { error: 'Cannot create classroom for inactive school' };
            }
        }

        // Create classroom
        const classroomDoc = {
            id: nanoid(),
            schoolId,
            name,
            grade: grade || null,
            capacity: capacity || 30,
            currentEnrollment: 0,
            roomNumber: roomNumber || null,
            resources: resources || {
                desks: 0,
                chairs: 0,
                projectors: 0,
                computers: 0
            },
            status: 'active',
            createdBy: __token.userId
        };

        let createdClassroom;
        if (this.mongomodels && this.mongomodels.classroom) {
            createdClassroom = await this.mongomodels.classroom.create(classroomDoc);
        } else {
            // Fallback to cache if MongoDB not available
            createdClassroom = classroomDoc;
            await this.cache.hash.set({
                key: `classroom:${classroomDoc.id}`,
                data: classroomDoc
            });
        }

        const classroomId = createdClassroom._id || createdClassroom.id;

        // Cache classroom data
        await this.cache.hash.set({
            key: `classroom:${classroomId}`,
            data: {
                id: classroomId,
                schoolId: createdClassroom.schoolId,
                name: createdClassroom.name,
                grade: createdClassroom.grade,
                capacity: createdClassroom.capacity,
                currentEnrollment: createdClassroom.currentEnrollment,
                roomNumber: createdClassroom.roomNumber,
                resources: createdClassroom.resources,
                status: createdClassroom.status,
                createdAt: createdClassroom.createdAt,
                createdBy: createdClassroom.createdBy
            }
        });

        // Add to school's classroom list cache
        await this._addToSchoolClassroomList(schoolId, classroomId);

        return {
            data: {
                id: classroomId,
                schoolId: createdClassroom.schoolId,
                name: createdClassroom.name,
                grade: createdClassroom.grade,
                capacity: createdClassroom.capacity,
                currentEnrollment: createdClassroom.currentEnrollment,
                roomNumber: createdClassroom.roomNumber,
                resources: createdClassroom.resources,
                status: createdClassroom.status,
                createdAt: createdClassroom.createdAt,
                createdBy: createdClassroom.createdBy
            }
        };
    }

    async getClassroom({ classroomId, __token, __role }) {
        if (!classroomId) {
            return { error: 'classroomId is required' };
        }

        // Try cache first
        let classroom = await this.cache.hash.get({ key: `classroom:${classroomId}` });

        if (!classroom || Object.keys(classroom).length === 0) {
            // Fetch from MongoDB
            if (this.mongomodels && this.mongomodels.classroom) {
                classroom = await this.mongomodels.classroom.findOne({
                    $or: [{ id: classroomId }, { _id: classroomId }]
                });

                if (!classroom) {
                    return { error: 'Classroom not found' };
                }

                // Cache classroom data
                const classroomIdValue = classroom._id || classroom.id;
                await this.cache.hash.set({
                    key: `classroom:${classroomIdValue}`,
                    data: {
                        id: classroomIdValue,
                        schoolId: classroom.schoolId,
                        name: classroom.name,
                        grade: classroom.grade,
                        capacity: classroom.capacity,
                        currentEnrollment: classroom.currentEnrollment,
                        roomNumber: classroom.roomNumber,
                        resources: classroom.resources,
                        status: classroom.status,
                        createdAt: classroom.createdAt,
                        updatedAt: classroom.updatedAt,
                        createdBy: classroom.createdBy
                    }
                });
            } else {
                return { error: 'Classroom not found' };
            }
        }

        // Authorization: School admin can only access classrooms in their school
        if (__role.role === 'school_admin' && __role.schoolId !== classroom.schoolId) {
            return { error: 'Unauthorized: You can only access classrooms in your assigned school' };
        }

        return {
            data: {
                id: classroom.id || classroom._id,
                schoolId: classroom.schoolId,
                name: classroom.name,
                grade: classroom.grade,
                capacity: classroom.capacity,
                currentEnrollment: classroom.currentEnrollment,
                roomNumber: classroom.roomNumber,
                resources: classroom.resources,
                status: classroom.status,
                createdAt: classroom.createdAt,
                updatedAt: classroom.updatedAt,
                createdBy: classroom.createdBy
            }
        };
    }

    async listClassrooms({ schoolId, limit = 50, offset = 0, status, grade, __token, __role }) {
        // Authorization: School admin can only list classrooms in their school
        if (!__role || __role.role !== 'school_admin') {
            return { error: 'Unauthorized: Only school administrators can list classrooms' };
        }

        // School admin can only access their school
        if (schoolId && schoolId !== __role.schoolId) {
            return { error: 'Unauthorized: You can only access classrooms in your assigned school' };
        }

        // Use school admin's schoolId if not provided
        const targetSchoolId = schoolId || __role.schoolId;

        // Parse limit and offset
        limit = parseInt(limit) || 50;
        offset = parseInt(offset) || 0;
        if (limit > 100) limit = 100; // Max limit
        if (limit < 1) limit = 1;
        if (offset < 0) offset = 0;

        // Build query
        const query = { schoolId: targetSchoolId };
        if (status && ['active', 'inactive', 'maintenance'].includes(status)) {
            query.status = status;
        }
        if (grade) {
            query.grade = grade;
        }

        let classrooms = [];
        let totalCount = 0;

        if (this.mongomodels && this.mongomodels.classroom) {
            // Fetch from MongoDB
            totalCount = await this.mongomodels.classroom.countDocuments(query);
            classrooms = await this.mongomodels.classroom
                .find(query)
                .sort({ createdAt: -1 })
                .limit(limit)
                .skip(offset)
                .lean();

            // Cache individual classrooms
            for (const classroom of classrooms) {
                const classroomId = classroom._id || classroom.id;
                await this.cache.hash.set({
                    key: `classroom:${classroomId}`,
                    data: {
                        id: classroomId,
                        schoolId: classroom.schoolId,
                        name: classroom.name,
                        grade: classroom.grade,
                        capacity: classroom.capacity,
                        currentEnrollment: classroom.currentEnrollment,
                        roomNumber: classroom.roomNumber,
                        resources: classroom.resources,
                        status: classroom.status,
                        createdAt: classroom.createdAt,
                        updatedAt: classroom.updatedAt,
                        createdBy: classroom.createdBy
                    }
                });
            }
        } else {
            // Fallback: return empty list if MongoDB not available
            return {
                data: {
                    classrooms: [],
                    total: 0,
                    limit,
                    offset
                }
            };
        }

        return {
            data: {
                classrooms: classrooms.map(classroom => ({
                    id: classroom._id || classroom.id,
                    schoolId: classroom.schoolId,
                    name: classroom.name,
                    grade: classroom.grade,
                    capacity: classroom.capacity,
                    currentEnrollment: classroom.currentEnrollment,
                    roomNumber: classroom.roomNumber,
                    resources: classroom.resources,
                    status: classroom.status,
                    createdAt: classroom.createdAt,
                    updatedAt: classroom.updatedAt,
                    createdBy: classroom.createdBy
                })),
                total: totalCount,
                limit,
                offset
            }
        };
    }

    async updateClassroom({ classroomId, name, grade, capacity, roomNumber, resources, status, __token, __role }) {
        if (!classroomId) {
            return { error: 'classroomId is required' };
        }

        // Authorization: School admin can only update classrooms in their school
        if (!__role || __role.role !== 'school_admin') {
            return { error: 'Unauthorized: Only school administrators can update classrooms' };
        }

        // Get classroom first to check schoolId
        let classroom;
        if (this.mongomodels && this.mongomodels.classroom) {
            classroom = await this.mongomodels.classroom.findOne({
                $or: [{ id: classroomId }, { _id: classroomId }]
            });

            if (!classroom) {
                return { error: 'Classroom not found' };
            }

            // Check authorization
            if (classroom.schoolId !== __role.schoolId) {
                return { error: 'Unauthorized: You can only update classrooms in your assigned school' };
            }
        } else {
            return { error: 'Update not available' };
        }

        const updateData = {};

        // Validation
        if (name || grade || capacity || roomNumber || resources || status) {
            const validation = await this.validators.classroom.updateClassroom({
                name, grade, capacity, roomNumber, resources, status
            });
            if (validation) return validation;
        }

        // Build update object
        if (name) updateData.name = name;
        if (grade !== undefined) updateData.grade = grade;
        if (capacity !== undefined) {
            if (capacity < 1 || capacity > 1000) {
                return { error: 'Capacity must be between 1 and 1000' };
            }
            // If reducing capacity, ensure currentEnrollment doesn't exceed new capacity
            if (capacity < classroom.currentEnrollment) {
                return { error: `Cannot reduce capacity below current enrollment (${classroom.currentEnrollment})` };
            }
            updateData.capacity = capacity;
        }
        if (roomNumber !== undefined) updateData.roomNumber = roomNumber;
        if (resources) updateData.resources = resources;
        if (status && ['active', 'inactive', 'maintenance'].includes(status)) {
            updateData.status = status;
        }

        if (Object.keys(updateData).length === 0) {
            return { error: 'No fields to update' };
        }

        updateData.updatedAt = Date.now();

        // Update in MongoDB
        const updatedClassroom = await this.mongomodels.classroom.findOneAndUpdate(
            { $or: [{ id: classroomId }, { _id: classroomId }] },
            { $set: updateData },
            { new: true }
        );

        if (!updatedClassroom) {
            return { error: 'Failed to update classroom' };
        }

        // Update cache
        const classroomIdValue = updatedClassroom._id || updatedClassroom.id;
        await this.cache.hash.set({
            key: `classroom:${classroomIdValue}`,
            data: {
                id: classroomIdValue,
                schoolId: updatedClassroom.schoolId,
                name: updatedClassroom.name,
                grade: updatedClassroom.grade,
                capacity: updatedClassroom.capacity,
                currentEnrollment: updatedClassroom.currentEnrollment,
                roomNumber: updatedClassroom.roomNumber,
                resources: updatedClassroom.resources,
                status: updatedClassroom.status,
                createdAt: updatedClassroom.createdAt,
                updatedAt: updatedClassroom.updatedAt,
                createdBy: updatedClassroom.createdBy
            }
        });

        return {
            data: {
                id: classroomIdValue,
                schoolId: updatedClassroom.schoolId,
                name: updatedClassroom.name,
                grade: updatedClassroom.grade,
                capacity: updatedClassroom.capacity,
                currentEnrollment: updatedClassroom.currentEnrollment,
                roomNumber: updatedClassroom.roomNumber,
                resources: updatedClassroom.resources,
                status: updatedClassroom.status,
                createdAt: updatedClassroom.createdAt,
                updatedAt: updatedClassroom.updatedAt,
                createdBy: updatedClassroom.createdBy
            }
        };
    }

    async deleteClassroom({ classroomId, __token, __role }) {
        if (!classroomId) {
            return { error: 'classroomId is required' };
        }

        // Authorization: School admin can only delete classrooms in their school
        if (!__role || __role.role !== 'school_admin') {
            return { error: 'Unauthorized: Only school administrators can delete classrooms' };
        }

        if (this.mongomodels && this.mongomodels.classroom) {
            // Check if classroom exists and belongs to school admin's school
            const classroom = await this.mongomodels.classroom.findOne({
                $or: [{ id: classroomId }, { _id: classroomId }]
            });

            if (!classroom) {
                return { error: 'Classroom not found' };
            }

            // Check authorization
            if (classroom.schoolId !== __role.schoolId) {
                return { error: 'Unauthorized: You can only delete classrooms in your assigned school' };
            }

            // Check if classroom has students enrolled
            if (this.mongomodels && this.mongomodels.student) {
                const studentCount = await this.mongomodels.student.countDocuments({
                    classroomId: classroomId,
                    status: 'active'
                });
                if (studentCount > 0) {
                    return { error: `Cannot delete classroom with ${studentCount} active students. Please transfer or remove students first.` };
                }
            }

            // Delete from MongoDB
            await this.mongomodels.classroom.findOneAndDelete({
                $or: [{ id: classroomId }, { _id: classroomId }]
            });

            // Remove from cache
            try {
                const cacheKey = `classroom:${classroomId}`;
                await this.cache.string.delete({ key: cacheKey });
            } catch (err) {
                console.log('Cache removal note:', err.message);
            }

            // Remove from school's classroom list cache
            await this._removeFromSchoolClassroomList(classroom.schoolId, classroomId);

            return {
                data: {
                    message: 'Classroom deleted successfully',
                    id: classroomId
                }
            };
        }

        return { error: 'Delete not available' };
    }

    async getClassroomCapacity({ classroomId, __token, __role }) {
        if (!classroomId) {
            return { error: 'classroomId is required' };
        }

        // Get classroom
        const classroomResult = await this.getClassroom({ classroomId, __token, __role });
        if (classroomResult.error) {
            return classroomResult;
        }

        const classroom = classroomResult.data;
        const availableSpots = classroom.capacity - classroom.currentEnrollment;
        const isFull = classroom.currentEnrollment >= classroom.capacity;
        const utilizationPercent = Math.round((classroom.currentEnrollment / classroom.capacity) * 100);

        return {
            data: {
                classroomId: classroom.id,
                name: classroom.name,
                capacity: classroom.capacity,
                currentEnrollment: classroom.currentEnrollment,
                availableSpots,
                isFull,
                utilizationPercent,
                status: classroom.status
            }
        };
    }

    // Helper method to add classroom to school's classroom list cache
    async _addToSchoolClassroomList(schoolId, classroomId) {
        try {
            const listKey = `school:${schoolId}:classrooms`;
            await this.cache.sorted.add({
                key: listKey,
                scores: [{ score: Date.now(), value: classroomId }]
            });
            // Set expiration for list (5 minutes)
            await this.cache.string.expire({ key: listKey, expire: 300 });
        } catch (err) {
            console.log('Error adding to school classroom list:', err.message);
        }
    }

    // Helper method to remove classroom from school's classroom list cache
    async _removeFromSchoolClassroomList(schoolId, classroomId) {
        try {
            const listKey = `school:${schoolId}:classrooms`;
            await this.cache.sorted.remove({ key: listKey, field: classroomId });
        } catch (err) {
            console.log('Error removing from school classroom list:', err.message);
        }
    }

    // Method to increment enrollment (will be used by Student manager)
    async incrementEnrollment({ classroomId, amount = 1 }) {
        if (this.mongomodels && this.mongomodels.classroom) {
            const classroom = await this.mongomodels.classroom.findOne({
                $or: [{ id: classroomId }, { _id: classroomId }]
            });

            if (!classroom) {
                return { error: 'Classroom not found' };
            }

            const newEnrollment = classroom.currentEnrollment + amount;
            if (newEnrollment > classroom.capacity) {
                return { error: 'Cannot exceed classroom capacity' };
            }

            await this.mongomodels.classroom.findOneAndUpdate(
                { $or: [{ id: classroomId }, { _id: classroomId }] },
                { $set: { currentEnrollment: newEnrollment, updatedAt: Date.now() } }
            );

            // Update cache
            const cached = await this.cache.hash.get({ key: `classroom:${classroomId}` });
            if (cached && Object.keys(cached).length > 0) {
                cached.currentEnrollment = newEnrollment;
                await this.cache.hash.set({ key: `classroom:${classroomId}`, data: cached });
            }

            return { success: true, currentEnrollment: newEnrollment };
        }

        return { error: 'Enrollment update not available' };
    }

    // Method to decrement enrollment (will be used by Student manager)
    async decrementEnrollment({ classroomId, amount = 1 }) {
        if (this.mongomodels && this.mongomodels.classroom) {
            const classroom = await this.mongomodels.classroom.findOne({
                $or: [{ id: classroomId }, { _id: classroomId }]
            });

            if (!classroom) {
                return { error: 'Classroom not found' };
            }

            const newEnrollment = Math.max(0, classroom.currentEnrollment - amount);

            await this.mongomodels.classroom.findOneAndUpdate(
                { $or: [{ id: classroomId }, { _id: classroomId }] },
                { $set: { currentEnrollment: newEnrollment, updatedAt: Date.now() } }
            );

            // Update cache
            const cached = await this.cache.hash.get({ key: `classroom:${classroomId}` });
            if (cached && Object.keys(cached).length > 0) {
                cached.currentEnrollment = newEnrollment;
                await this.cache.hash.set({ key: `classroom:${classroomId}`, data: cached });
            }

            return { success: true, currentEnrollment: newEnrollment };
        }

        return { error: 'Enrollment update not available' };
    }
}

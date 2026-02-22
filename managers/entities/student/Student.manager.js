const { nanoid } = require('nanoid');

module.exports = class Student {
    constructor({ config, cache, managers, validators, mongomodels }) {
        this.config = config;
        this.cache = cache;
        this.managers = managers;
        this.validators = validators;
        this.mongomodels = mongomodels;
        
        this.httpExposed = [
            'createStudent',
            'get=getStudent',
            'get=listStudents',
            'updateStudent',
            'deleteStudent',
            'enrollStudent',
            'transferStudent',
            'get=getStudentHistory'
        ];
    }

    async createStudent({ schoolId, studentNumber, firstName, lastName, dateOfBirth, gender, address, phone, email, guardianName, guardianPhone, guardianEmail, __token, __role }) {
        // Authorization: School admin can only create students in their school
        if (!__role || __role.role !== 'school_admin') {
            return { error: 'Unauthorized: Only school administrators can create students' };
        }

        if (__role.schoolId !== schoolId) {
            return { error: 'Unauthorized: You can only create students in your assigned school' };
        }

        const studentData = { schoolId, studentNumber, firstName, lastName, dateOfBirth, gender, address, phone, email, guardianName, guardianPhone, guardianEmail };

        // Validation
        const validation = await this.validators.student.createStudent(studentData);
        if (validation) return validation;

        // Verify school exists
        if (this.mongomodels && this.mongomodels.school) {
            const school = await this.mongomodels.school.findOne({
                $or: [{ id: schoolId }, { _id: schoolId }]
            });
            if (!school) {
                return { error: 'School not found' };
            }
            if (school.status !== 'active') {
                return { error: 'Cannot create student for inactive school' };
            }
        }

        // Check if student number already exists
        if (this.mongomodels && this.mongomodels.student) {
            const existingStudent = await this.mongomodels.student.findOne({ studentNumber });
            if (existingStudent) {
                return { error: 'Student with this student number already exists' };
            }
        }

        // Parse dateOfBirth
        let parsedDateOfBirth = null;
        if (dateOfBirth) {
            parsedDateOfBirth = new Date(dateOfBirth);
            if (isNaN(parsedDateOfBirth.getTime())) {
                return { error: 'Invalid dateOfBirth format' };
            }
        }

        // Create student
        const studentDoc = {
            id: nanoid(),
            schoolId,
            classroomId: null, // Not enrolled initially
            studentNumber,
            firstName,
            lastName,
            dateOfBirth: parsedDateOfBirth,
            gender: gender || null,
            address: address || null,
            phone: phone || null,
            email: email || null,
            guardianName: guardianName || null,
            guardianPhone: guardianPhone || null,
            guardianEmail: guardianEmail || null,
            enrollmentDate: Date.now(),
            status: 'active',
            transferHistory: [],
            createdBy: __token.userId
        };

        let createdStudent;
        if (this.mongomodels && this.mongomodels.student) {
            createdStudent = await this.mongomodels.student.create(studentDoc);
        } else {
            // Fallback to cache if MongoDB not available
            createdStudent = studentDoc;
            await this.cache.hash.set({
                key: `student:${studentDoc.id}`,
                data: studentDoc
            });
        }

        const studentId = createdStudent._id || createdStudent.id;

        // Cache student data
        await this.cache.hash.set({
            key: `student:${studentId}`,
            data: {
                id: studentId,
                schoolId: createdStudent.schoolId,
                classroomId: createdStudent.classroomId,
                studentNumber: createdStudent.studentNumber,
                firstName: createdStudent.firstName,
                lastName: createdStudent.lastName,
                dateOfBirth: createdStudent.dateOfBirth,
                gender: createdStudent.gender,
                status: createdStudent.status,
                enrollmentDate: createdStudent.enrollmentDate
            }
        });

        // Add to school's student list cache
        await this._addToSchoolStudentList(schoolId, studentId);

        return {
            data: {
                id: studentId,
                schoolId: createdStudent.schoolId,
                classroomId: createdStudent.classroomId,
                studentNumber: createdStudent.studentNumber,
                firstName: createdStudent.firstName,
                lastName: createdStudent.lastName,
                dateOfBirth: createdStudent.dateOfBirth,
                gender: createdStudent.gender,
                address: createdStudent.address,
                phone: createdStudent.phone,
                email: createdStudent.email,
                guardianName: createdStudent.guardianName,
                guardianPhone: createdStudent.guardianPhone,
                guardianEmail: createdStudent.guardianEmail,
                enrollmentDate: createdStudent.enrollmentDate,
                status: createdStudent.status,
                createdAt: createdStudent.createdAt,
                createdBy: createdStudent.createdBy
            }
        };
    }

    async getStudent({ studentId, __token, __role }) {
        if (!studentId) {
            return { error: 'studentId is required' };
        }

        // Try cache first
        let student = await this.cache.hash.get({ key: `student:${studentId}` });

        if (!student || Object.keys(student).length === 0) {
            // Fetch from MongoDB
            if (this.mongomodels && this.mongomodels.student) {
                student = await this.mongomodels.student.findOne({
                    $or: [{ id: studentId }, { _id: studentId }]
                });

                if (!student) {
                    return { error: 'Student not found' };
                }

                // Cache student data
                const studentIdValue = student._id || student.id;
                await this.cache.hash.set({
                    key: `student:${studentIdValue}`,
                    data: {
                        id: studentIdValue,
                        schoolId: student.schoolId,
                        classroomId: student.classroomId,
                        studentNumber: student.studentNumber,
                        firstName: student.firstName,
                        lastName: student.lastName,
                        dateOfBirth: student.dateOfBirth,
                        gender: student.gender,
                        status: student.status,
                        enrollmentDate: student.enrollmentDate
                    }
                });
            } else {
                return { error: 'Student not found' };
            }
        }

        // Authorization: School admin can only access students in their school
        if (__role.role === 'school_admin' && __role.schoolId !== student.schoolId) {
            return { error: 'Unauthorized: You can only access students in your assigned school' };
        }

        // Get full student data from MongoDB if needed
        if (!student.firstName || !student.lastName) {
            if (this.mongomodels && this.mongomodels.student) {
                student = await this.mongomodels.student.findOne({
                    $or: [{ id: studentId }, { _id: studentId }]
                });
            }
        }

        return {
            data: {
                id: student.id || student._id,
                schoolId: student.schoolId,
                classroomId: student.classroomId,
                studentNumber: student.studentNumber,
                firstName: student.firstName,
                lastName: student.lastName,
                dateOfBirth: student.dateOfBirth,
                gender: student.gender,
                address: student.address,
                phone: student.phone,
                email: student.email,
                guardianName: student.guardianName,
                guardianPhone: student.guardianPhone,
                guardianEmail: student.guardianEmail,
                enrollmentDate: student.enrollmentDate,
                status: student.status,
                transferHistory: student.transferHistory || [],
                createdAt: student.createdAt,
                updatedAt: student.updatedAt,
                createdBy: student.createdBy
            }
        };
    }

    async listStudents({ schoolId, classroomId, limit = 50, offset = 0, status, __token, __role }) {
        // Authorization: School admin can only list students in their school
        if (!__role || __role.role !== 'school_admin') {
            return { error: 'Unauthorized: Only school administrators can list students' };
        }

        // School admin can only access their school
        if (schoolId && schoolId !== __role.schoolId) {
            return { error: 'Unauthorized: You can only access students in your assigned school' };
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
        if (classroomId) {
            query.classroomId = classroomId;
        }
        if (status && ['active', 'inactive', 'transferred', 'graduated'].includes(status)) {
            query.status = status;
        }

        let students = [];
        let totalCount = 0;

        if (this.mongomodels && this.mongomodels.student) {
            // Fetch from MongoDB
            totalCount = await this.mongomodels.student.countDocuments(query);
            students = await this.mongomodels.student
                .find(query)
                .sort({ createdAt: -1 })
                .limit(limit)
                .skip(offset)
                .lean();

            // Cache individual students
            for (const student of students) {
                const studentId = student._id || student.id;
                await this.cache.hash.set({
                    key: `student:${studentId}`,
                    data: {
                        id: studentId,
                        schoolId: student.schoolId,
                        classroomId: student.classroomId,
                        studentNumber: student.studentNumber,
                        firstName: student.firstName,
                        lastName: student.lastName,
                        dateOfBirth: student.dateOfBirth,
                        gender: student.gender,
                        status: student.status,
                        enrollmentDate: student.enrollmentDate
                    }
                });
            }
        } else {
            // Fallback: return empty list if MongoDB not available
            return {
                data: {
                    students: [],
                    total: 0,
                    limit,
                    offset
                }
            };
        }

        return {
            data: {
                students: students.map(student => ({
                    id: student._id || student.id,
                    schoolId: student.schoolId,
                    classroomId: student.classroomId,
                    studentNumber: student.studentNumber,
                    firstName: student.firstName,
                    lastName: student.lastName,
                    dateOfBirth: student.dateOfBirth,
                    gender: student.gender,
                    address: student.address,
                    phone: student.phone,
                    email: student.email,
                    guardianName: student.guardianName,
                    guardianPhone: student.guardianPhone,
                    guardianEmail: student.guardianEmail,
                    enrollmentDate: student.enrollmentDate,
                    status: student.status,
                    createdAt: student.createdAt,
                    updatedAt: student.updatedAt
                })),
                total: totalCount,
                limit,
                offset
            }
        };
    }

    async updateStudent({ studentId, firstName, lastName, dateOfBirth, gender, address, phone, email, guardianName, guardianPhone, guardianEmail, status, __token, __role }) {
        if (!studentId) {
            return { error: 'studentId is required' };
        }

        // Authorization: School admin can only update students in their school
        if (!__role || __role.role !== 'school_admin') {
            return { error: 'Unauthorized: Only school administrators can update students' };
        }

        // Get student first to check schoolId
        let student;
        if (this.mongomodels && this.mongomodels.student) {
            student = await this.mongomodels.student.findOne({
                $or: [{ id: studentId }, { _id: studentId }]
            });

            if (!student) {
                return { error: 'Student not found' };
            }

            // Check authorization
            if (student.schoolId !== __role.schoolId) {
                return { error: 'Unauthorized: You can only update students in your assigned school' };
            }
        } else {
            return { error: 'Update not available' };
        }

        const updateData = {};

        // Validation
        if (firstName || lastName || dateOfBirth || gender || address || phone || email || guardianName || guardianPhone || guardianEmail || status) {
            const validation = await this.validators.student.updateStudent({
                firstName, lastName, dateOfBirth, gender, address, phone, email,
                guardianName, guardianPhone, guardianEmail, status
            });
            if (validation) return validation;
        }

        // Build update object
        if (firstName) updateData.firstName = firstName;
        if (lastName) updateData.lastName = lastName;
        if (dateOfBirth) {
            const parsedDate = new Date(dateOfBirth);
            if (isNaN(parsedDate.getTime())) {
                return { error: 'Invalid dateOfBirth format' };
            }
            updateData.dateOfBirth = parsedDate;
        }
        if (gender !== undefined) updateData.gender = gender;
        if (address !== undefined) updateData.address = address;
        if (phone !== undefined) updateData.phone = phone;
        if (email !== undefined) updateData.email = email;
        if (guardianName !== undefined) updateData.guardianName = guardianName;
        if (guardianPhone !== undefined) updateData.guardianPhone = guardianPhone;
        if (guardianEmail !== undefined) updateData.guardianEmail = guardianEmail;
        if (status && ['active', 'inactive', 'transferred', 'graduated'].includes(status)) {
            updateData.status = status;
        }

        if (Object.keys(updateData).length === 0) {
            return { error: 'No fields to update' };
        }

        updateData.updatedAt = Date.now();

        // Update in MongoDB
        const updatedStudent = await this.mongomodels.student.findOneAndUpdate(
            { $or: [{ id: studentId }, { _id: studentId }] },
            { $set: updateData },
            { new: true }
        );

        if (!updatedStudent) {
            return { error: 'Failed to update student' };
        }

        // Update cache
        const studentIdValue = updatedStudent._id || updatedStudent.id;
        await this.cache.hash.set({
            key: `student:${studentIdValue}`,
            data: {
                id: studentIdValue,
                schoolId: updatedStudent.schoolId,
                classroomId: updatedStudent.classroomId,
                studentNumber: updatedStudent.studentNumber,
                firstName: updatedStudent.firstName,
                lastName: updatedStudent.lastName,
                dateOfBirth: updatedStudent.dateOfBirth,
                gender: updatedStudent.gender,
                status: updatedStudent.status,
                enrollmentDate: updatedStudent.enrollmentDate
            }
        });

        return {
            data: {
                id: studentIdValue,
                schoolId: updatedStudent.schoolId,
                classroomId: updatedStudent.classroomId,
                studentNumber: updatedStudent.studentNumber,
                firstName: updatedStudent.firstName,
                lastName: updatedStudent.lastName,
                dateOfBirth: updatedStudent.dateOfBirth,
                gender: updatedStudent.gender,
                address: updatedStudent.address,
                phone: updatedStudent.phone,
                email: updatedStudent.email,
                guardianName: updatedStudent.guardianName,
                guardianPhone: updatedStudent.guardianPhone,
                guardianEmail: updatedStudent.guardianEmail,
                enrollmentDate: updatedStudent.enrollmentDate,
                status: updatedStudent.status,
                transferHistory: updatedStudent.transferHistory,
                createdAt: updatedStudent.createdAt,
                updatedAt: updatedStudent.updatedAt,
                createdBy: updatedStudent.createdBy
            }
        };
    }

    async deleteStudent({ studentId, __token, __role }) {
        if (!studentId) {
            return { error: 'studentId is required' };
        }

        // Authorization: School admin can only delete students in their school
        if (!__role || __role.role !== 'school_admin') {
            return { error: 'Unauthorized: Only school administrators can delete students' };
        }

        if (this.mongomodels && this.mongomodels.student) {
            // Check if student exists and belongs to school admin's school
            const student = await this.mongomodels.student.findOne({
                $or: [{ id: studentId }, { _id: studentId }]
            });

            if (!student) {
                return { error: 'Student not found' };
            }

            // Check authorization
            if (student.schoolId !== __role.schoolId) {
                return { error: 'Unauthorized: You can only delete students in your assigned school' };
            }

            // If student is enrolled, remove from classroom enrollment
            if (student.classroomId && student.status === 'active') {
                const enrollmentResult = await this.managers.classroom.decrementEnrollment({
                    classroomId: student.classroomId,
                    amount: 1
                });
                if (enrollmentResult.error) {
                    console.log('Warning: Failed to decrement classroom enrollment:', enrollmentResult.error);
                }
            }

            // Delete from MongoDB
            await this.mongomodels.student.findOneAndDelete({
                $or: [{ id: studentId }, { _id: studentId }]
            });

            // Remove from cache
            try {
                const cacheKey = `student:${studentId}`;
                await this.cache.string.delete({ key: cacheKey });
            } catch (err) {
                console.log('Cache removal note:', err.message);
            }

            // Remove from school's student list cache
            await this._removeFromSchoolStudentList(student.schoolId, studentId);

            return {
                data: {
                    message: 'Student deleted successfully',
                    id: studentId
                }
            };
        }

        return { error: 'Delete not available' };
    }

    async enrollStudent({ studentId, classroomId, __token, __role }) {
        if (!studentId || !classroomId) {
            return { error: 'studentId and classroomId are required' };
        }

        // Authorization: School admin can only enroll students in their school
        if (!__role || __role.role !== 'school_admin') {
            return { error: 'Unauthorized: Only school administrators can enroll students' };
        }

        // Validation
        const validation = await this.validators.student.enrollStudent({ studentId, classroomId });
        if (validation) return validation;

        // Get student
        let student;
        if (this.mongomodels && this.mongomodels.student) {
            student = await this.mongomodels.student.findOne({
                $or: [{ id: studentId }, { _id: studentId }]
            });

            if (!student) {
                return { error: 'Student not found' };
            }

            // Check authorization
            if (student.schoolId !== __role.schoolId) {
                return { error: 'Unauthorized: You can only enroll students in your assigned school' };
            }

            // Check if student is already enrolled
            if (student.classroomId === classroomId) {
                return { error: 'Student is already enrolled in this classroom' };
            }

            // If student is enrolled in another classroom, remove from that classroom first
            if (student.classroomId && student.status === 'active') {
                const oldClassroomResult = await this.managers.classroom.decrementEnrollment({
                    classroomId: student.classroomId,
                    amount: 1
                });
                if (oldClassroomResult.error) {
                    console.log('Warning: Failed to decrement old classroom enrollment:', oldClassroomResult.error);
                }
            }
        } else {
            return { error: 'Enrollment not available' };
        }

        // Get classroom and verify it belongs to the same school
        const classroomResult = await this.managers.classroom.getClassroom({ classroomId, __token, __role });
        if (classroomResult.error) {
            return { error: `Classroom error: ${classroomResult.error}` };
        }

        const classroom = classroomResult.data;

        // Verify classroom belongs to same school
        if (classroom.schoolId !== student.schoolId) {
            return { error: 'Cannot enroll student in classroom from different school' };
        }

        // Check if classroom has available space
        if (classroom.currentEnrollment >= classroom.capacity) {
            return { error: 'Classroom is at full capacity' };
        }

        // Check classroom status
        if (classroom.status !== 'active') {
            return { error: 'Cannot enroll student in inactive classroom' };
        }

        // Increment classroom enrollment
        const enrollmentResult = await this.managers.classroom.incrementEnrollment({
            classroomId,
            amount: 1
        });

        if (enrollmentResult.error) {
            return { error: `Failed to update classroom enrollment: ${enrollmentResult.error}` };
        }

        // Update student
        const updatedStudent = await this.mongomodels.student.findOneAndUpdate(
            { $or: [{ id: studentId }, { _id: studentId }] },
            {
                $set: {
                    classroomId,
                    status: 'active',
                    updatedAt: Date.now()
                }
            },
            { new: true }
        );

        if (!updatedStudent) {
            // Rollback classroom enrollment if student update fails
            await this.managers.classroom.decrementEnrollment({ classroomId, amount: 1 });
            return { error: 'Failed to enroll student' };
        }

        // Update cache
        const studentIdValue = updatedStudent._id || updatedStudent.id;
        await this.cache.hash.set({
            key: `student:${studentIdValue}`,
            data: {
                id: studentIdValue,
                schoolId: updatedStudent.schoolId,
                classroomId: updatedStudent.classroomId,
                studentNumber: updatedStudent.studentNumber,
                firstName: updatedStudent.firstName,
                lastName: updatedStudent.lastName,
                dateOfBirth: updatedStudent.dateOfBirth,
                gender: updatedStudent.gender,
                status: updatedStudent.status,
                enrollmentDate: updatedStudent.enrollmentDate
            }
        });

        return {
            data: {
                message: 'Student enrolled successfully',
                student: {
                    id: studentIdValue,
                    studentNumber: updatedStudent.studentNumber,
                    firstName: updatedStudent.firstName,
                    lastName: updatedStudent.lastName,
                    classroomId: updatedStudent.classroomId
                },
                classroom: {
                    id: classroom.id,
                    name: classroom.name,
                    currentEnrollment: enrollmentResult.currentEnrollment,
                    capacity: classroom.capacity
                }
            }
        };
    }

    async transferStudent({ studentId, toSchoolId, toClassroomId, reason, __token, __role }) {
        if (!studentId) {
            return { error: 'studentId is required' };
        }

        // Authorization: School admin can only transfer students from their school
        if (!__role || __role.role !== 'school_admin') {
            return { error: 'Unauthorized: Only school administrators can transfer students' };
        }

        // Validation
        const validation = await this.validators.student.transferStudent({ studentId, toSchoolId, toClassroomId, reason });
        if (validation) return validation;

        // Get student
        let student;
        if (this.mongomodels && this.mongomodels.student) {
            student = await this.mongomodels.student.findOne({
                $or: [{ id: studentId }, { _id: studentId }]
            });

            if (!student) {
                return { error: 'Student not found' };
            }

            // Check authorization (student must be from admin's school)
            if (student.schoolId !== __role.schoolId) {
                return { error: 'Unauthorized: You can only transfer students from your assigned school' };
            }
        } else {
            return { error: 'Transfer not available' };
        }

        const fromSchoolId = student.schoolId;
        const fromClassroomId = student.classroomId;

        // If transferring to different school, verify target school exists
        if (toSchoolId && toSchoolId !== fromSchoolId) {
            const targetSchoolResult = await this.managers.school.getSchool({ schoolId: toSchoolId, __token, __role });
            if (targetSchoolResult.error) {
                return { error: `Target school error: ${targetSchoolResult.error}` };
            }

            const targetSchool = targetSchoolResult.data;
            if (targetSchool.status !== 'active') {
                return { error: 'Cannot transfer student to inactive school' };
            }
        }

        // If transferring to classroom, verify classroom exists and belongs to target school
        if (toClassroomId) {
            const targetSchoolIdForClassroom = toSchoolId || fromSchoolId;
            const classroomResult = await this.managers.classroom.getClassroom({ classroomId: toClassroomId, __token, __role });
            if (classroomResult.error) {
                return { error: `Target classroom error: ${classroomResult.error}` };
            }

            const targetClassroom = classroomResult.data;

            // Verify classroom belongs to target school
            if (targetClassroom.schoolId !== targetSchoolIdForClassroom) {
                return { error: 'Target classroom does not belong to target school' };
            }

            // Check if classroom has available space
            if (targetClassroom.currentEnrollment >= targetClassroom.capacity) {
                return { error: 'Target classroom is at full capacity' };
            }

            // Check classroom status
            if (targetClassroom.status !== 'active') {
                return { error: 'Cannot transfer student to inactive classroom' };
            }
        }

        // Remove from old classroom if enrolled
        if (fromClassroomId && student.status === 'active') {
            const oldClassroomResult = await this.managers.classroom.decrementEnrollment({
                classroomId: fromClassroomId,
                amount: 1
            });
            if (oldClassroomResult.error) {
                console.log('Warning: Failed to decrement old classroom enrollment:', oldClassroomResult.error);
            }
        }

        // Add to new classroom if specified
        if (toClassroomId) {
            const newClassroomResult = await this.managers.classroom.incrementEnrollment({
                classroomId: toClassroomId,
                amount: 1
            });
            if (newClassroomResult.error) {
                return { error: `Failed to update target classroom enrollment: ${newClassroomResult.error}` };
            }
        }

        // Update student
        const updateData = {
            updatedAt: Date.now()
        };

        if (toSchoolId && toSchoolId !== fromSchoolId) {
            updateData.schoolId = toSchoolId;
            updateData.status = 'transferred';
        }

        if (toClassroomId) {
            updateData.classroomId = toClassroomId;
        } else if (toSchoolId && toSchoolId !== fromSchoolId) {
            // If transferring to different school without classroom, remove classroom assignment
            updateData.classroomId = null;
        }

        // Add transfer history record
        const transferRecord = {
            fromSchool: fromSchoolId,
            toSchool: toSchoolId || fromSchoolId,
            fromClassroom: fromClassroomId || null,
            toClassroom: toClassroomId || null,
            date: Date.now(),
            reason: reason || 'No reason provided'
        };

        const updatedStudent = await this.mongomodels.student.findOneAndUpdate(
            { $or: [{ id: studentId }, { _id: studentId }] },
            {
                $set: updateData,
                $push: { transferHistory: transferRecord }
            },
            { new: true }
        );

        if (!updatedStudent) {
            // Rollback classroom enrollment if student update fails
            if (toClassroomId) {
                await this.managers.classroom.decrementEnrollment({ classroomId: toClassroomId, amount: 1 });
            }
            if (fromClassroomId && student.status === 'active') {
                await this.managers.classroom.incrementEnrollment({ classroomId: fromClassroomId, amount: 1 });
            }
            return { error: 'Failed to transfer student' };
        }

        // Update cache
        const studentIdValue = updatedStudent._id || updatedStudent.id;
        await this.cache.hash.set({
            key: `student:${studentIdValue}`,
            data: {
                id: studentIdValue,
                schoolId: updatedStudent.schoolId,
                classroomId: updatedStudent.classroomId,
                studentNumber: updatedStudent.studentNumber,
                firstName: updatedStudent.firstName,
                lastName: updatedStudent.lastName,
                dateOfBirth: updatedStudent.dateOfBirth,
                gender: updatedStudent.gender,
                status: updatedStudent.status,
                enrollmentDate: updatedStudent.enrollmentDate
            }
        });

        // Update school student list if school changed
        if (toSchoolId && toSchoolId !== fromSchoolId) {
            await this._removeFromSchoolStudentList(fromSchoolId, studentId);
            await this._addToSchoolStudentList(toSchoolId, studentId);
        }

        return {
            data: {
                message: 'Student transferred successfully',
                student: {
                    id: studentIdValue,
                    studentNumber: updatedStudent.studentNumber,
                    firstName: updatedStudent.firstName,
                    lastName: updatedStudent.lastName,
                    schoolId: updatedStudent.schoolId,
                    classroomId: updatedStudent.classroomId,
                    status: updatedStudent.status
                },
                transfer: transferRecord
            }
        };
    }

    async getStudentHistory({ studentId, __token, __role }) {
        if (!studentId) {
            return { error: 'studentId is required' };
        }

        // Get student (includes authorization check)
        const studentResult = await this.getStudent({ studentId, __token, __role });
        if (studentResult.error) {
            return studentResult;
        }

        const student = studentResult.data;

        return {
            data: {
                studentId: student.id,
                studentNumber: student.studentNumber,
                firstName: student.firstName,
                lastName: student.lastName,
                currentSchool: student.schoolId,
                currentClassroom: student.classroomId,
                status: student.status,
                transferHistory: student.transferHistory || []
            }
        };
    }

    // Helper method to add student to school's student list cache
    async _addToSchoolStudentList(schoolId, studentId) {
        try {
            const listKey = `school:${schoolId}:students`;
            await this.cache.sorted.add({
                key: listKey,
                scores: [{ score: Date.now(), value: studentId }]
            });
            // Set expiration for list (5 minutes)
            await this.cache.string.expire({ key: listKey, expire: 300 });
        } catch (err) {
            console.log('Error adding to school student list:', err.message);
        }
    }

    // Helper method to remove student from school's student list cache
    async _removeFromSchoolStudentList(schoolId, studentId) {
        try {
            const listKey = `school:${schoolId}:students`;
            await this.cache.sorted.remove({ key: listKey, field: studentId });
        } catch (err) {
            console.log('Error removing from school student list:', err.message);
        }
    }
}

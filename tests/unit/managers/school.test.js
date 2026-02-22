const School = require('../../../managers/entities/school/School.manager');

describe('School Manager', () => {
    let schoolManager;
    let mockDependencies;

    beforeEach(() => {
        mockDependencies = {
            config: {},
            cache: {
                hash: {
                    set: jest.fn().mockResolvedValue(true),
                    get: jest.fn().mockResolvedValue(null)
                },
                string: {
                    delete: jest.fn().mockResolvedValue(true)
                }
            },
            managers: {
                responseDispatcher: {
                    dispatch: jest.fn()
                }
            },
            validators: {
                school: {
                    createSchool: jest.fn().mockResolvedValue(null),
                    updateSchool: jest.fn().mockResolvedValue(null)
                }
            },
            mongomodels: {
                school: {
                    create: jest.fn(),
                    findOne: jest.fn(),
                    findOneAndUpdate: jest.fn(),
                    findOneAndDelete: jest.fn(),
                    countDocuments: jest.fn(),
                    find: jest.fn().mockReturnValue({
                        sort: jest.fn().mockReturnValue({
                            limit: jest.fn().mockReturnValue({
                                skip: jest.fn().mockResolvedValue([])
                            })
                        })
                    })
                }
            }
        };

        schoolManager = new School(mockDependencies);
    });

    describe('createSchool', () => {
        it('should return error if not superadmin', async () => {
            const result = await schoolManager.createSchool({
                name: 'Test School',
                email: 'test@school.com',
                __token: { userId: 'user123' },
                __role: { role: 'school_admin' }
            });

            expect(result.error).toBe('Unauthorized: Only superadmin can create schools');
        });

        it('should return error if validation fails', async () => {
            mockDependencies.validators.school.createSchool.mockResolvedValue({
                errors: { name: 'Name is required' }
            });

            const result = await schoolManager.createSchool({
                name: '',
                email: 'test@school.com',
                __token: { userId: 'user123' },
                __role: { role: 'superadmin' }
            });

            expect(result.errors).toBeDefined();
        });

        it('should return error if email already exists', async () => {
            mockDependencies.mongomodels.school.findOne.mockResolvedValue({
                id: 'existing123',
                email: 'test@school.com'
            });

            const result = await schoolManager.createSchool({
                name: 'Test School',
                email: 'test@school.com',
                __token: { userId: 'user123' },
                __role: { role: 'superadmin' }
            });

            expect(result.error).toBe('School with this email already exists');
        });

        it('should create school successfully', async () => {
            const mockSchool = {
                _id: 'school123',
                id: 'school123',
                name: 'Test School',
                email: 'test@school.com',
                address: '123 Main St',
                phone: '+1234567890',
                status: 'active',
                createdAt: new Date(),
                createdBy: 'user123'
            };

            mockDependencies.mongomodels.school.findOne.mockResolvedValue(null);
            mockDependencies.mongomodels.school.create.mockResolvedValue(mockSchool);

            const result = await schoolManager.createSchool({
                name: 'Test School',
                email: 'test@school.com',
                address: '123 Main St',
                phone: '+1234567890',
                __token: { userId: 'user123' },
                __role: { role: 'superadmin' }
            });

            expect(result.data).toBeDefined();
            expect(result.data.id).toBe('school123');
            expect(result.data.name).toBe('Test School');
        });
    });

    describe('getSchool', () => {
        it('should return error if schoolId is missing', async () => {
            const result = await schoolManager.getSchool({
                schoolId: null,
                __token: { userId: 'user123' },
                __role: { role: 'superadmin' }
            });

            expect(result.error).toBe('Invalid schoolId format');
        });

        it('should return error if school admin tries to access other school', async () => {
            const result = await schoolManager.getSchool({
                schoolId: 'school123',
                __token: { userId: 'user123' },
                __role: { role: 'school_admin', schoolId: 'school456' }
            });

            expect(result.error).toBe('Unauthorized: You can only access your assigned school');
        });

        it('should return school from cache if available', async () => {
            const cachedSchool = {
                id: 'school123',
                name: 'Test School',
                email: 'test@school.com',
                status: 'active'
            };

            mockDependencies.cache.hash.get.mockResolvedValue(cachedSchool);

            const result = await schoolManager.getSchool({
                schoolId: 'school123',
                __token: { userId: 'user123' },
                __role: { role: 'superadmin' }
            });

            expect(result.data).toBeDefined();
            expect(result.data.id).toBe('school123');
            expect(mockDependencies.mongomodels.school.findOne).not.toHaveBeenCalled();
        });

        it('should fetch from MongoDB if not in cache', async () => {
            const mockSchool = {
                _id: 'school123',
                id: 'school123',
                name: 'Test School',
                email: 'test@school.com',
                status: 'active',
                createdAt: new Date(),
                updatedAt: new Date(),
                createdBy: 'user123'
            };

            mockDependencies.cache.hash.get.mockResolvedValue(null);
            mockDependencies.mongomodels.school.findOne.mockResolvedValue(mockSchool);

            const result = await schoolManager.getSchool({
                schoolId: 'school123',
                __token: { userId: 'user123' },
                __role: { role: 'superadmin' }
            });

            expect(result.data).toBeDefined();
            expect(result.data.id).toBe('school123');
            expect(mockDependencies.mongomodels.school.findOne).toHaveBeenCalled();
        });
    });

    describe('listSchools', () => {
        it('should return error if not superadmin', async () => {
            const result = await schoolManager.listSchools({
                limit: 10,
                offset: 0,
                __token: { userId: 'user123' },
                __role: { role: 'school_admin' }
            });

            expect(result.error).toBe('Unauthorized: Only superadmin can list all schools');
        });

        it('should return paginated list of schools', async () => {
            const mockSchools = [
                { _id: 'school1', id: 'school1', name: 'School 1', status: 'active' },
                { _id: 'school2', id: 'school2', name: 'School 2', status: 'active' }
            ];

            mockDependencies.mongomodels.school.countDocuments.mockResolvedValue(2);
            mockDependencies.mongomodels.school.find.mockReturnValue({
                sort: jest.fn().mockReturnValue({
                    limit: jest.fn().mockReturnValue({
                        skip: jest.fn().mockReturnValue({
                            lean: jest.fn().mockResolvedValue(mockSchools)
                        })
                    })
                })
            });

            const result = await schoolManager.listSchools({
                limit: 10,
                offset: 0,
                __token: { userId: 'user123' },
                __role: { role: 'superadmin' }
            });

            expect(result.data).toBeDefined();
            expect(result.data.schools).toBeDefined();
            expect(result.data.total).toBe(2);
        });
    });

    describe('updateSchool', () => {
        it('should return error if schoolId is missing', async () => {
            const result = await schoolManager.updateSchool({
                schoolId: null,
                name: 'Updated Name',
                __token: { userId: 'user123' },
                __role: { role: 'superadmin' }
            });

            expect(result.error).toBe('schoolId is required');
        });

        it('should return error if school admin tries to update other school', async () => {
            mockDependencies.mongomodels.school.findOne.mockResolvedValue({
                _id: 'school123',
                id: 'school123',
                schoolId: 'school123'
            });

            const result = await schoolManager.updateSchool({
                schoolId: 'school123',
                name: 'Updated Name',
                __token: { userId: 'user123' },
                __role: { role: 'school_admin', schoolId: 'school456' }
            });

            expect(result.error).toBe('Unauthorized: You can only update your assigned school');
        });

        it('should update school successfully', async () => {
            const existingSchool = {
                _id: 'school123',
                id: 'school123',
                name: 'Old Name',
                email: 'old@school.com',
                status: 'active'
            };

            const updatedSchool = {
                ...existingSchool,
                name: 'New Name',
                updatedAt: new Date()
            };

            mockDependencies.mongomodels.school.findOne.mockResolvedValue(existingSchool);
            mockDependencies.mongomodels.school.findOneAndUpdate.mockResolvedValue(updatedSchool);

            const result = await schoolManager.updateSchool({
                schoolId: 'school123',
                name: 'New Name',
                __token: { userId: 'user123' },
                __role: { role: 'superadmin' }
            });

            expect(result.data).toBeDefined();
            expect(result.data.name).toBe('New Name');
        });
    });

    describe('deleteSchool', () => {
        it('should return error if not superadmin', async () => {
            const result = await schoolManager.deleteSchool({
                schoolId: 'school123',
                __token: { userId: 'user123' },
                __role: { role: 'school_admin' }
            });

            expect(result.error).toBe('Unauthorized: Only superadmin can delete schools');
        });

        it('should delete school successfully', async () => {
            mockDependencies.mongomodels.school.findOne.mockResolvedValue({
                _id: 'school123',
                id: 'school123'
            });
            mockDependencies.mongomodels.school.findOneAndDelete.mockResolvedValue(true);

            const result = await schoolManager.deleteSchool({
                schoolId: 'school123',
                __token: { userId: 'user123' },
                __role: { role: 'superadmin' }
            });

            expect(result.data).toBeDefined();
            expect(result.data.message).toBe('School deleted successfully');
        });
    });
});

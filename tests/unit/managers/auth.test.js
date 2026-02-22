const Auth = require('../../../managers/auth/Auth.manager');
const TokenManager = require('../../../managers/token/Token.manager');

describe('Auth Manager', () => {
    let authManager;
    let mockDependencies;

    beforeEach(() => {
        mockDependencies = {
            config: {
                dotEnv: {
                    LONG_TOKEN_SECRET: process.env.LONG_TOKEN_SECRET,
                    SHORT_TOKEN_SECRET: process.env.SHORT_TOKEN_SECRET
                }
            },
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
                token: new TokenManager({
                    config: {
                        dotEnv: {
                            LONG_TOKEN_SECRET: process.env.LONG_TOKEN_SECRET,
                            SHORT_TOKEN_SECRET: process.env.SHORT_TOKEN_SECRET
                        }
                    }
                }),
                responseDispatcher: {
                    dispatch: jest.fn()
                }
            },
            validators: {
                user: {
                    login: jest.fn().mockResolvedValue(null)
                }
            },
            mongomodels: {
                user: {
                    findByCredentials: jest.fn(),
                    findOne: jest.fn(),
                    create: jest.fn()
                }
            }
        };

        authManager = new Auth(mockDependencies);
    });

    describe('login', () => {
        it('should return error if validation fails', async () => {
            mockDependencies.validators.user.login.mockResolvedValue({
                errors: { usernameOrEmail: 'Required' }
            });

            const result = await authManager.login({
                usernameOrEmail: '',
                password: 'password123',
                __device: {}
            });

            expect(result.errors).toBeDefined();
        });

        it('should return error if user not found', async () => {
            mockDependencies.validators.user.login.mockResolvedValue(null);
            mockDependencies.mongomodels.user.findByCredentials.mockResolvedValue(null);

            const result = await authManager.login({
                usernameOrEmail: 'nonexistent',
                password: 'password123',
                __device: {}
            });

            expect(result.error).toBe('Invalid credentials');
            expect(result.code).toBe(401);
        });

        it('should return error if account is inactive', async () => {
            const mockUser = {
                _id: 'user123',
                id: 'user123',
                username: 'testuser',
                email: 'test@example.com',
                role: 'school_admin',
                schoolId: 'school123',
                status: 'inactive',
                comparePassword: jest.fn().mockResolvedValue(true),
                getUserKey: jest.fn().mockReturnValue('user123:test@example.com'),
                save: jest.fn().mockResolvedValue(true)
            };

            mockDependencies.validators.user.login.mockResolvedValue(null);
            mockDependencies.mongomodels.user.findByCredentials.mockResolvedValue(mockUser);

            const result = await authManager.login({
                usernameOrEmail: 'testuser',
                password: 'password123',
                __device: {}
            });

            expect(result.error).toBe('Account is inactive or suspended');
            expect(result.code).toBe(403);
        });

        it('should return error if password is invalid', async () => {
            const mockUser = {
                _id: 'user123',
                id: 'user123',
                username: 'testuser',
                email: 'test@example.com',
                role: 'school_admin',
                schoolId: 'school123',
                status: 'active',
                comparePassword: jest.fn().mockResolvedValue(false),
                getUserKey: jest.fn().mockReturnValue('user123:test@example.com')
            };

            mockDependencies.validators.user.login.mockResolvedValue(null);
            mockDependencies.mongomodels.user.findByCredentials.mockResolvedValue(mockUser);

            const result = await authManager.login({
                usernameOrEmail: 'testuser',
                password: 'wrongpassword',
                __device: {}
            });

            expect(result.error).toBe('Invalid credentials');
            expect(result.code).toBe(401);
        });

        it('should return tokens on successful login', async () => {
            const mockUser = {
                _id: 'user123',
                id: 'user123',
                username: 'testuser',
                email: 'test@example.com',
                role: 'school_admin',
                schoolId: 'school123',
                status: 'active',
                comparePassword: jest.fn().mockResolvedValue(true),
                getUserKey: jest.fn().mockReturnValue('user123:test@example.com'),
                save: jest.fn().mockResolvedValue(true)
            };

            mockDependencies.validators.user.login.mockResolvedValue(null);
            mockDependencies.mongomodels.user.findByCredentials.mockResolvedValue(mockUser);

            const result = await authManager.login({
                usernameOrEmail: 'testuser',
                password: 'password123',
                __device: { ip: '127.0.0.1', agent: 'test' }
            });

            expect(result.data).toBeDefined();
            expect(result.data.user).toBeDefined();
            expect(result.data.longToken).toBeDefined();
            expect(result.data.shortToken).toBeDefined();
            expect(result.data.user.id).toBe('user123');
        });
    });

    describe('refreshToken', () => {
        it('should return error if token is invalid', async () => {
            const result = await authManager.refreshToken({
                __longToken: null,
                __device: {}
            });

            expect(result.error).toBe('Invalid or expired token');
        });

        it('should return new short token on valid long token', async () => {
            const tokenManager = mockDependencies.managers.token;
            const longToken = tokenManager.genLongToken({
                userId: 'user123',
                userKey: 'user123:test@example.com',
                role: 'school_admin',
                schoolId: 'school123'
            });

            const decoded = tokenManager.verifyLongToken({ token: longToken });
            mockDependencies.mongomodels.user.findOne.mockResolvedValue({
                _id: 'user123',
                id: 'user123',
                status: 'active'
            });

            const result = await authManager.refreshToken({
                __longToken: decoded,
                __device: {}
            });

            expect(result.data).toBeDefined();
            expect(result.data.shortToken).toBeDefined();
        });
    });

    describe('logout', () => {
        it('should return error if sessionId is missing', async () => {
            const result = await authManager.logout({
                __token: {}
            });

            expect(result.error).toBe('Invalid session');
        });

        it('should logout successfully', async () => {
            const result = await authManager.logout({
                __token: {
                    sessionId: 'session123'
                }
            });

            expect(result.data).toBeDefined();
            expect(result.data.message).toBe('Logged out successfully');
        });
    });
});

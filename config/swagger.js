const swaggerJsdoc = require('swagger-jsdoc');

const options = {
    definition: {
        openapi: '3.0.0',
        info: {
            title: 'School Management System API',
            version: '1.0.0',
            description: 'Comprehensive API documentation for the School Management System',
            contact: {
                name: 'API Support',
                email: 'support@schoolmanagement.com'
            },
            license: {
                name: 'ISC',
                url: 'https://opensource.org/licenses/ISC'
            }
        },
        servers: [
            {
                url: `http://localhost:${process.env.USER_PORT || 5111}`,
                description: 'Development server'
            },
            {
                url: 'https://api.schoolmanagement.com',
                description: 'Production server'
            }
        ],
        components: {
            securitySchemes: {
                bearerAuth: {
                    type: 'http',
                    scheme: 'bearer',
                    bearerFormat: 'JWT',
                    description: 'JWT token obtained from login endpoint'
                },
                tokenHeader: {
                    type: 'apiKey',
                    in: 'header',
                    name: 'token',
                    description: 'JWT token in header (alternative to Bearer)'
                }
            },
            schemas: {
                Error: {
                    type: 'object',
                    properties: {
                        ok: {
                            type: 'boolean',
                            example: false
                        },
                        code: {
                            type: 'integer',
                            example: 400
                        },
                        message: {
                            type: 'string',
                            example: 'Error message'
                        },
                        errors: {
                            type: 'object',
                            additionalProperties: {
                                type: 'string'
                            }
                        }
                    }
                },
                Success: {
                    type: 'object',
                    properties: {
                        ok: {
                            type: 'boolean',
                            example: true
                        },
                        data: {
                            type: 'object'
                        }
                    }
                },
                User: {
                    type: 'object',
                    properties: {
                        id: { type: 'string', example: 'user123' },
                        username: { type: 'string', example: 'admin' },
                        email: { type: 'string', example: 'admin@school.com' },
                        role: { type: 'string', enum: ['superadmin', 'school_admin'], example: 'superadmin' },
                        schoolId: { type: 'string', nullable: true, example: 'school123' },
                        status: { type: 'string', enum: ['active', 'inactive', 'suspended'], example: 'active' },
                        createdAt: { type: 'string', format: 'date-time' },
                        lastLogin: { type: 'string', format: 'date-time', nullable: true }
                    }
                },
                School: {
                    type: 'object',
                    properties: {
                        id: { type: 'string', example: 'school123' },
                        name: { type: 'string', example: 'Springfield High School' },
                        email: { type: 'string', example: 'info@springfield.edu' },
                        address: { type: 'string', example: '123 Main St, Springfield' },
                        phone: { type: 'string', example: '+1234567890' },
                        establishedDate: { type: 'string', format: 'date-time', nullable: true },
                        status: { type: 'string', enum: ['active', 'inactive', 'suspended'], example: 'active' },
                        createdAt: { type: 'string', format: 'date-time' },
                        updatedAt: { type: 'string', format: 'date-time' },
                        createdBy: { type: 'string', example: 'user123' }
                    }
                },
                Classroom: {
                    type: 'object',
                    properties: {
                        id: { type: 'string', example: 'class123' },
                        schoolId: { type: 'string', example: 'school123' },
                        name: { type: 'string', example: 'Mathematics 101' },
                        grade: { type: 'string', example: 'Grade 10' },
                        capacity: { type: 'integer', example: 30 },
                        currentEnrollment: { type: 'integer', example: 15 },
                        roomNumber: { type: 'string', example: 'A-101' },
                        resources: {
                            type: 'object',
                            properties: {
                                desks: { type: 'integer', example: 30 },
                                chairs: { type: 'integer', example: 30 },
                                projectors: { type: 'integer', example: 1 },
                                computers: { type: 'integer', example: 0 }
                            }
                        },
                        status: { type: 'string', enum: ['active', 'inactive', 'maintenance'], example: 'active' },
                        createdAt: { type: 'string', format: 'date-time' },
                        updatedAt: { type: 'string', format: 'date-time' }
                    }
                },
                Student: {
                    type: 'object',
                    properties: {
                        id: { type: 'string', example: 'student123' },
                        schoolId: { type: 'string', example: 'school123' },
                        classroomId: { type: 'string', nullable: true, example: 'class123' },
                        studentNumber: { type: 'string', example: 'STU-2024-001' },
                        firstName: { type: 'string', example: 'John' },
                        lastName: { type: 'string', example: 'Doe' },
                        dateOfBirth: { type: 'string', format: 'date-time' },
                        gender: { type: 'string', enum: ['male', 'female', 'other'] },
                        address: { type: 'string', example: '123 Main St' },
                        phone: { type: 'string', example: '+1234567890' },
                        email: { type: 'string', example: 'john.doe@example.com' },
                        guardianName: { type: 'string', example: 'Jane Doe' },
                        guardianPhone: { type: 'string', example: '+1234567891' },
                        guardianEmail: { type: 'string', example: 'jane.doe@example.com' },
                        enrollmentDate: { type: 'string', format: 'date-time' },
                        status: { type: 'string', enum: ['active', 'inactive', 'transferred', 'graduated'], example: 'active' },
                        createdAt: { type: 'string', format: 'date-time' },
                        updatedAt: { type: 'string', format: 'date-time' }
                    }
                }
            }
        },
        tags: [
            { name: 'Authentication', description: 'User authentication endpoints' },
            { name: 'Users', description: 'User management endpoints' },
            { name: 'Schools', description: 'School management endpoints' },
            { name: 'Classrooms', description: 'Classroom management endpoints' },
            { name: 'Students', description: 'Student management endpoints' }
        ]
    },
    apis: ['./docs/swagger/*.yaml', './managers/**/*.js'] // Path to the API docs
};

const swaggerSpec = swaggerJsdoc(options);

module.exports = swaggerSpec;

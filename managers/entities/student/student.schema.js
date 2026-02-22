module.exports = {
    createStudent: [
        {
            path: 'schoolId',
            type: 'string',
            length: { min: 1, max: 50 },
            required: true,
        },
        {
            path: 'studentNumber',
            type: 'string',
            length: { min: 1, max: 50 },
            required: true,
        },
        {
            path: 'firstName',
            type: 'string',
            length: { min: 1, max: 100 },
            required: true,
        },
        {
            path: 'lastName',
            type: 'string',
            length: { min: 1, max: 100 },
            required: true,
        },
        {
            path: 'dateOfBirth',
            type: 'string',
            required: true,
        },
        {
            path: 'gender',
            type: 'string',
            oneOf: ['male', 'female', 'other'],
            required: false,
        },
        {
            path: 'address',
            type: 'string',
            length: { min: 5, max: 500 },
            required: false,
        },
        {
            path: 'phone',
            type: 'string',
            length: { min: 10, max: 20 },
            required: false,
        },
        {
            model: 'email',
            required: false,
        },
        {
            path: 'guardianName',
            type: 'string',
            length: { min: 1, max: 100 },
            required: false,
        },
        {
            path: 'guardianPhone',
            type: 'string',
            length: { min: 10, max: 20 },
            required: false,
        },
        {
            path: 'guardianEmail',
            type: 'string',
            length: { min: 3, max: 100 },
            required: false,
        },
    ],
    updateStudent: [
        {
            path: 'firstName',
            type: 'string',
            length: { min: 1, max: 100 },
            required: false,
        },
        {
            path: 'lastName',
            type: 'string',
            length: { min: 1, max: 100 },
            required: false,
        },
        {
            path: 'dateOfBirth',
            type: 'string',
            required: false,
        },
        {
            path: 'gender',
            type: 'string',
            oneOf: ['male', 'female', 'other'],
            required: false,
        },
        {
            path: 'address',
            type: 'string',
            length: { min: 5, max: 500 },
            required: false,
        },
        {
            path: 'phone',
            type: 'string',
            length: { min: 10, max: 20 },
            required: false,
        },
        {
            model: 'email',
            required: false,
        },
        {
            path: 'guardianName',
            type: 'string',
            length: { min: 1, max: 100 },
            required: false,
        },
        {
            path: 'guardianPhone',
            type: 'string',
            length: { min: 10, max: 20 },
            required: false,
        },
        {
            path: 'guardianEmail',
            type: 'string',
            length: { min: 3, max: 100 },
            required: false,
        },
        {
            path: 'status',
            type: 'string',
            oneOf: ['active', 'inactive', 'transferred', 'graduated'],
            required: false,
        },
    ],
    enrollStudent: [
        {
            path: 'studentId',
            type: 'string',
            length: { min: 1, max: 50 },
            required: true,
        },
        {
            path: 'classroomId',
            type: 'string',
            length: { min: 1, max: 50 },
            required: true,
        },
    ],
    transferStudent: [
        {
            path: 'studentId',
            type: 'string',
            length: { min: 1, max: 50 },
            required: true,
        },
        {
            path: 'toSchoolId',
            type: 'string',
            length: { min: 1, max: 50 },
            required: false,
        },
        {
            path: 'toClassroomId',
            type: 'string',
            length: { min: 1, max: 50 },
            required: false,
        },
        {
            path: 'reason',
            type: 'string',
            length: { min: 1, max: 500 },
            required: false,
        },
    ],
}

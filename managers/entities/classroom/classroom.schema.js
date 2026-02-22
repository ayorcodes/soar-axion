module.exports = {
    createClassroom: [
        {
            path: 'schoolId',
            type: 'string',
            length: { min: 1, max: 50 },
            required: true,
        },
        {
          path: 'name',
          type: 'string',
          length: { min: 3, max: 300 },
          required: false,
        },
        {
            path: 'grade',
            type: 'string',
            length: { min: 1, max: 50 },
            required: false,
        },
        {
            path: 'capacity',
            type: 'number',
            required: true,
        },
        {
            path: 'roomNumber',
            type: 'string',
            length: { min: 1, max: 50 },
            required: false,
        },
        {
            path: 'resources',
            type: 'object',
            required: false,
        },
    ],
    updateClassroom: [
        {
            path: 'name',
            type: 'string',
            length: { min: 3, max: 300 },
            required: false,
        },
        {
            path: 'grade',
            type: 'string',
            length: { min: 1, max: 50 },
            required: false,
        },
        {
            path: 'capacity',
            type: 'number',
            required: false,
        },
        {
            path: 'roomNumber',
            type: 'string',
            length: { min: 1, max: 50 },
            required: false,
        },
        {
            path: 'resources',
            type: 'object',
            required: false,
        },
        {
            path: 'status',
            type: 'string',
            oneOf: ['active', 'inactive', 'maintenance'],
            required: false,
        },
    ],
    enrollStudent: [
        {
            path: 'classroomId',
            type: 'string',
            length: { min: 1, max: 50 },
            required: true,
        },
        {
            path: 'studentId',
            type: 'string',
            length: { min: 1, max: 50 },
            required: true,
        },
    ],
}

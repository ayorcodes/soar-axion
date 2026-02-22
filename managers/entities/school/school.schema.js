module.exports = {
    createSchool: [
        {
            path: 'name',  // School name field
            type: 'string',
            length: { min: 3, max: 300 },
            required: true,
        },
        {
            model: 'email',
            path: 'email',
            required: true,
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
            path: 'establishedDate',
            type: 'string',
            required: false,
        },
    ],
    updateSchool: [
        {
            path: 'name',
            type: 'string',
            length: { min: 3, max: 300 },
            required: false,
        },
        {
            model: 'email',
            path: 'email',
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
            path: 'establishedDate',
            type: 'string',
            required: false,
        },
        {
            path: 'status',
            type: 'string',
            oneOf: ['active', 'inactive', 'suspended'],
            required: false,
        },
    ],
}

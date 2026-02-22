
module.exports = {
    createUser: [
        {
            model: 'username',
            path: 'username',
            required: true,
        },
        {
            model: 'email',
            path: 'email',
            required: true,
        },
        {
            model: 'password',
            path: 'password',
            required: true,
        },
        {
            path: 'role',
            type: 'string',
            oneOf: ['superadmin', 'school_admin'],
            required: false,
        },
        {
            path: 'schoolId',
            type: 'string',
            required: false,
        },
    ],
    login: [
        {
            path: 'usernameOrEmail',
            type: 'string',
            length: { min: 3, max: 100 },
            required: true,
        },
        {
            model: 'password',
            path: 'password',
            required: true,
        },
    ],
    updateProfile: [
        {
            path: 'username',
            type: 'string',
            length: { min: 3, max: 20 },
            required: false,
        },
        {
            model: 'email',
            path: 'email',
            required: false,
        },
    ],
}



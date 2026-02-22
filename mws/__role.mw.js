module.exports = ({ meta, config, managers }) => {
    return ({ req, res, next, end, results }) => {
        const token = results.__token;
        
        if (!token) {
            return managers.responseDispatcher.dispatch(res, {
                ok: false,
                code: 401,
                message: 'Authentication required'
            });
        }
        
        // Extract role and schoolId from token
        const role = token.role;
        const schoolId = token.schoolId || null;
        const userId = token.userId;
        
        // Validate role exists
        if (!role) {
            return managers.responseDispatcher.dispatch(res, {
                ok: false,
                code: 403,
                message: 'Invalid token: role missing'
            });
        }
        
        // Validate role is one of allowed roles
        if (!['superadmin', 'school_admin'].includes(role)) {
            return managers.responseDispatcher.dispatch(res, {
                ok: false,
                code: 403,
                message: 'Invalid role'
            });
        }
        
        // Validate schoolId for school_admin
        if (role === 'school_admin' && !schoolId) {
            return managers.responseDispatcher.dispatch(res, {
                ok: false,
                code: 403,
                message: 'School admin must be assigned to a school'
            });
        }
        
        // Pass role info to next middleware/handler
        next({
            role,
            schoolId,
            userId,
            isSuperadmin: role === 'superadmin',
            isSchoolAdmin: role === 'school_admin'
        });
    }
}

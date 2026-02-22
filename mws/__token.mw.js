module.exports = ({ meta, config, managers }) =>{
    return ({req, res, next})=>{
        if(!req.headers.token){
            console.log('token required but not found')
            return managers.responseDispatcher.dispatch(res, {ok: false, code:401, errors: 'unauthorized'});
        }
        let decoded = null
        try {
            decoded = managers.token.verifyShortToken({token: req.headers.token});
            if(!decoded){
                console.log('failed to decode-1')
                return managers.responseDispatcher.dispatch(res, {ok: false, code:401, errors: 'unauthorized'});
            };
        } catch(err){
            console.log('failed to decode-2')
            return managers.responseDispatcher.dispatch(res, {ok: false, code:401, errors: 'unauthorized'});
        }
    
        // Ensure decoded token has all expected fields
        const tokenData = {
            userId: decoded.userId,
            userKey: decoded.userKey,
            sessionId: decoded.sessionId,
            deviceId: decoded.deviceId,
            role: decoded.role,
            schoolId: decoded.schoolId || null
        };
    
        next(tokenData);
    }
}
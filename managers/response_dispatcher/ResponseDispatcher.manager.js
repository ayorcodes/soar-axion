module.exports = class ResponseDispatcher {
    constructor(){
        this.key = "responseDispatcher";
    }
    dispatch(res, {ok, data, code, errors, message, msg}){
        let statusCode = code ? code : (ok == true) ? 200 : 400;
        
        // Ensure status code is valid
        if (statusCode < 100 || statusCode >= 600) {
            statusCode = 500;
        }
        
        const response = {
            ok: ok || false,
            data: data || {},
            errors: errors || [],
            message: msg || message || '',
        };
        
        // Don't send empty data object if there are errors
        if (errors && errors.length > 0) {
            delete response.data;
        }
        
        return res.status(statusCode).send(response);
    }
}
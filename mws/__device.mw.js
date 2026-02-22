const { UAParser } = require('ua-parser-js');
const requestIp         = require('request-ip');

module.exports = ({ meta, config, managers }) =>{
    return ({req, res, next})=>{
        let ip = 'N/A';
        let agent = 'N/A';
        ip = requestIp.getClientIp(req) || ip;
        
        // Parse user-agent with ua-parser-js (safer alternative to useragent)
        const uaString = req.headers['user-agent'] || '';
        const parser = new UAParser(uaString);
        const uaResult = parser.getResult();
        // Format similar to useragent.lookup() output
        agent = uaResult.ua || uaString || 'N/A';
        
        const device = {
            ip, agent
        }
        next(device);
    }
}
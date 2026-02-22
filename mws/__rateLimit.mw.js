module.exports = ({ meta, config, managers, cache }) => {
    return ({ req, res, next, end, results }) => {
        const ip = results.__device?.ip || req.ip || 'unknown';
        const userId = results.__token?.userId || null;
        
        // Rate limit key: prefer user-based, fallback to IP-based
        const rateLimitKey = userId 
            ? `ratelimit:user:${userId}` 
            : `ratelimit:ip:${ip}`;
        
        // Rate limit configuration
        const limits = {
            user: { max: 100, window: 60 },      // 100 requests per minute for authenticated users
            ip: { max: 200, window: 60 },         // 200 requests per minute for IPs
            login: { max: 5, window: 60 },        // 5 login attempts per minute
            create: { max: 20, window: 60 },      // 20 create operations per minute
            list: { max: 60, window: 60 }         // 60 list operations per minute
        };
        
        // Determine limit based on endpoint
        let limitConfig = limits.user;
        const endpoint = req.params.fnName || '';
        
        if (endpoint === 'login') {
            limitConfig = limits.login;
        } else if (endpoint.includes('create') || endpoint.includes('Create')) {
            limitConfig = limits.create;
        } else if (endpoint.includes('list') || endpoint.includes('List') || req.method === 'GET') {
            limitConfig = limits.list;
        } else if (!userId) {
            limitConfig = limits.ip;
        }
        
        // Check current count and increment atomically
        cache.key.get({ key: rateLimitKey }).then(count => {
            const currentCount = parseInt(count) || 0;
            
            if (currentCount >= limitConfig.max) {
                return managers.responseDispatcher.dispatch(res, {
                    ok: false,
                    code: 429,
                    message: `Rate limit exceeded. Maximum ${limitConfig.max} requests per ${limitConfig.window} seconds.`
                });
            }
            
            // Increment counter atomically
            cache.key.incr({ key: rateLimitKey }).then(newCount => {
                // Set expiration if this is the first request (count was 0, now it's 1)
                if (currentCount === 0) {
                    cache.key.expire({ 
                        key: rateLimitKey, 
                        expire: limitConfig.window 
                    });
                }
                
                // Pass rate limit info to next middleware
                next({
                    rateLimit: {
                        remaining: limitConfig.max - newCount,
                        limit: limitConfig.max,
                        resetIn: limitConfig.window
                    }
                });
            }).catch(err => {
                console.error('Rate limit increment error:', err);
                // On error, allow request but log
                next({ rateLimit: { remaining: limitConfig.max, limit: limitConfig.max } });
            });
        }).catch(err => {
            console.error('Rate limit error:', err);
            // On error, allow request but log
            next({ rateLimit: { remaining: limitConfig.max, limit: limitConfig.max } });
        });
    }
}

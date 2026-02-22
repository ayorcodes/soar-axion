const http              = require('http');
const express           = require('express');
const cors              = require('cors');
const swaggerUi         = require('swagger-ui-express');
const swaggerSpec       = require('../../config/swagger');
const app               = express();

module.exports = class UserServer {
    constructor({config, managers}){
        this.config        = config;
        this.userApi       = managers.userApi;
        this.managers      = managers;
    }
    
    /** for injecting middlewares */
    use(args){
        app.use(args);
    }

    /** server configs */
    run(){
        // Security: Limit request size to prevent DoS
        app.use(express.json({ limit: '10mb' }));
        app.use(express.urlencoded({ extended: true, limit: '10mb' }));
        
        // CORS configuration
        app.use(cors({
            origin: process.env.ALLOWED_ORIGINS ? process.env.ALLOWED_ORIGINS.split(',') : '*',
            credentials: true,
            methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
            allowedHeaders: ['Content-Type', 'Authorization', 'token']
        }));
        
        app.use('/static', express.static('public'));

        // Swagger API Documentation
        app.use('/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
            customCss: '.swagger-ui .topbar { display: none }',
            customSiteTitle: 'School Management System API Documentation',
            customfavIcon: '/static/favicon.ico',
            swaggerOptions: {
                persistAuthorization: true,
                displayRequestDuration: true,
                filter: true,
                tryItOutEnabled: true
            }
        }));

        /** Global error handler */
        app.use((err, req, res, next) => {
            console.error('Error:', err.stack);
            
            // Don't leak error details in production
            const message = process.env.ENV === 'production' 
                ? 'An error occurred' 
                : err.message;
            
            return this.managers.responseDispatcher.dispatch(res, {
                ok: false,
                code: err.status || 500,
                message: message
            });
        });
        
        /** a single middleware to handle all */
        app.all('/api/:moduleName/:fnName', this.userApi.mw);

        let server = http.createServer(app);
        server.listen(this.config.dotEnv.USER_PORT, () => {
            console.log(`${(this.config.dotEnv.SERVICE_NAME).toUpperCase()} is running on port: ${this.config.dotEnv.USER_PORT}`);
        });
    }
}

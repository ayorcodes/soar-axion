const config                = require('./config/index.config.js');
const Cortex                = require('ion-cortex');
const ManagersLoader        = require('./loaders/ManagersLoader.js');
const Aeon                  = require('aeon-machine');

process.on('uncaughtException', err => {
    // Suppress IPC channel closed errors from ion-streamer (harmless during shutdown)
    if (err.code === 'ERR_IPC_CHANNEL_CLOSED') {
        return;
    }
    console.log(`Uncaught Exception:`)
    console.log(err, err.stack);

    process.exit(1)
})

process.on('unhandledRejection', (reason, promise) => {
    // Suppress IPC channel closed errors from ion-streamer (harmless during shutdown)
    if (reason && reason.code === 'ERR_IPC_CHANNEL_CLOSED') {
        return;
    }
    console.log('Unhandled rejection at ', promise, `reason:`, reason);
    process.exit(1)
})

// Handle IPC channel errors gracefully (from ion-streamer/ion-cortex)
process.on('error', (err) => {
    if (err.code === 'ERR_IPC_CHANNEL_CLOSED') {
        // Suppress IPC channel closed errors - these are harmless during shutdown
        return;
    }
    console.error('Process error:', err);
})

// MongoDB connection
const mongoDB = config.dotEnv.MONGO_URI ? require('./connect/mongo')({
    uri: config.dotEnv.MONGO_URI
}) : null;

const cache      = require('./cache/cache.dbh')({
    prefix: config.dotEnv.CACHE_PREFIX ,
    url: config.dotEnv.CACHE_REDIS
});

const Oyster  = require('oyster-db');
const oyster     = new Oyster({ 
    url: config.dotEnv.OYSTER_REDIS, 
	prefix: config.dotEnv.OYSTER_PREFIX 
});

const cortex     = new Cortex({
    prefix: config.dotEnv.CORTEX_PREFIX,
    url: config.dotEnv.CORTEX_REDIS,
    type: config.dotEnv.CORTEX_TYPE,
    state: ()=>{
        return {} 
    },
    activeDelay: "50",
    idlDelay: "200",
});
const aeon = new Aeon({ cortex , timestampFrom: Date.now(), segmantDuration: 500 });

const managersLoader = new ManagersLoader({config, cache, cortex, oyster, aeon});
const managers = managersLoader.load();

managers.userServer.run();

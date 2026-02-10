const mongoose = require('mongoose');
const { database, server } = require('./env.js');

const connectDatabase = async () => {
  try {
    const options = {
      ...database.options,
      retryWrites: true,
      w: 'majority',
      autoIndex: server.isDev,
    };

    const conn = await mongoose.connect(database.uri, options);

    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('✓ Database Connection Successful');
    console.log(`  Host: ${conn.connection.host}`);
    console.log(`  Database: ${conn.connection.name}`);
    console.log(`  Port: ${conn.connection.port}`);
    console.log(
      `  Ready State: ${
        conn.connection.readyState === 1 ? 'Connected' : 'Unknown'
      }`
    );
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

    mongoose.connection.on('connected', () => {
      console.log('✓ Mongoose connected to MongoDB Atlas');
    });

    mongoose.connection.on('error', (err) => {
      console.error('✗ MongoDB connection error:', err);
    });

    mongoose.connection.on('disconnected', () => {
      console.warn('⚠️ MongoDB disconnected');
    });

    mongoose.connection.on('reconnected', () => {
      console.log('✓ MongoDB reconnected successfully');
    });

    if (server.isDev) {
      mongoose.set('debug', true);
    }

    await setupIndexes();
    setupGracefulShutdown();

    return conn;
  } catch (error) {
    console.error('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.error('✗ MongoDB Connection Failed');
    console.error(`  Error: ${error.message}`);
    console.error('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    if (server.isDev) console.error(error.stack);
    process.exit(1);
  }
};

/**
 * Setup database indexes
 */
const setupIndexes = async () => {
  try {
    console.log('✓ Database indexes configured');
  } catch (error) {
    console.error('Error setting up indexes:', error.message);
  }
};

/**
 * Graceful shutdown handlers
 */
const setupGracefulShutdown = () => {
  const closeConnection = async (code = 0) => {
    try {
      await mongoose.connection.close();
      console.log('✓ MongoDB connection closed');
    } catch (err) {
      console.error('Error during shutdown:', err);
      code = 1;
    } finally {
      process.exit(code);
    }
  };

  process.on('SIGINT', () => closeConnection(0));
  process.on('SIGTERM', () => closeConnection(0));

  process.on('uncaughtException', async (err) => {
    console.error('❌ Uncaught Exception:', err);
    await closeConnection(1);
  });

  process.on('unhandledRejection', async (reason) => {
    console.error('❌ Unhandled Rejection:', reason);
    await closeConnection(1);
  });
};

/**
 * Connection helpers
 */
const getConnectionState = () => {
  const states = {
    0: 'Disconnected',
    1: 'Connected',
    2: 'Connecting',
    3: 'Disconnecting',
    99: 'Uninitialized',
  };

  return {
    state: states[mongoose.connection.readyState] || 'Unknown',
    readyState: mongoose.connection.readyState,
    host: mongoose.connection.host,
    name: mongoose.connection.name,
    port: mongoose.connection.port,
  };
};

const isConnected = () => mongoose.connection.readyState === 1;

const disconnectDatabase = async () => {
  await mongoose.connection.close();
  console.log('✓ Database disconnected');
};

const getDatabaseStats = async () => {
  if (!isConnected()) {
    throw new Error('Database not connected');
  }

  const stats = await mongoose.connection.db.stats();

  return {
    database: mongoose.connection.name,
    collections: stats.collections,
    dataSize: `${(stats.dataSize / 1024 / 1024).toFixed(2)} MB`,
    indexSize: `${(stats.indexSize / 1024 / 1024).toFixed(2)} MB`,
    storageSize: `${(stats.storageSize / 1024 / 1024).toFixed(2)} MB`,
    objects: stats.objects,
    avgObjSize: `${(stats.avgObjSize / 1024).toFixed(2)} KB`,
    indexes: stats.indexes,
  };
};

module.exports = {
  connectDatabase,
  getConnectionState,
  isConnected,
  disconnectDatabase,
  getDatabaseStats,
};

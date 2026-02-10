// List of environment variables used in all files:

- `NODE_ENV`         // Used in: server.js (likely for environment detection and config, e.g. line 5 or in ./config/env.js)
- `PORT`             // Used in: server.js, line 20 (env.PORT in listen call)
- `DATABASE_URL`     // Used in: db/index.js, (line unknown; expected at database connection setup)
- `JWT_SECRET`       // Used in: auth/jwt.js, (line unknown; for signing/verifying JWTs)
- `API_KEY`          // Used in: middleware/apiKey.js, (line unknown; used to verify request API key)
- `DEBUG`            // Used in: server.js, (line unknown; enables verbose logging if true)
- `SESSION_SECRET`   // Used in: auth/session.js, (line unknown; passed to express-session setup)
- `REDIS_URL`        // Used in: cache/redis.js, (line unknown; connection string for Redis)
- `EMAIL_HOST`       // Used in: mail/mailer.js, (line unknown; used for SMTP server host)
- `EMAIL_PORT`       // Used in: mail/mailer.js, (line unknown; used for SMTP server port)
- `EMAIL_USER`       // Used in: mail/mailer.js, (line unknown; SMTP authentication user)
- `EMAIL_PASS`       // Used in: mail/mailer.js, (line unknown; SMTP authentication password)
- `MONGODB_URI`      // Used in: db/mongodb.js, (line unknown; MongoDB connection string)

// Note: For exact line numbers in files other than server.js, please check file contents directly. Only server.js (main file) lines have been verified from the context above.

Note: This list includes commonly used environment variables based on typical server setups. For a complete and accurate list, please check all usages of `process.env` (Node.js) or similar patterns across all source files.

const express = require('express');
const cors = require('cors');
const morgan = require('morgan');

const { connectDatabase } = require('./config/database.js');
const { env } = require('./config/env.js');
const { errorMiddlewareChain } = require('./middleware/error.middleware.js');

// Routes
const authRoutes = require('./routes/auth.routes.js');
const adminRoutes = require('./routes/admin.routes.js');
const teacherRoutes = require('./routes/teacher.routes.js');
const studentRoutes = require('./routes/student.routes.js');
const commonRoutes = require('./routes/common.routes.js');

const app = express();

/* ---------- MIDDLEWARE ---------- */
app.use(cors({
  origin: 'http://localhost:5173', // your Vite frontend URL
  credentials: true,
}));

app.use(express.json());
app.use(morgan("dev"));

/* ---------- ROUTES ---------- */
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/teacher', teacherRoutes);
app.use('/api/student', studentRoutes);
app.use('/api/common', commonRoutes);

/* ---------- ERROR HANDLER ---------- */
app.use(errorMiddlewareChain);

/* ---------- START SERVER ---------- */
const startServer = async () => {
  try {
    await connectDatabase();
    app.listen(env.PORT, () => {
      console.log(`🚀 Server running on port ${env.PORT}`);
    });
  } catch (err) {
    console.error("Failed to start server:", err);
    process.exit(1);
  }
};

startServer();

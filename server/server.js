import http from 'http';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { Server as SocketIOServer } from 'socket.io';
import { env } from './config/env.js';
import { connectDB } from './config/db.js';
import { apiLimiter } from './middleware/rateLimitMiddleware.js';
import { errorHandler, notFoundHandler } from './middleware/errorMiddleware.js';
import authRoutes from './routes/authRoutes.js';
import roomRoutes from './routes/roomRoutes.js';
import projectRoutes from './routes/projectRoutes.js';
import executeRoutes from './routes/executeRoutes.js';
import userRoutes from './routes/userRoutes.js';
import { initializeSocket } from './sockets/socketHandler.js';

const app = express();
const server = http.createServer(app);

const allowedOrigins = [env.clientUrl, 'http://localhost:5173', 'http://127.0.0.1:5173'];

const corsOptions = {
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error('CORS origin not allowed'));
  },
  credentials: true,
};

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);
app.use(cors(corsOptions));
app.use(express.json({ limit: '512kb' }));
app.use(express.urlencoded({ extended: true, limit: '256kb' }));
app.use(cookieParser());
app.use('/api', apiLimiter);

const io = new SocketIOServer(server, {
  cors: corsOptions,
  pingTimeout: 20000,
  pingInterval: 10000,
});

app.set('io', io);
initializeSocket(io);

app.get('/api/health', (_req, res) => {
  res.status(200).json({
    success: true,
    service: 'CodeSync API',
    status: 'healthy',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/rooms', roomRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/execute', executeRoutes);
app.use('/api/users', userRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

async function startServer() {
  try {
    await connectDB();
    server.listen(env.port, () => {
      console.log(`[CodeSync Server] Listening on http://localhost:${env.port}`);
      console.log(`[CodeSync Server] Allowed client origin: ${env.clientUrl}`);
    });
  } catch (error) {
    console.error('[CodeSync Server] Startup aborted:', error.message);
    process.exit(1);
  }
}

startServer();

export { app, server, io };

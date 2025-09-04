import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import compression from 'compression';
import { createServer } from 'http';
import { Server } from 'socket.io';
import dotenv from 'dotenv';

// Import routes
import authRoutes from './routes/auth';
import facilityRoutes from './routes/facilities';
import solarSystemRoutes from './routes/solar-systems';
import paymentRoutes from './routes/payments';
import carbonCreditRoutes from './routes/carbon-credits';
import maintenanceRoutes from './routes/maintenance';

// Import middleware
import { errorHandler } from './middleware/errorHandler';
import { rateLimiterMiddleware } from './middleware/rateLimiter';


// Load environment variables
dotenv.config();

const app = express();
const server = createServer(app);
const io = new Server(server, {
  cors: {
    origin: process.env['CLIENT_URL'] || "http://localhost:3000",
    methods: ["GET", "POST"]
  }
});

// Middleware
app.use(helmet());
app.use(cors({
  origin: process.env['CLIENT_URL'] || "http://localhost:3000",
  credentials: true
}));
app.use(compression());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(morgan('combined'));

// Rate limiting
app.use(rateLimiterMiddleware);

// Health check endpoint
app.get('/health', (_req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env['NODE_ENV']
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/facilities', facilityRoutes);
app.use('/api/solar-systems', solarSystemRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/carbon-credits', carbonCreditRoutes);
app.use('/api/maintenance', maintenanceRoutes);

// WebSocket connection handling
io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);
  
  // Join facility room for real-time updates
  socket.on('join-facility', (facilityId: string) => {
    socket.join(`facility-${facilityId}`);
    console.log(`Client ${socket.id} joined facility ${facilityId}`);
  });

  // Handle energy data updates
  socket.on('energy-update', (data) => {
    socket.to(`facility-${data.facilityId}`).emit('energy_update', data);
  });

  // Handle temperature updates
  socket.on('temperature-update', (data) => {
    socket.to(`facility-${data.facilityId}`).emit('temperature_update', data);
  });

  // Handle alerts
  socket.on('alert', (data) => {
    socket.to(`facility-${data.facilityId}`).emit('alert', data);
  });

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

// Error handling middleware
app.use(errorHandler);

// 404 handler
app.use('*', (_req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found'
  });
});

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('SIGTERM received, shutting down gracefully');
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});

process.on('SIGINT', async () => {
  console.log('SIGINT received, shutting down gracefully');
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});

// Start server
const PORT = process.env['PORT'] || 5000;

server.listen(PORT, () => {
  console.log(`🚀 Ubuntu AfyaLink server running on port ${PORT}`);
  console.log(`📊 Environment: ${process.env['NODE_ENV']}`);
  console.log(`🔌 WebSocket server initialized`);
  console.log(`💾 Database: Supabase (${process.env['SUPABASE_URL'] ? 'Connected' : 'Not configured'})`);
});

export default app;


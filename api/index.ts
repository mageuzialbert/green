import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import dotenv from 'dotenv';

// Import routes
import authRoutes from '../src/server/routes/auth';
import facilityRoutes from '../src/server/routes/facilities';
import solarSystemRoutes from '../src/server/routes/solar-systems';
import paymentRoutes from '../src/server/routes/payments';
import carbonCreditRoutes from '../src/server/routes/carbon-credits';
import maintenanceRoutes from '../src/server/routes/maintenance';

// Import middleware
import { errorHandler } from '../src/server/middleware/errorHandler';
import { rateLimiterMiddleware } from '../src/server/middleware/rateLimiter';

// Load environment variables
dotenv.config();

const app = express();

// Middleware
app.use(helmet());
app.use(cors({
  origin: process.env.CLIENT_URL || "http://localhost:3000",
  credentials: true
}));
app.use(compression());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Rate limiting
app.use(rateLimiterMiddleware);

// Health check endpoint
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/facilities', facilityRoutes);
app.use('/api/solar-systems', solarSystemRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/carbon-credits', carbonCreditRoutes);
app.use('/api/maintenance', maintenanceRoutes);

// Error handling middleware
app.use(errorHandler);

// 404 handler
app.use('*', (_req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found'
  });
});

export default app;

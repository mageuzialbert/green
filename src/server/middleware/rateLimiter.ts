import { Request, Response, NextFunction } from 'express';
import { RateLimiterMemory } from 'rate-limiter-flexible';

// Rate limiter configuration
const rateLimiter = new RateLimiterMemory({
  points: parseInt(process.env['RATE_LIMIT_MAX_REQUESTS'] || '100'), // Number of requests
  duration: parseInt(process.env['RATE_LIMIT_WINDOW_MS'] || '900000'), // Time window in milliseconds (15 minutes)
  blockDuration: 60 * 60, // Block duration in seconds (1 hour)
});

// Rate limiter middleware
export const rateLimiterMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const key = req.user?.userId || req.ip || 'anonymous';
    await rateLimiter.consume(key);
    next();
  } catch (rejRes: any) {
    const secs = Math.round(rejRes.msBeforeNext / 1000) || 1;
    
    res.set('Retry-After', String(secs));
    res.status(429).json({
      success: false,
      message: 'Too many requests',
      error: `Rate limit exceeded. Try again in ${secs} seconds.`,
      retryAfter: secs
    });
  }
};

// Stricter rate limiter for authentication endpoints
const authRateLimiter = new RateLimiterMemory({
  points: 5, // 5 attempts
  duration: 15 * 60, // 15 minutes
  blockDuration: 60 * 60, // 1 hour block
});

export const authRateLimiterMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const key = req.ip || 'anonymous';
    await authRateLimiter.consume(key);
    next();
  } catch (rejRes: any) {
    const secs = Math.round(rejRes.msBeforeNext / 1000) || 1;
    
    res.set('Retry-After', String(secs));
    res.status(429).json({
      success: false,
      message: 'Too many authentication attempts',
      error: `Too many failed attempts. Try again in ${secs} seconds.`,
      retryAfter: secs
    });
  }
};

// Rate limiter for file uploads
const uploadRateLimiter = new RateLimiterMemory({
  points: 10, // 10 uploads
  duration: 60 * 60, // 1 hour
  blockDuration: 60 * 60, // 1 hour block
});

export const uploadRateLimiterMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const key = req.user?.userId || req.ip || 'anonymous';
    await uploadRateLimiter.consume(key);
    next();
  } catch (rejRes: any) {
    const secs = Math.round(rejRes.msBeforeNext / 1000) || 1;
    
    res.set('Retry-After', String(secs));
    res.status(429).json({
      success: false,
      message: 'Upload rate limit exceeded',
      error: `Too many uploads. Try again in ${secs} seconds.`,
      retryAfter: secs
    });
  }
};

// Rate limiter for WebSocket connections
const wsRateLimiter = new RateLimiterMemory({
  points: 10, // 10 connections
  duration: 60, // 1 minute
  blockDuration: 60 * 5, // 5 minutes block
});

export const wsRateLimiterMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const key = req.ip || 'anonymous';
    await wsRateLimiter.consume(key);
    next();
  } catch (rejRes: any) {
    const secs = Math.round(rejRes.msBeforeNext / 1000) || 1;
    
    res.set('Retry-After', String(secs));
    res.status(429).json({
      success: false,
      message: 'WebSocket rate limit exceeded',
      error: `Too many WebSocket connections. Try again in ${secs} seconds.`,
      retryAfter: secs
    });
  }
};

// Rate limiter for API endpoints
const apiRateLimiter = new RateLimiterMemory({
  points: parseInt(process.env['API_RATE_LIMIT_MAX_REQUESTS'] || '1000'), // 1000 requests
  duration: parseInt(process.env['API_RATE_LIMIT_WINDOW_MS'] || '3600000'), // 1 hour
  blockDuration: 60 * 60, // 1 hour block
});

export const apiRateLimiterMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const key = req.user?.userId || req.ip || 'anonymous';
    await apiRateLimiter.consume(key);
    next();
  } catch (rejRes: any) {
    const secs = Math.round(rejRes.msBeforeNext / 1000) || 1;
    
    res.set('Retry-After', String(secs));
    res.status(429).json({
      success: false,
      message: 'API rate limit exceeded',
      error: `Too many API requests. Try again in ${secs} seconds.`,
      retryAfter: secs
    });
  }
};

// Rate limiter for admin endpoints
const adminRateLimiter = new RateLimiterMemory({
  points: parseInt(process.env['ADMIN_RATE_LIMIT_MAX_REQUESTS'] || '500'), // 500 requests
  duration: parseInt(process.env['ADMIN_RATE_LIMIT_WINDOW_MS'] || '3600000'), // 1 hour
  blockDuration: 60 * 60, // 1 hour block
});

export const adminRateLimiterMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const key = req.user?.userId || req.ip || 'anonymous';
    await adminRateLimiter.consume(key);
    next();
  } catch (rejRes: any) {
    const secs = Math.round(rejRes.msBeforeNext / 1000) || 1;
    
    res.set('Retry-After', String(secs));
    res.status(429).json({
      success: false,
      message: 'Admin rate limit exceeded',
      error: `Too many admin requests. Try again in ${secs} seconds.`,
      retryAfter: secs
    });
  }
};

// Export the main rate limiter for backward compatibility
export { rateLimiterMiddleware as rateLimiter };

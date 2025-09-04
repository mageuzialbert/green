import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { supabase } from '../../config/supabase';
import { JwtPayload, UserRole } from '../../types';

// Extend Request interface to include user
declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload;
    }
  }
}

export const authenticateToken = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
      res.status(401).json({
        success: false,
        message: 'Access token required'
      });
      return;
    }

    const decoded = jwt.verify(token, process.env['JWT_SECRET']!) as JwtPayload;
    
    // Verify user still exists and is active using Supabase
    const { data: user, error } = await supabase
      .from('users')
      .select(`
        id,
        email,
        role,
        isActive,
        facilityId
      `)
      .eq('id', decoded.userId)
      .eq('isActive', true)
      .single();

    if (error || !user) {
      res.status(401).json({
        success: false,
        message: 'User not found or inactive'
      });
      return;
    }

    // Add user info to request
    req.user = {
      userId: user.id,
      email: user.email,
      role: user.role as UserRole,
      facilityIds: user.facilityId ? [user.facilityId] : []
    };

    next();
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      res.status(401).json({
        success: false,
        message: 'Invalid token'
      });
    } else if (error instanceof jwt.TokenExpiredError) {
      res.status(401).json({
        success: false,
        message: 'Token expired'
      });
    } else {
      res.status(500).json({
        success: false,
        message: 'Authentication error'
      });
    }
  }
};

// Role-based access control middleware
export const requireRole = (roles: UserRole[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
      return;
    }

    if (!roles.includes(req.user.role)) {
      res.status(403).json({
        success: false,
        message: 'Insufficient permissions'
      });
      return;
    }

    next();
  };
};

// Facility access control middleware
export const requireFacilityAccess = (facilityIdParam: string = 'facilityId') => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
      return;
    }

    const facilityId = req.params[facilityIdParam] || req.body[facilityIdParam];
    
    if (!facilityId) {
      res.status(400).json({
        success: false,
        message: 'Facility ID required'
      });
      return;
    }

    // Super admins and admins can access all facilities
    if (req.user.role === UserRole.SUPER_ADMIN || req.user.role === UserRole.ADMIN) {
      next();
      return;
    }

    // Check if user has access to this facility
    if (!req.user.facilityIds?.includes(facilityId)) {
      res.status(403).json({
        success: false,
        message: 'Access to this facility not allowed'
      });
      return;
    }

    next();
  };
};

// Optional authentication middleware (for public routes that can optionally use auth)
export const optionalAuth = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1];

    if (token) {
      const decoded = jwt.verify(token, process.env['JWT_SECRET']!) as JwtPayload;
      
      const { data: user, error } = await supabase
        .from('users')
        .select(`
          id,
          email,
          role,
          isActive,
          facilityId
        `)
        .eq('id', decoded.userId)
        .eq('isActive', true)
        .single();

      if (user && !error) {
        req.user = {
          userId: user.id,
          email: user.email,
          role: user.role as UserRole,
          facilityIds: user.facilityId ? [user.facilityId] : []
        };
      }
    }

    next();
  } catch (error) {
    // Continue without authentication for optional auth
    next();
  }
};

// Refresh token middleware
export const authenticateRefreshToken = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      res.status(400).json({
        success: false,
        message: 'Refresh token required'
      });
      return;
    }

    const decoded = jwt.verify(refreshToken, process.env['JWT_REFRESH_SECRET'] || process.env['JWT_SECRET']!) as JwtPayload;
    
    req.user = decoded;
    next();
  } catch (error) {
    res.status(401).json({
      success: false,
      message: 'Invalid refresh token'
    });
  }
};


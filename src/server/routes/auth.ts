import { Router } from 'express';
import { authenticateToken } from '../middleware/auth';
import { validateRequest } from '../middleware/validation';
import { supabase, supabaseAdmin, TABLES } from '../../config/supabase';
import { rateLimiter } from '../middleware/rateLimiter';
import Joi from 'joi';


const router = Router();

// Validation schemas
const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().min(6).required(),
});

const registerSchema = Joi.object({
  firstName: Joi.string().min(2).max(50).required(),
  lastName: Joi.string().min(2).max(50).required(),
  email: Joi.string().email().required(),
  phone: Joi.string().pattern(/^\+?[1-9]\d{1,14}$/).optional(),
  role: Joi.string().valid('ADMIN', 'FACILITY_MANAGER', 'TECHNICIAN', 'VIEWER').default('VIEWER'),
  password: Joi.string().min(8).required(),
  confirmPassword: Joi.string().valid(Joi.ref('password')).required(),
  facilityId: Joi.string().uuid().optional(),
});

const updateProfileSchema = Joi.object({
  firstName: Joi.string().min(2).max(50).optional(),
  lastName: Joi.string().min(2).max(50).optional(),
  phone: Joi.string().pattern(/^\+?[1-9]\d{1,14}$/).optional(),
  avatar: Joi.string().uri().optional(),
  preferences: Joi.object().optional(),
});

const changePasswordSchema = Joi.object({
  currentPassword: Joi.string().required(),
  newPassword: Joi.string().min(8).required(),
  confirmNewPassword: Joi.string().valid(Joi.ref('newPassword')).required(),
});

const resetPasswordSchema = Joi.object({
  email: Joi.string().email().required(),
});

const resetPasswordConfirmSchema = Joi.object({
  token: Joi.string().required(),
  newPassword: Joi.string().min(8).required(),
  confirmNewPassword: Joi.string().valid(Joi.ref('newPassword')).required(),
});

// User registration
router.post('/register', rateLimiter, validateRequest(registerSchema), async (req, res) => {
  try {
    const { firstName, lastName, email, phone, role, password, facilityId } = req.body;

    // Check if user already exists
    const { data: existingUser } = await supabase
      .from(TABLES.USERS)
      .select('id')
      .eq('email', email)
      .single();

    if (existingUser) {
      return res.status(400).json({
        success: false,
        error: 'User with this email already exists',
      });
    }

    // Verify facility exists if facilityId is provided
    if (facilityId) {
      const { data: facility } = await supabase
        .from(TABLES.FACILITIES)
        .select('id')
        .eq('id', facilityId)
        .single();

      if (!facility) {
        return res.status(400).json({
          success: false,
          error: 'Facility not found',
        });
      }
    }

    // Create user in Supabase Auth
    const { data: authUser, error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          firstName,
          lastName,
          role,
        },
      },
    });

    if (authError) throw authError;

    if (!authUser.user) {
      return res.status(400).json({
        success: false,
        error: 'Failed to create user account',
      });
    }

    // Create user profile in database
    const { data: userProfile, error: profileError } = await supabase
      .from(TABLES.USERS)
      .insert({
        id: authUser.user.id,
        firstName,
        lastName,
        email,
        phone,
        role,
        facilityId,
        isActive: true,
        createdBy: authUser.user.id,
        updatedBy: authUser.user.id,
      })
      .select()
      .single();

    if (profileError) throw profileError;

    // Create audit log
    await supabaseAdmin.from('audit_logs').insert({
      action: 'USER_REGISTRATION',
      table: TABLES.USERS,
      recordId: userProfile.id,
      userId: userProfile.id,
      details: { firstName, lastName, email, role, facilityId },
    });

    return res.status(201).json({
      success: true,
      data: {
        user: userProfile,
        message: 'User registered successfully. Please check your email for verification.',
      },
    });
  } catch (error: any) {
    console.error('Error during user registration:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to register user',
      details: error.message,
    });
  }
});

// User login
router.post('/login', rateLimiter, validateRequest(loginSchema), async (req, res) => {
  try {
    const { email, password } = req.body;

    // Authenticate user with Supabase
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (authError) {
      return res.status(401).json({
        success: false,
        error: 'Invalid email or password',
      });
    }

    if (!authData.user) {
      return res.status(401).json({
        success: false,
        error: 'Authentication failed',
      });
    }

    // Get user profile
    const { data: userProfile, error: profileError } = await supabase
      .from(TABLES.USERS)
      .select(`
        *,
        facility:facilities!users_facilityId_fkey(
          id, name, type, city, country
        )
      `)
      .eq('id', authData.user.id)
      .eq('isActive', true)
      .single();

    if (profileError || !userProfile) {
      return res.status(401).json({
        success: false,
        error: 'User profile not found or inactive',
      });
    }

    // Create audit log
    await supabaseAdmin.from('audit_logs').insert({
      action: 'USER_LOGIN',
      table: TABLES.USERS,
      recordId: userProfile.id,
      userId: userProfile.id,
      details: { email, timestamp: new Date().toISOString() },
    });

    return res.json({
      success: true,
      message: 'Email verification sent',
    });
  } catch (error: any) {
    console.error('Error during user login:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to authenticate user',
      details: error.message,
    });
  }
});

// User logout
router.post('/logout', authenticateToken, rateLimiter, async (req, res) => {
  try {
    const userId = (req as any).user.id;

    // Sign out from Supabase
    const { error: authError } = await supabase.auth.signOut();

    if (authError) {
      console.error('Supabase logout error:', authError);
    }

    // Create audit log
    await supabaseAdmin.from('audit_logs').insert({
      action: 'USER_LOGOUT',
      table: TABLES.USERS,
      recordId: userId,
      userId,
      details: { timestamp: new Date().toISOString() },
    });

    return res.json({
      success: true,
      message: 'Email verification sent',
    });
  } catch (error: any) {
    console.error('Error during user logout:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to logout user',
      details: error.message,
    });
  }
});

// Get current user profile
router.get('/profile', authenticateToken, rateLimiter, async (req, res) => {
  try {
    const userId = (req as any).user.id;

    const { data: userProfile, error } = await supabase
      .from(TABLES.USERS)
      .select(`
        *,
        facility:facilities!users_facilityId_fkey(
          id, name, type, city, country
        )
      `)
      .eq('id', userId)
      .eq('isActive', true)
      .single();

    if (error) throw error;
    if (!userProfile) {
      return res.status(404).json({
        success: false,
        error: 'User profile not found',
      });
    }

    return res.json({
      success: true,
      message: 'Email verification sent',
    });
  } catch (error: any) {
    console.error('Error fetching user profile:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to fetch user profile',
      details: error.message,
    });
  }
});

// Update user profile
router.put('/profile', authenticateToken, rateLimiter, validateRequest(updateProfileSchema), async (req, res) => {
  try {
    const userId = (req as any).user.id;
    const updateData = req.body;

    const { data: userProfile, error } = await supabase
      .from(TABLES.USERS)
      .update({
        ...updateData,
        updatedBy: userId,
        updatedAt: new Date().toISOString(),
      })
      .eq('id', userId)
      .select()
      .single();

    if (error) throw error;

    // Create audit log
    await supabaseAdmin.from('audit_logs').insert({
      action: 'PROFILE_UPDATE',
      table: TABLES.USERS,
      recordId: userId,
      userId,
      details: { updateData },
    });

    return res.json({
      success: true,
      message: 'Email verification sent',
    });
  } catch (error: any) {
    console.error('Error updating user profile:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to update user profile',
      details: error.message,
    });
  }
});

// Change password
router.post('/change-password', authenticateToken, rateLimiter, validateRequest(changePasswordSchema), async (req, res) => {
  try {
    const userId = (req as any).user.id;
    const { currentPassword, newPassword } = req.body;

    // Get current user to verify current password
    const { data: currentUser, error: fetchError } = await supabase
      .from(TABLES.USERS)
      .select('email')
      .eq('id', userId)
      .single();

    if (fetchError) throw fetchError;

    // Verify current password with Supabase
    const { error: verifyError } = await supabase.auth.signInWithPassword({
      email: currentUser.email,
      password: currentPassword,
    });

    if (verifyError) {
      return res.status(400).json({
        success: false,
        error: 'Current password is incorrect',
      });
    }

    // Update password in Supabase
    const { error: updateError } = await supabase.auth.updateUser({
      password: newPassword,
    });

    if (updateError) throw updateError;

    // Create audit log
    await supabaseAdmin.from('audit_logs').insert({
      action: 'PASSWORD_CHANGE',
      table: TABLES.USERS,
      recordId: userId,
      userId,
      details: { timestamp: new Date().toISOString() },
    });

    return res.json({
      success: true,
      message: 'Email verification sent',
    });
  } catch (error: any) {
    console.error('Error changing password:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to change password',
      details: error.message,
    });
  }
});

// Request password reset
router.post('/forgot-password', rateLimiter, validateRequest(resetPasswordSchema), async (req, res) => {
  try {
    const { email } = req.body;

    // Check if user exists
    const { data: user } = await supabase
      .from(TABLES.USERS)
      .select('id')
      .eq('email', email)
      .eq('isActive', true)
      .single();

    if (!user) {
      // Don't reveal if user exists or not for security
      return res.json({
      success: true,
      message: 'Email verification sent',
    });
    }

    // Send password reset email via Supabase
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${process.env['CLIENT_URL']}/reset-password`,
    });

    if (resetError) throw resetError;

    // Create audit log
    await supabaseAdmin.from('audit_logs').insert({
      action: 'PASSWORD_RESET_REQUEST',
      table: TABLES.USERS,
      recordId: user.id,
      userId: user.id,
      details: { email, timestamp: new Date().toISOString() },
    });

    return res.json({
      success: true,
      message: 'Email verification sent',
    });
  } catch (error: any) {
    console.error('Error requesting password reset:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to process password reset request',
      details: error.message,
    });
  }
});

// Confirm password reset
router.post('/reset-password', rateLimiter, validateRequest(resetPasswordConfirmSchema), async (req, res) => {
  try {
    const { newPassword } = req.body;

    // Reset password with Supabase
    const { error: resetError } = await supabase.auth.updateUser({
      password: newPassword,
    });

    if (resetError) throw resetError;

    return res.json({
      success: true,
      message: 'Email verification sent',
    });
  } catch (error: any) {
    console.error('Error resetting password:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to reset password',
      details: error.message,
    });
  }
});

// Refresh access token
router.post('/refresh', rateLimiter, async (req, res) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.status(400).json({
        success: false,
        error: 'Refresh token is required',
      });
    }

    // Refresh session with Supabase
    const { data: sessionData, error: refreshError } = await supabase.auth.refreshSession({
      refresh_token: refreshToken,
    });

    if (refreshError) throw refreshError;

    if (!sessionData.session) {
      return res.status(401).json({
        success: false,
        error: 'Invalid refresh token',
      });
    }

    return res.json({
      success: true,
      message: 'Email verification sent',
    });
  } catch (error: any) {
    console.error('Error refreshing token:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to refresh token',
      details: error.message,
    });
  }
});

// Verify email
router.post('/verify-email', rateLimiter, async (req, res) => {
  try {
    const { token } = req.body;

    if (!token) {
      return res.status(400).json({
        success: false,
        error: 'Verification token is required',
      });
    }

    // Verify email with Supabase
    const { error: verifyError } = await supabase.auth.verifyOtp({
      token_hash: token,
      type: 'email',
    });

    if (verifyError) throw verifyError;

    return res.json({
      success: true,
      message: 'Email verification sent',
    });
  } catch (error: any) {
    console.error('Error verifying email:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to verify email',
      details: error.message,
    });
  }
});

// Get user by ID (admin only)
router.get('/users/:id', authenticateToken, rateLimiter, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = (req as any).user.id;

    // Check if user is admin
    const { data: currentUser } = await supabase
      .from(TABLES.USERS)
      .select('role')
      .eq('id', userId)
      .single();

    if (currentUser?.role !== 'ADMIN') {
      return res.status(403).json({
        success: false,
        error: 'Insufficient permissions to view user details',
      });
    }

    const { data: userProfile, error } = await supabase
      .from(TABLES.USERS)
      .select(`
        *,
        facility:facilities!users_facilityId_fkey(
          id, name, type, city, country
        )
      `)
      .eq('id', id)
      .eq('isActive', true)
      .single();

    if (error) throw error;
    if (!userProfile) {
      return res.status(404).json({
        success: false,
        error: 'User not found',
      });
    }

    return res.json({
      success: true,
      message: 'Email verification sent',
    });
  } catch (error: any) {
    console.error('Error fetching user:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch user',
      details: error.message,
    });
  }
});

// Update user role (admin only)
router.patch('/users/:id/role', authenticateToken, rateLimiter, async (req, res) => {
  try {
    const { id } = req.params;
    const { role } = req.body;
    const userId = (req as any).user.id;

    if (!['ADMIN', 'FACILITY_MANAGER', 'TECHNICIAN', 'VIEWER'].includes(role)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid role value',
      });
    }

    // Check if user is admin
    const { data: currentUser } = await supabase
      .from(TABLES.USERS)
      .select('role')
      .eq('id', userId)
      .single();

    if (currentUser?.role !== 'ADMIN') {
      return res.status(403).json({
        success: false,
        error: 'Insufficient permissions to update user roles',
      });
    }

    const { data: userProfile, error } = await supabase
      .from(TABLES.USERS)
      .update({
        role,
        updatedBy: userId,
        updatedAt: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    // Create audit log
    await supabaseAdmin.from('audit_logs').insert({
      action: 'ROLE_UPDATE',
      table: TABLES.USERS,
      recordId: id,
      userId,
      details: { role },
    });

    return res.json({
      success: true,
      message: 'Email verification sent',
    });
  } catch (error: any) {
    console.error('Error updating user role:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update user role',
      details: error.message,
    });
  }
});

// Deactivate user (admin only)
router.patch('/users/:id/deactivate', authenticateToken, rateLimiter, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = (req as any).user.id;

    // Check if user is admin
    const { data: currentUser } = await supabase
      .from(TABLES.USERS)
      .select('role')
      .eq('id', userId)
      .single();

    if (currentUser?.role !== 'ADMIN') {
      return res.status(403).json({
        success: false,
        error: 'Insufficient permissions to deactivate users',
      });
    }

    // Prevent self-deactivation
    if (id === userId) {
      return res.status(400).json({
        success: false,
        error: 'Cannot deactivate your own account',
      });
    }

    const { error } = await supabase
      .from(TABLES.USERS)
      .update({
        isActive: false,
        updatedBy: userId,
        updatedAt: new Date().toISOString(),
      })
      .eq('id', id);

    if (error) throw error;

    // Create audit log
    await supabaseAdmin.from('audit_logs').insert({
      action: 'USER_DEACTIVATION',
      table: TABLES.USERS,
      recordId: id,
      userId,
      details: { deactivated: true },
    });

    return res.json({
      success: true,
      message: 'Email verification sent',
    });
  } catch (error: any) {
    console.error('Error deactivating user:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to deactivate user',
      details: error.message,
    });
  }
});

export default router;

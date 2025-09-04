import { Router } from 'express';
import { authenticateToken } from '../middleware/auth';
import { validateRequest } from '../middleware/validation';
import { supabase, supabaseAdmin, TABLES } from '../../config/supabase';
import { rateLimiter } from '../middleware/rateLimiter';
import Joi from 'joi';

const router = Router();

// Validation schemas
const paymentSchema = Joi.object({
  facilityId: Joi.string().uuid().required(),
  amount: Joi.number().positive().max(1000000).required(),
  currency: Joi.string().valid('USD', 'KES', 'EUR', 'GBP').default('USD'),
  method: Joi.string().valid('M_PESA', 'BANK_TRANSFER', 'CARD', 'CASH').required(),
  description: Joi.string().min(5).max(200).required(),
  dueDate: Joi.date().iso().optional(),
  category: Joi.string().valid('INSTALLATION', 'MAINTENANCE', 'SUBSCRIPTION', 'CARBON_CREDIT', 'OTHER').optional(),
  referenceNumber: Joi.string().max(50).optional(),
});

const updatePaymentSchema = paymentSchema.fork(['facilityId'], (schema) => schema.optional());

const mpesaPaymentSchema = Joi.object({
  facilityId: Joi.string().uuid().required(),
  amount: Joi.number().positive().max(1000000).required(),
  phoneNumber: Joi.string().pattern(/^254[0-9]{9}$/).required(), // Kenyan format
  description: Joi.string().min(5).max(200).required(),
  category: Joi.string().valid('INSTALLATION', 'MAINTENANCE', 'SUBSCRIPTION', 'CARBON_CREDIT', 'OTHER').optional(),
});

const bankTransferSchema = Joi.object({
  facilityId: Joi.string().uuid().required(),
  amount: Joi.number().positive().max(1000000).required(),
  currency: Joi.string().valid('USD', 'KES', 'EUR', 'GBP').default('USD'),
  bankName: Joi.string().min(2).max(100).required(),
  accountNumber: Joi.string().min(5).max(50).required(),
  accountName: Joi.string().min(2).max(100).required(),
  description: Joi.string().min(5).max(200).required(),
  category: Joi.string().valid('INSTALLATION', 'MAINTENANCE', 'SUBSCRIPTION', 'CARBON_CREDIT', 'OTHER').optional(),
});

// Get all payments with pagination and filtering
router.get('/', authenticateToken, rateLimiter, async (req, res) => {
  try {
    const { page = 1, limit = 10, facilityId, status, method, startDate, endDate, search } = req.query;
    const offset = (Number(page) - 1) * Number(limit);

    let query = supabase
      .from(TABLES.PAYMENTS)
      .select(`
        *,
        facility:facilities!payments_facilityId_fkey(
          id, name, type, city, country
        )
      `)
      .eq('isActive', true);

    // Apply filters
    if (facilityId) query = query.eq('facilityId', facilityId);
    if (status) query = query.eq('status', status);
    if (method) query = query.eq('method', method);
    if (startDate) query = query.gte('createdAt', startDate);
    if (endDate) query = query.lte('createdAt', endDate);
    if (search) {
      query = query.or(`description.ilike.%${search}%,referenceNumber.ilike.%${search}%`);
    }

    // Get total count for pagination
    const { count } = await supabase
      .from(TABLES.PAYMENTS)
      .select('*', { count: 'exact', head: true })
      .eq('isActive', true);

    // Get paginated results
    const { data: payments, error } = await query
      .range(offset, offset + Number(limit) - 1)
      .order('createdAt', { ascending: false });

    if (error) throw error;

    return res.json({
      success: true,
      data: payments,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total: count || 0,
        totalPages: Math.ceil((count || 0) / Number(limit)),
      },
    });
  } catch (error: any) {
    console.error('Error fetching payments:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to fetch payments',
      details: error.message,
    });
  }
});

// Get payment by ID
router.get('/:id', authenticateToken, rateLimiter, async (req, res) => {
  try {
    const { id } = req.params;

    const { data: payment, error } = await supabase
      .from(TABLES.PAYMENTS)
      .select(`
        *,
        facility:facilities!payments_facilityId_fkey(*)
      `)
      .eq('id', id)
      .eq('isActive', true)
      .single();

    if (error) throw error;
    if (!payment) {
      return res.status(404).json({
        success: false,
        error: 'Payment not found',
      });
    }

    return res.json({
      success: true,
      data: payment,
    });
  } catch (error: any) {
    console.error('Error fetching payment:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to fetch payment',
      details: error.message,
    });
  }
});

// Create new payment
router.post('/', authenticateToken, rateLimiter, validateRequest(paymentSchema), async (req, res) => {
  try {
    const paymentData = req.body;
    const userId = (req as any).user.id;

    // Check if user has permission to create payments
    const { data: user } = await supabase
      .from(TABLES.USERS)
      .select('role')
      .eq('id', userId)
      .single();

    if (user?.role !== 'ADMIN' && user?.role !== 'FACILITY_MANAGER') {
      return res.status(403).json({
        success: false,
        error: 'Insufficient permissions to create payments',
      });
    }

    // Verify facility exists and user has access
    const { data: facility } = await supabase
      .from(TABLES.FACILITIES)
      .select('managerId')
      .eq('id', paymentData.facilityId)
      .single();

    if (!facility) {
      return res.status(404).json({
        success: false,
        error: 'Facility not found',
      });
    }

    if (user?.role !== 'ADMIN' && facility.managerId !== userId) {
      return res.status(403).json({
        success: false,
        error: 'Insufficient permissions to create payment for this facility',
      });
    }

    const { data: payment, error } = await supabase
      .from(TABLES.PAYMENTS)
      .insert({
        ...paymentData,
        status: 'PENDING',
        createdBy: userId,
        updatedBy: userId,
      })
      .select()
      .single();

    if (error) throw error;

    // Create audit log
    await supabaseAdmin.from('audit_logs').insert({
      action: 'CREATE',
      table: TABLES.PAYMENTS,
      recordId: payment.id,
      userId,
      details: { paymentData },
    });

    res.status(201).json({
      success: true,
      data: payment,
      message: 'Payment created successfully',
    });
  } catch (error: any) {
    console.error('Error creating payment:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to create payment',
      details: error.message,
    });
  }
});

// Process M-PESA payment
router.post('/mpesa', authenticateToken, rateLimiter, validateRequest(mpesaPaymentSchema), async (req, res) => {
  try {
    const { facilityId, amount, phoneNumber, description, category } = req.body;
    const userId = (req as any).user.id;

    // Check permissions
    const { data: user } = await supabase
      .from(TABLES.USERS)
      .select('role')
      .eq('id', userId)
      .single();

    if (user?.role !== 'ADMIN' && user?.role !== 'FACILITY_MANAGER') {
      return res.status(403).json({
        success: false,
        error: 'Insufficient permissions to process M-PESA payments',
      });
    }

    // Verify facility exists
    const { data: facility } = await supabase
      .from(TABLES.FACILITIES)
      .select('managerId')
      .eq('id', facilityId)
      .single();

    if (!facility) {
      return res.status(404).json({
        success: false,
        error: 'Facility not found',
      });
    }

    // Generate M-PESA transaction reference
    const transactionId = `MPESA_${Date.now()}_${Math.random().toString(36).substr(2, 9).toUpperCase()}`;

    // Create payment record
    const { data: payment, error } = await supabase
      .from(TABLES.PAYMENTS)
      .insert({
        facilityId,
        amount,
        currency: 'KES',
        method: 'M_PESA',
        description,
        category,
        transactionId,
        status: 'PENDING',
        createdBy: userId,
        updatedBy: userId,
      })
      .select()
      .single();

    if (error) throw error;

    // Simulate M-PESA processing (in real app, integrate with M-PESA API)
    // For now, we'll simulate a successful payment after a delay
    setTimeout(async () => {
      try {
        await supabase
          .from(TABLES.PAYMENTS)
          .update({
            status: 'COMPLETED',
            paidAt: new Date().toISOString(),
            updatedBy: userId,
            updatedAt: new Date().toISOString(),
          })
          .eq('id', payment.id);

        // Create audit log
        await supabaseAdmin.from('audit_logs').insert({
          action: 'MPESA_PAYMENT_COMPLETED',
          table: TABLES.PAYMENTS,
          recordId: payment.id,
          userId,
          details: { transactionId, phoneNumber, amount },
        });

        console.log(`M-PESA payment completed for transaction: ${transactionId}`);
      } catch (updateError) {
        console.error('Error updating M-PESA payment status:', updateError);
      }
    }, 5000); // Simulate 5-second processing time

    res.status(201).json({
      success: true,
      data: {
        ...payment,
        transactionId,
        message: 'M-PESA payment initiated. Processing...',
      },
      message: 'M-PESA payment initiated successfully',
    });
  } catch (error: any) {
    console.error('Error processing M-PESA payment:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to process M-PESA payment',
      details: error.message,
    });
  }
});

// Process bank transfer payment
router.post('/bank-transfer', authenticateToken, rateLimiter, validateRequest(bankTransferSchema), async (req, res) => {
  try {
    const { facilityId, amount, currency, bankName, accountNumber, accountName, description, category } = req.body;
    const userId = (req as any).user.id;

    // Check permissions
    const { data: user } = await supabase
      .from(TABLES.USERS)
      .select('role')
      .eq('id', userId)
      .single();

    if (user?.role !== 'ADMIN' && user?.role !== 'FACILITY_MANAGER') {
      return res.status(403).json({
        success: false,
        error: 'Insufficient permissions to process bank transfers',
      });
    }

    // Verify facility exists
    const { data: facility } = await supabase
      .from(TABLES.FACILITIES)
      .select('managerId')
      .eq('id', facilityId)
      .single();

    if (!facility) {
      return res.status(404).json({
        success: false,
        error: 'Facility not found',
      });
    }

    // Generate bank transfer reference
    const referenceNumber = `BANK_${Date.now()}_${Math.random().toString(36).substr(2, 9).toUpperCase()}`;

    // Create payment record
    const { data: payment, error } = await supabase
      .from(TABLES.PAYMENTS)
      .insert({
        facilityId,
        amount,
        currency,
        method: 'BANK_TRANSFER',
        description,
        category,
        referenceNumber,
        status: 'PENDING',
        createdBy: userId,
        updatedBy: userId,
      })
      .select()
      .single();

    if (error) throw error;

    res.status(201).json({
      success: true,
      data: {
        ...payment,
        referenceNumber,
        bankDetails: {
          bankName,
          accountNumber,
          accountName,
        },
        message: 'Bank transfer payment created. Please complete the transfer using the provided details.',
      },
      message: 'Bank transfer payment created successfully',
    });
  } catch (error: any) {
    console.error('Error processing bank transfer payment:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to process bank transfer payment',
      details: error.message,
    });
  }
});

// Update payment status
router.patch('/:id/status', authenticateToken, rateLimiter, async (req, res) => {
  try {
    const { id } = req.params;
    const { status, notes } = req.body;
    const userId = (req as any).user.id;

    if (!['PENDING', 'COMPLETED', 'FAILED', 'CANCELLED'].includes(status)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid status value',
      });
    }

    // Check permissions
    const { data: user } = await supabase
      .from(TABLES.USERS)
      .select('role')
      .eq('id', userId)
      .single();

    if (user?.role !== 'ADMIN' && user?.role !== 'FACILITY_MANAGER') {
      return res.status(403).json({
        success: false,
        error: 'Insufficient permissions to update payment status',
      });
    }

    const updateData: any = {
      status,
      updatedBy: userId,
      updatedAt: new Date().toISOString(),
    };

    if (status === 'COMPLETED') {
      updateData.paidAt = new Date().toISOString();
    }

    if (notes) {
      updateData.notes = notes;
    }

    const { data: payment, error } = await supabase
      .from(TABLES.PAYMENTS)
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    // Create audit log
    await supabaseAdmin.from('audit_logs').insert({
      action: 'STATUS_UPDATE',
      table: TABLES.PAYMENTS,
      recordId: id,
      userId,
      details: { status, notes },
    });

    return res.json({
      success: true,
      data: payment,
      message: 'Payment status updated successfully',
    });
  } catch (error: any) {
    console.error('Error updating payment status:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update payment status',
      details: error.message,
    });
  }
});

// Update payment
router.put('/:id', authenticateToken, rateLimiter, validateRequest(updatePaymentSchema), async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;
    const userId = (req as any).user.id;

    // Check if payment exists and user has permission
    const { data: existingPayment } = await supabase
      .from(TABLES.PAYMENTS)
      .select('facilityId, status')
      .eq('id', id)
      .single();

    if (!existingPayment) {
      return res.status(404).json({
        success: false,
        error: 'Payment not found',
      });
    }

    // Check permissions
    const { data: user } = await supabase
      .from(TABLES.USERS)
      .select('role')
      .eq('id', userId)
      .single();

    if (user?.role !== 'ADMIN') {
      const { data: facility } = await supabase
        .from(TABLES.FACILITIES)
        .select('managerId')
        .eq('id', existingPayment.facilityId)
        .single();

      if (facility?.managerId !== userId) {
        return res.status(403).json({
          success: false,
          error: 'Insufficient permissions to update this payment',
        });
      }
    }

    // Prevent updates to completed payments
    if (existingPayment.status === 'COMPLETED') {
      return res.status(400).json({
        success: false,
        error: 'Cannot update completed payments',
      });
    }

    const { data: payment, error } = await supabase
      .from(TABLES.PAYMENTS)
      .update({
        ...updateData,
        updatedBy: userId,
        updatedAt: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    // Create audit log
    await supabaseAdmin.from('audit_logs').insert({
      action: 'UPDATE',
      table: TABLES.PAYMENTS,
      recordId: id,
      userId,
      details: { updateData },
    });

    return res.json({
      success: true,
      data: payment,
      message: 'Payment updated successfully',
    });
  } catch (error: any) {
    console.error('Error updating payment:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update payment',
      details: error.message,
    });
  }
});

// Get payment statistics
router.get('/stats/overview', authenticateToken, rateLimiter, async (req, res) => {
  try {
    const { period = '30' } = req.query; // days
    const userId = (req as any).user.id;

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - Number(period));

    // Get payment statistics
    const { data: payments } = await supabase
      .from(TABLES.PAYMENTS)
      .select('amount, status, method, currency, createdAt')
      .gte('createdAt', startDate.toISOString());

    // Calculate statistics
    const totalPayments = payments?.length || 0;
    const totalAmount = payments?.reduce((sum, payment) => sum + (payment.amount || 0), 0) || 0;
    const completedPayments = payments?.filter(p => p.status === 'COMPLETED').length || 0;
    const pendingPayments = payments?.filter(p => p.status === 'PENDING').length || 0;
    const failedPayments = payments?.filter(p => p.status === 'FAILED').length || 0;

    // Group by payment method
    const methodStats = payments?.reduce((acc, payment) => {
      const method = payment.method;
      if (!acc[method]) {
        acc[method] = { count: 0, total: 0 };
      }
      acc[method].count++;
      acc[method].total += payment.amount || 0;
      return acc;
    }, {} as Record<string, { count: number; total: number }>) || {};

    // Group by currency
    const currencyStats = payments?.reduce((acc, payment) => {
      const currency = payment.currency;
      if (!acc[currency]) {
        acc[currency] = { count: 0, total: 0 };
      }
      acc[currency].count++;
      acc[currency].total += payment.amount || 0;
      return acc;
    }, {} as Record<string, { count: number; total: number }>) || {};

    return res.json({
      success: true,
      data: {
        period: `${period} days`,
        overview: {
          totalPayments,
          totalAmount: totalAmount.toFixed(2),
          completedPayments,
          pendingPayments,
          failedPayments,
          successRate: totalPayments > 0 ? ((completedPayments / totalPayments) * 100).toFixed(2) : 0,
        },
        byMethod: methodStats,
        byCurrency: currencyStats,
      },
    });
  } catch (error: any) {
    console.error('Error fetching payment statistics:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch payment statistics',
      details: error.message,
    });
  }
});

// Delete payment (soft delete)
router.delete('/:id', authenticateToken, rateLimiter, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = (req as any).user.id;

    // Check permissions
    const { data: user } = await supabase
      .from(TABLES.USERS)
      .select('role')
      .eq('id', userId)
      .single();

    if (user?.role !== 'ADMIN') {
      return res.status(403).json({
        success: false,
        error: 'Only administrators can delete payments',
      });
    }

    const { error } = await supabase
      .from(TABLES.PAYMENTS)
      .update({
        isActive: false,
        updatedBy: userId,
        updatedAt: new Date().toISOString(),
      })
      .eq('id', id);

    if (error) throw error;

    // Create audit log
    await supabaseAdmin.from('audit_logs').insert({
      action: 'DELETE',
      table: TABLES.PAYMENTS,
      recordId: id,
      userId,
      details: { softDelete: true },
    });

    return res.json({
      success: true,
      message: 'Payment deleted successfully',
    });
  } catch (error: any) {
    console.error('Error deleting payment:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete payment',
      details: error.message,
    });
  }
});

export default router;

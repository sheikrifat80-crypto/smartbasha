import Payment from '../models/Payment.js';
import Listing from '../models/Listing.js';
import User from '../models/User.js';
import {
  initiatebKashPayment,
  initiateNagadPayment,
  initiateRocketPayment,
  confirmPayment,
} from '../utils/paymentGateway.js';

// Pricing Configuration
const PRICING = {
  contactUnlock: 15, // 15 BDT per contact unlock
  bookingToken: 50, // 50 BDT per booking token
  premiumListingMonthly: 500, // 500 BDT per month
  featuredListingDaily: 100, // 100 BDT per day
};

// Initiate contact unlock payment
export const initiateContactUnlockPayment = async (req, res) => {
  try {
    const { listingId, paymentMethod } = req.body;

    // Validate listing
    const listing = await Listing.findById(listingId);
    if (!listing) {
      return res.status(404).json({
        success: false,
        message: 'Listing not found',
      });
    }

    // Check if already unlocked
    const existingPayment = await Payment.findOne({
      user: req.user._id,
      listing: listingId,
      paymentType: 'contact-unlock',
      status: 'success',
    });

    if (existingPayment) {
      return res.status(400).json({
        success: false,
        message: 'Contact already unlocked for this listing',
        data: { unlockedAt: existingPayment.createdAt },
      });
    }

    const amount = PRICING.contactUnlock;
    const reference = `CU-${req.user._id}-${listingId}-${Date.now()}`;

    // Create payment record
    const payment = new Payment({
      user: req.user._id,
      listing: listingId,
      targetUser: listing.owner,
      paymentType: 'contact-unlock',
      amount,
      currency: 'BDT',
      paymentMethod,
      status: 'pending',
      phoneNumber: req.user.phone,
      metadata: {
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
      },
    });

    await payment.save();

    let paymentResponse;

    // Initiate payment with selected method
    if (paymentMethod === 'bkash') {
      paymentResponse = await initiatebKashPayment(req.user.phone, amount, reference);
    } else if (paymentMethod === 'nagad') {
      paymentResponse = await initiateNagadPayment(req.user.phone, amount, reference);
    } else if (paymentMethod === 'rocket') {
      paymentResponse = await initiateRocketPayment(req.user.phone, amount, reference);
    } else {
      return res.status(400).json({
        success: false,
        message: 'Invalid payment method',
      });
    }

    if (!paymentResponse.success) {
      payment.status = 'failed';
      payment.statusReason = paymentResponse.error;
      await payment.save();

      return res.status(500).json({
        success: false,
        message: 'Failed to initiate payment',
        error: paymentResponse.error,
      });
    }

    // Update payment with transaction ID
    payment.transactionId = paymentResponse.paymentId || paymentResponse.transactionId;
    await payment.save();

    res.status(200).json({
      success: true,
      message: 'Payment initiated. Please complete the payment.',
      data: {
        paymentId: payment._id,
        transactionId: payment.transactionId,
        amount,
        redirectUrl: paymentResponse.redirectUrl,
        listingId,
        ownerPhone: listing.owner.phone, // Will be shown after payment
      },
    });
  } catch (error) {
    console.error('Initiate contact unlock payment error:', error);
    res.status(500).json({
      success: false,
      message: 'Error initiating payment',
      error: error.message,
    });
  }
};

// Verify & complete contact unlock payment
export const verifyContactUnlockPayment = async (req, res) => {
  try {
    const { paymentId, transactionId, otp } = req.body;

    // Find payment
    const payment = await Payment.findById(paymentId);
    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Payment not found',
      });
    }

    // Verify transaction (in production, verify with payment gateway)
    const confirmationResult = await confirmPayment(transactionId, payment.amount);

    if (!confirmationResult.success) {
      payment.status = 'failed';
      payment.statusReason = 'Payment verification failed';
      await payment.save();

      return res.status(400).json({
        success: false,
        message: 'Payment verification failed',
      });
    }

    // Mark payment as successful
    payment.status = 'success';
    payment.completedAt = new Date();
    payment.gatewayResponse = confirmationResult;
    await payment.save();

    // Update listing monetization stats
    const listing = await Listing.findById(payment.listing);
    listing.contactUnlocks.totalUnlocks += 1;
    listing.contactUnlocks.totalRevenue += payment.amount;
    await listing.save();

    // Update owner's wallet (optional: send revenue to owner)
    const owner = await User.findById(listing.owner);
    owner.wallet.balance += payment.amount * 0.8; // 80% to owner, 20% platform fee
    owner.wallet.transactions.push(payment._id);
    await owner.save();

    res.status(200).json({
      success: true,
      message: 'Payment successful! Contact unlocked.',
      data: {
        paymentId: payment._id,
        unlockedAt: payment.completedAt,
      },
    });
  } catch (error) {
    console.error('Verify payment error:', error);
    res.status(500).json({
      success: false,
      message: 'Error verifying payment',
      error: error.message,
    });
  }
};

// Initiate booking token payment
export const initiateBookingTokenPayment = async (req, res) => {
  try {
    const { listingId, tokenAmount, paymentMethod } = req.body;

    const listing = await Listing.findById(listingId);
    if (!listing) {
      return res.status(404).json({
        success: false,
        message: 'Listing not found',
      });
    }

    // Validate token amount
    if (tokenAmount < PRICING.bookingToken || tokenAmount > 10000) {
      return res.status(400).json({
        success: false,
        message: `Booking token must be between ${PRICING.bookingToken} and 10000 BDT`,
      });
    }

    const reference = `BT-${req.user._id}-${listingId}-${Date.now()}`;

    const payment = new Payment({
      user: req.user._id,
      listing: listingId,
      targetUser: listing.owner,
      paymentType: 'booking-token',
      amount: tokenAmount,
      currency: 'BDT',
      paymentMethod,
      status: 'pending',
      phoneNumber: req.user.phone,
      metadata: {
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
      },
    });

    await payment.save();

    let paymentResponse;

    if (paymentMethod === 'bkash') {
      paymentResponse = await initiatebKashPayment(req.user.phone, tokenAmount, reference);
    } else if (paymentMethod === 'nagad') {
      paymentResponse = await initiateNagadPayment(req.user.phone, tokenAmount, reference);
    } else if (paymentMethod === 'rocket') {
      paymentResponse = await initiateRocketPayment(req.user.phone, tokenAmount, reference);
    } else {
      return res.status(400).json({
        success: false,
        message: 'Invalid payment method',
      });
    }

    if (!paymentResponse.success) {
      payment.status = 'failed';
      await payment.save();
      return res.status(500).json({
        success: false,
        message: 'Failed to initiate payment',
      });
    }

    payment.transactionId = paymentResponse.paymentId || paymentResponse.transactionId;
    await payment.save();

    res.status(200).json({
      success: true,
      message: 'Booking token payment initiated',
      data: {
        paymentId: payment._id,
        transactionId: payment.transactionId,
        amount: tokenAmount,
        redirectUrl: paymentResponse.redirectUrl,
        listingId,
      },
    });
  } catch (error) {
    console.error('Initiate booking token payment error:', error);
    res.status(500).json({
      success: false,
      message: 'Error initiating payment',
      error: error.message,
    });
  }
};

// Verify booking token payment
export const verifyBookingTokenPayment = async (req, res) => {
  try {
    const { paymentId, transactionId } = req.body;

    const payment = await Payment.findById(paymentId);
    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Payment not found',
      });
    }

    const confirmationResult = await confirmPayment(transactionId, payment.amount);

    if (!confirmationResult.success) {
      payment.status = 'failed';
      await payment.save();
      return res.status(400).json({
        success: false,
        message: 'Payment verification failed',
      });
    }

    payment.status = 'success';
    payment.completedAt = new Date();
    await payment.save();

    // Store booking token for later adjustment
    const listing = await Listing.findById(payment.listing);
    listing.bookingTokens.push({
      userId: req.user._id,
      tokenAmount: payment.amount,
      paid: true,
      bookingDate: new Date(),
    });
    await listing.save();

    res.status(200).json({
      success: true,
      message: 'Booking token payment successful',
      data: {
        paymentId: payment._id,
        tokenAmount: payment.amount,
        status: 'reserved',
      },
    });
  } catch (error) {
    console.error('Verify booking token error:', error);
    res.status(500).json({
      success: false,
      message: 'Error verifying payment',
      error: error.message,
    });
  }
};

// Initiate featured listing payment
export const initiateFeaturedListingPayment = async (req, res) => {
  try {
    const { listingId, days = 7, paymentMethod } = req.body;

    const listing = await Listing.findById(listingId);
    if (!listing) {
      return res.status(404).json({
        success: false,
        message: 'Listing not found',
      });
    }

    // Check ownership
    if (listing.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Only listing owner can make it featured',
      });
    }

    const amount = PRICING.featuredListingDaily * days;
    const reference = `FL-${listingId}-${days}days-${Date.now()}`;

    const payment = new Payment({
      user: req.user._id,
      listing: listingId,
      paymentType: 'featured-listing',
      amount,
      currency: 'BDT',
      paymentMethod,
      status: 'pending',
      phoneNumber: req.user.phone,
      metadata: {
        days,
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
      },
    });

    await payment.save();

    let paymentResponse;

    if (paymentMethod === 'bkash') {
      paymentResponse = await initiatebKashPayment(req.user.phone, amount, reference);
    } else if (paymentMethod === 'nagad') {
      paymentResponse = await initiateNagadPayment(req.user.phone, amount, reference);
    } else if (paymentMethod === 'rocket') {
      paymentResponse = await initiateRocketPayment(req.user.phone, amount, reference);
    } else {
      return res.status(400).json({
        success: false,
        message: 'Invalid payment method',
      });
    }

    if (!paymentResponse.success) {
      payment.status = 'failed';
      await payment.save();
      return res.status(500).json({
        success: false,
        message: 'Failed to initiate payment',
      });
    }

    payment.transactionId = paymentResponse.paymentId || paymentResponse.transactionId;
    await payment.save();

    res.status(200).json({
      success: true,
      message: 'Featured listing payment initiated',
      data: {
        paymentId: payment._id,
        transactionId: payment.transactionId,
        amount,
        days,
        redirectUrl: paymentResponse.redirectUrl,
      },
    });
  } catch (error) {
    console.error('Initiate featured listing payment error:', error);
    res.status(500).json({
      success: false,
      message: 'Error initiating payment',
      error: error.message,
    });
  }
};

// Verify featured listing payment
export const verifyFeaturedListingPayment = async (req, res) => {
  try {
    const { paymentId, transactionId } = req.body;

    const payment = await Payment.findById(paymentId);
    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Payment not found',
      });
    }

    const confirmationResult = await confirmPayment(transactionId, payment.amount);

    if (!confirmationResult.success) {
      payment.status = 'failed';
      await payment.save();
      return res.status(400).json({
        success: false,
        message: 'Payment verification failed',
      });
    }

    payment.status = 'success';
    payment.completedAt = new Date();
    await payment.save();

    // Update listing as featured
    const listing = await Listing.findById(payment.listing);
    const days = payment.metadata.days || 7;
    listing.isFeatured = true;
    listing.featuredUntil = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
    await listing.save();

    res.status(200).json({
      success: true,
      message: 'Listing is now featured',
      data: {
        paymentId: payment._id,
        featuredUntil: listing.featuredUntil,
      },
    });
  } catch (error) {
    console.error('Verify featured listing error:', error);
    res.status(500).json({
      success: false,
      message: 'Error verifying payment',
      error: error.message,
    });
  }
};

// Get payment history
export const getPaymentHistory = async (req, res) => {
  try {
    const { page = 1, limit = 10, status, paymentType } = req.query;

    let filter = { user: req.user._id };
    if (status) filter.status = status;
    if (paymentType) filter.paymentType = paymentType;

    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    const payments = await Payment.find(filter)
      .populate('listing', 'title')
      .populate('targetUser', 'name')
      .sort('-createdAt')
      .skip(skip)
      .limit(limitNum);

    const total = await Payment.countDocuments(filter);

    res.status(200).json({
      success: true,
      data: payments,
      pagination: {
        current: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    console.error('Get payment history error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching payment history',
      error: error.message,
    });
  }
};

// Get wallet balance
export const getWalletBalance = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    res.status(200).json({
      success: true,
      data: {
        balance: user.wallet.balance,
        totalTransactions: user.wallet.transactions.length,
      },
    });
  } catch (error) {
    console.error('Get wallet balance error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching wallet balance',
      error: error.message,
    });
  }
};

// Get pricing information
export const getPricing = async (req, res) => {
  try {
    res.status(200).json({
      success: true,
      data: PRICING,
    });
  } catch (error) {
    console.error('Get pricing error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching pricing',
      error: error.message,
    });
  }
};

// Refund payment
export const refundPayment = async (req, res) => {
  try {
    const { paymentId, reason } = req.body;

    const payment = await Payment.findById(paymentId);

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Payment not found',
      });
    }

    // Check if user owns this payment
    if (payment.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to refund this payment',
      });
    }

    if (payment.status !== 'success') {
      return res.status(400).json({
        success: false,
        message: 'Only successful payments can be refunded',
      });
    }

    // Mark as refunded
    payment.isRefunded = true;
    payment.refundAmount = payment.amount;
    payment.refundDate = new Date();
    payment.refundReason = reason || 'User requested refund';
    await payment.save();

    // Deduct from owner's wallet if applicable
    if (payment.targetUser) {
      const owner = await User.findById(payment.targetUser);
      owner.wallet.balance -= payment.amount * 0.8;
      await owner.save();
    }

    res.status(200).json({
      success: true,
      message: 'Payment refunded successfully',
      data: payment,
    });
  } catch (error) {
    console.error('Refund payment error:', error);
    res.status(500).json({
      success: false,
      message: 'Error refunding payment',
      error: error.message,
    });
  }
};
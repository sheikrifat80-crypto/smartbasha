import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema(
  {
    // User Information
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    // Payment Type
    paymentType: {
      type: String,
      enum: ['contact-unlock', 'booking-token', 'featured-listing', 'premium-subscription'],
      required: true,
    },

    // Related Entity
    listing: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Listing',
    },
    targetUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },

    // Amount & Currency
    amount: {
      type: Number,
      required: true,
      min: 1,
    },
    currency: {
      type: String,
      enum: ['BDT'],
      default: 'BDT',
    },

    // Payment Method
    paymentMethod: {
      type: String,
      enum: ['bkash', 'nagad', 'rocket', 'bank-transfer', 'wallet'],
      required: true,
    },

    // Payment Gateway Details
    transactionId: {
      type: String,
      unique: true,
      sparse: true,
    },
    gatewayResponse: {
      type: mongoose.Schema.Types.Mixed,
    },
    phoneNumber: {
      type: String,
      match: [/^(\+88)?01[3-9]\d{8}$/, 'Invalid phone number'],
    },

    // Status
    status: {
      type: String,
      enum: ['pending', 'success', 'failed', 'refunded'],
      default: 'pending',
    },
    statusReason: String,

    // Refund Information
    isRefunded: {
      type: Boolean,
      default: false,
    },
    refundAmount: {
      type: Number,
      default: 0,
    },
    refundDate: Date,
    refundReason: String,

    // Metadata
    metadata: {
      ipAddress: String,
      userAgent: String,
      deviceInfo: String,
    },

    // Timestamps
    requestedAt: {
      type: Date,
      default: Date.now,
    },
    completedAt: Date,
    expiresAt: Date,
  },
  {
    timestamps: true,
  }
);

// Indexes
paymentSchema.index({ user: 1 });
paymentSchema.index({ listing: 1 });
paymentSchema.index({ status: 1 });
paymentSchema.index({ paymentMethod: 1 });
paymentSchema.index({ transactionId: 1 });
paymentSchema.index({ createdAt: -1 });

export default mongoose.model('Payment', paymentSchema);
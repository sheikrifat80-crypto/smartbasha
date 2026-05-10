import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    type: {
      type: String,
      enum: [
        'listing-approved',
        'listing-rejected',
        'new-message',
        'payment-success',
        'payment-failed',
        'contact-unlocked',
        'new-review',
        'scam-report',
        'account-blocked',
        'featured-expiring',
      ],
      required: true,
    },
    title: String,
    message: String,
    relatedListing: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Listing',
    },
    relatedUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    relatedPayment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Payment',
    },
    isRead: {
      type: Boolean,
      default: false,
    },
    readAt: Date,
    sentVia: {
      email: Boolean,
      sms: Boolean,
      inApp: { type: Boolean, default: true },
    },
    actionUrl: String,
  },
  {
    timestamps: true,
  }
);

// Indexes
notificationSchema.index({ user: 1, isRead: 1 });
notificationSchema.index({ user: 1, createdAt: -1 });

export default mongoose.model('Notification', notificationSchema);
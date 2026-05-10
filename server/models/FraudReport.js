import mongoose from 'mongoose';

const fraudReportSchema = new mongoose.Schema(
  {
    // Reporter Information
    reporter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    // Target Information
    reportType: {
      type: String,
      enum: ['listing', 'user', 'payment'],
      required: true,
    },
    targetListing: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Listing',
    },
    targetUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },

    // Report Details
    category: {
      type: String,
      enum: [
        'fake-listing',
        'scam',
        'inappropriate-content',
        'abuse',
        'payment-fraud',
        'double-booking',
        'misrepresentation',
        'other',
      ],
      required: true,
    },
    description: {
      type: String,
      required: true,
      minlength: 20,
      maxlength: 2000,
    },
    evidence: [String], // Image/document URLs

    // Status
    status: {
      type: String,
      enum: ['submitted', 'investigating', 'resolved', 'dismissed'],
      default: 'submitted',
    },
    resolution: String,

    // Admin Action
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    adminNotes: String,

    // Timestamps
  },
  {
    timestamps: true,
  }
);

// Indexes
fraudReportSchema.index({ reporter: 1 });
fraudReportSchema.index({ targetUser: 1 });
fraudReportSchema.index({ targetListing: 1 });
fraudReportSchema.index({ status: 1 });
fraudReportSchema.index({ category: 1 });

export default mongoose.model('FraudReport', fraudReportSchema);
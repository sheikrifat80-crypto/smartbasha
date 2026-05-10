import mongoose from 'mongoose';

const reviewSchema = new mongoose.Schema(
  {
    // Reviewer & Target
    reviewer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    reviewType: {
      type: String,
      enum: ['property', 'owner', 'tenant'],
      required: true,
    },
    targetListing: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Listing',
    },
    targetUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    // Review Content
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    title: {
      type: String,
      required: true,
      maxlength: 100,
    },
    comment: {
      type: String,
      required: true,
      minlength: 10,
      maxlength: 2000,
    },

    // Review Categories
    cleanliness: {
      type: Number,
      min: 1,
      max: 5,
    },
    amenities: {
      type: Number,
      min: 1,
      max: 5,
    },
    communication: {
      type: Number,
      min: 1,
      max: 5,
    },
    value: {
      type: Number,
      min: 1,
      max: 5,
    },
    maintenance: {
      type: Number,
      min: 1,
      max: 5,
    },

    // Verification
    isVerified: {
      type: Boolean,
      default: false,
    },
    bookingId: mongoose.Schema.Types.ObjectId,

    // Engagement
    helpful: {
      type: Number,
      default: 0,
    },
    unhelpful: {
      type: Number,
      default: 0,
    },

    // Status
    isApproved: {
      type: Boolean,
      default: true,
    },
    flaggedAsInappropriate: {
      type: Boolean,
      default: false,
    },

    // Timestamps
  },
  {
    timestamps: true,
  }
);

// Indexes
reviewSchema.index({ targetUser: 1 });
reviewSchema.index({ targetListing: 1 });
reviewSchema.index({ reviewer: 1 });
reviewSchema.index({ rating: -1 });
reviewSchema.index({ createdAt: -1 });

export default mongoose.model('Review', reviewSchema);
import mongoose from 'mongoose';

const viewedListingSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    listing: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Listing',
      required: true,
    },
    viewedAt: {
      type: Date,
      default: Date.now,
    },
    duration: Number, // in seconds
    viewType: {
      type: String,
      enum: ['quick', 'detailed'], // quick = < 10 seconds, detailed = >= 10 seconds
    },
  },
  {
    timestamps: true,
  }
);

// Indexes
viewedListingSchema.index({ user: 1, viewedAt: -1 });
viewedListingSchema.index({ user: 1, listing: 1 });

export default mongoose.model('ViewedListing', viewedListingSchema);
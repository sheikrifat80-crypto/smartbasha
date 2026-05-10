import mongoose from 'mongoose';

const savedSearchSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    name: {
      type: String,
      required: true,
      maxlength: 50,
    },
    filters: {
      district: String,
      area: String,
      propertyType: String,
      furnishingType: String,
      minRent: Number,
      maxRent: Number,
      bedrooms: Number,
      bathrooms: Number,
      genderPreference: String,
      amenities: [String],
      latitude: Number,
      longitude: Number,
      radius: Number,
    },
    searchCount: {
      type: Number,
      default: 1,
    },
    lastSearched: {
      type: Date,
      default: Date.now,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes
savedSearchSchema.index({ user: 1 });
savedSearchSchema.index({ lastSearched: -1 });

export default mongoose.model('SavedSearch', savedSearchSchema);
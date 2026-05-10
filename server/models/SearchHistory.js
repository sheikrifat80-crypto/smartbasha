import mongoose from 'mongoose';

const searchHistorySchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    query: String,
    filters: {
      district: String,
      area: String,
      propertyType: String,
      furnishingType: String,
      minRent: Number,
      maxRent: Number,
      bedrooms: Number,
      bathrooms: Number,
      latitude: Number,
      longitude: Number,
    },
    resultsCount: Number,
    searchDuration: Number, // in milliseconds
  },
  {
    timestamps: true,
  }
);

// Indexes
searchHistorySchema.index({ user: 1, createdAt: -1 });
searchHistorySchema.index({ createdAt: -1 });

export default mongoose.model('SearchHistory', searchHistorySchema);
import mongoose from 'mongoose';

const listingSchema = new mongoose.Schema(
  {
    // Owner Information
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    // Basic Information
    title: {
      type: String,
      required: [true, 'Please provide a title'],
      trim: true,
      minlength: [10, 'Title must be at least 10 characters'],
      maxlength: [100, 'Title cannot exceed 100 characters'],
    },
    description: {
      type: String,
      required: [true, 'Please provide a description'],
      minlength: [50, 'Description must be at least 50 characters'],
      maxlength: [5000, 'Description cannot exceed 5000 characters'],
    },

    // Property Type & Details
    propertyType: {
      type: String,
      enum: ['bachelor', 'family', 'sublet', 'hostel', 'office', 'shop'],
      required: true,
    },
    furnishingType: {
      type: String,
      enum: ['furnished', 'semi-furnished', 'unfurnished'],
      required: true,
    },
    genderPreference: {
      type: String,
      enum: ['male', 'female', 'any'],
      default: 'any',
    },

    // Room Configuration
    bedrooms: {
      type: Number,
      required: true,
      min: 1,
      max: 10,
    },
    bathrooms: {
      type: Number,
      required: true,
      min: 1,
      max: 10,
    },
    kitchens: {
      type: Number,
      default: 1,
    },

    // Location
    location: {
      district: {
        type: String,
        required: true,
      },
      area: {
        type: String,
        required: true,
      },
      street: String,
      fullAddress: {
        type: String,
        required: true,
      },
      latitude: Number,
      longitude: Number,
      coordinates: {
        type: {
          type: String,
          enum: ['Point'],
          default: 'Point',
        },
        coordinates: {
          type: [Number], // [longitude, latitude]
          required: true,
        },
      },
    },

    // Pricing
    rentPerMonth: {
      type: Number,
      required: [true, 'Please provide monthly rent'],
      min: 1000,
    },
    advanceMoney: {
      type: Number,
      required: true,
      min: 0,
    },
    securityDeposit: {
      type: Number,
      default: 0,
    },
    utilities: {
      electricity: {
        type: Boolean,
        default: true,
      },
      water: {
        type: Boolean,
        default: true,
      },
      gas: Boolean,
      internet: Boolean,
      amount: Number, // Monthly utilities cost
    },

    // Images & Media
    images: [
      {
        url: {
          type: String,
          required: true,
        },
        uploadedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    videoUrl: String,
    thumbnailUrl: String,

    // Amenities
    amenities: [
      {
        type: String,
        enum: [
          'wifi',
          'parking',
          'elevator',
          'gym',
          'garden',
          'balcony',
          'ac',
          'heater',
          'cctv',
          'generator',
          'solar',
          'water-tank',
          'servant-quarter',
        ],
      },
    ],

    // Nearby Facilities
    nearbyFacilities: {
      schools: [String],
      markets: [String],
      hospitals: [String],
      parks: [String],
      transportTerminal: String,
    },

    // Availability
    availableFrom: {
      type: Date,
      required: true,
    },
    availableUntil: Date,
    isAvailable: {
      type: Boolean,
      default: true,
    },

    // Verification & Trust
    status: {
      type: String,
      enum: ['draft', 'pending', 'approved', 'rejected', 'inactive'],
      default: 'pending',
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    verificationBadge: {
      type: String,
      enum: ['none', 'verified', 'premium'],
      default: 'none',
    },
    rejectionReason: String,

    // Fraud Detection
    isFlaggedAsScam: {
      type: Boolean,
      default: false,
    },
    fraudReports: {
      type: Number,
      default: 0,
    },
    scamFlags: [
      {
        reason: String,
        flaggedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],

    // Monetization
    contactUnlocks: {
      totalUnlocks: {
        type: Number,
        default: 0,
      },
      totalRevenue: {
        type: Number,
        default: 0,
      },
    },
    bookingTokens: [
      {
        userId: mongoose.Schema.Types.ObjectId,
        tokenAmount: Number,
        paid: Boolean,
        bookingDate: Date,
      },
    ],
    isFeatured: {
      type: Boolean,
      default: false,
    },
    featuredUntil: Date,

    // Engagement
    views: {
      type: Number,
      default: 0,
    },
    favorites: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    totalFavorites: {
      type: Number,
      default: 0,
    },

    // Reviews & Ratings
    totalReviews: {
      type: Number,
      default: 0,
    },
    averageRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },

    // Admin Notes
    adminNotes: String,
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },

    // Timestamps
    createdAt: {
      type: Date,
      default: Date.now,
    },
    updatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

// Geospatial Index for location queries
listingSchema.index({ 'location.coordinates': '2dsphere' });

// Regular indexes for performance
listingSchema.index({ owner: 1 });
listingSchema.index({ status: 1 });
listingSchema.index({ isVerified: 1 });
listingSchema.index({ propertyType: 1 });
listingSchema.index({ 'location.district': 1, 'location.area': 1 });
listingSchema.index({ rentPerMonth: 1 });
listingSchema.index({ views: -1 });
listingSchema.index({ averageRating: -1 });
listingSchema.index({ createdAt: -1 });
listingSchema.index({ isFeatured: 1 });

export default mongoose.model('Listing', listingSchema);
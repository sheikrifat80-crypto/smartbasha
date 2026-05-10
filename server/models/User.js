import mongoose from 'mongoose';
import bcryptjs from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    // Personal Information
    name: {
      type: String,
      required: [true, 'Please provide a name'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [50, 'Name cannot exceed 50 characters'],
    },
    phone: {
      type: String,
      required: [true, 'Please provide a phone number'],
      unique: true,
      match: [/^(\+88)?01[3-9]\d{8}$/, 'Please provide a valid Bangladesh phone number'],
    },
    email: {
      type: String,
      sparse: true,
      match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please provide a valid email'],
    },
    password: {
      type: String,
      minlength: [6, 'Password must be at least 6 characters'],
      select: false, // Don't return password by default
    },

    // User Role & Verification
    role: {
      type: String,
      enum: ['tenant', 'owner', 'admin'],
      default: 'tenant',
    },
    userType: {
      type: String,
      enum: ['individual', 'agent'],
      default: 'individual',
    },

    // OTP Verification
    otp: {
      type: String,
      select: false,
    },
    otpExpiry: {
      type: Date,
      select: false,
    },
    isPhoneVerified: {
      type: Boolean,
      default: false,
    },
    isEmailVerified: {
      type: Boolean,
      default: false,
    },

    // NID Verification (Bangladesh)
    nidNumber: {
      type: String,
      sparse: true,
      match: [/^\d{10,17}$/, 'Please provide a valid NID number'],
    },
    isNidVerified: {
      type: Boolean,
      default: false,
    },

    // Profile Information
    profileImage: {
      type: String,
      default: null,
    },
    bio: {
      type: String,
      maxlength: [500, 'Bio cannot exceed 500 characters'],
    },
    address: {
      district: String,
      area: String,
      fullAddress: String,
    },

    // Trust & Rating
    trustScore: {
      type: Number,
      default: 50,
      min: 0,
      max: 100,
    },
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

    // Account Security
    loginAttempts: {
      type: Number,
      default: 0,
      select: false,
    },
    lockUntil: {
      type: Date,
      select: false,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    isBlocked: {
      type: Boolean,
      default: false,
    },
    blockReason: {
      type: String,
      default: null,
    },

    // Preferences
    language: {
      type: String,
      enum: ['bn', 'en'],
      default: 'bn',
    },
    notificationPreferences: {
      smsNotifications: {
        type: Boolean,
        default: true,
      },
      emailNotifications: {
        type: Boolean,
        default: true,
      },
      newListings: {
        type: Boolean,
        default: true,
      },
      messages: {
        type: Boolean,
        default: true,
      },
    },

    // Account Wallet
    wallet: {
      balance: {
        type: Number,
        default: 0,
      },
      transactions: [
        {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'Payment',
        },
      ],
    },

    // Device Tokens
    deviceTokens: [
      {
        token: String,
        device: String,
        addedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],

    // Timestamps
    lastLogin: Date,
    lastActivity: Date,
  },
  {
    timestamps: true,
  }
);

// Indexes for performance
userSchema.index({ phone: 1 });
userSchema.index({ email: 1 });
userSchema.index({ role: 1 });
userSchema.index({ isActive: 1, isBlocked: 1 });
userSchema.index({ trustScore: -1 });

// Hash password before saving
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();

  try {
    const salt = await bcryptjs.genSalt(10);
    this.password = await bcryptjs.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Compare password method
userSchema.methods.comparePassword = async function (enteredPassword) {
  return await bcryptjs.compare(enteredPassword, this.password);
};

// Check if account is locked
userSchema.methods.isAccountLocked = function () {
  return this.lockUntil && this.lockUntil > new Date();
};

// Increment login attempts
userSchema.methods.incLoginAttempts = async function () {
  // If account was previously locked, reset attempts
  if (this.lockUntil && this.lockUntil < new Date()) {
    return this.updateOne({
      $set: { loginAttempts: 1 },
      $unset: { lockUntil: 1 },
    });
  }

  const updates = { $inc: { loginAttempts: 1 } };

  // Lock account after 5 failed attempts
  const maxAttempts = 5;
  const lockTime = 30; // minutes
  if (this.loginAttempts + 1 >= maxAttempts && !this.isAccountLocked()) {
    updates.$set = {
      lockUntil: new Date(Date.now() + lockTime * 60 * 1000),
    };
  }

  return this.updateOne(updates);
};

// Reset login attempts
userSchema.methods.resetLoginAttempts = async function () {
  return this.updateOne({
    $set: { loginAttempts: 0 },
    $unset: { lockUntil: 1 },
  });
};

// Hide sensitive data
userSchema.methods.toJSON = function () {
  const user = this.toObject();
  delete user.password;
  delete user.otp;
  delete user.otpExpiry;
  delete user.loginAttempts;
  delete user.lockUntil;
  return user;
};

export default mongoose.model('User', userSchema);
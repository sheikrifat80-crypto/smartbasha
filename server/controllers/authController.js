import User from '../models/User.js';
import { generateToken, generateRefreshToken } from '../utils/jwt.js';
import { generateOTP, getOTPExpiry, isOTPExpired } from '../utils/otp.js';
import { normalizeBdPhoneNumber } from '../utils/validators.js';
import { sendOTPViaSMS } from '../utils/sms.js';

// Send OTP to phone
export const sendOTP = async (req, res) => {
  try {
    const { phone } = req.body;
    const normalizedPhone = normalizeBdPhoneNumber(phone);

    // Generate OTP
    const otp = generateOTP();
    const otpExpiry = getOTPExpiry();

    // Find or create user
    let user = await User.findOne({ phone: normalizedPhone });

    if (!user) {
      user = new User({
        phone: normalizedPhone,
        name: 'New User', // Temporary, will be updated on verify
        otp,
        otpExpiry,
      });
    } else {
      user.otp = otp;
      user.otpExpiry = otpExpiry;
    }

    await user.save();

    // Send OTP via SMS
    const smsSent = await sendOTPViaSMS(normalizedPhone, otp);

    if (!smsSent) {
      return res.status(500).json({
        success: false,
        message: 'Failed to send OTP. Please try again.',
      });
    }

    res.status(200).json({
      success: true,
      message: 'OTP sent successfully to your phone',
      data: {
        phone: normalizedPhone,
        // In development, show OTP for testing
        ...(process.env.NODE_ENV === 'development' && { otp }),
      },
    });
  } catch (error) {
    console.error('Send OTP error:', error);
    res.status(500).json({
      success: false,
      message: 'Error sending OTP',
      error: error.message,
    });
  }
};

// Verify OTP and login
export const verifyOTP = async (req, res) => {
  try {
    const { phone, otp, name } = req.body;
    const normalizedPhone = normalizeBdPhoneNumber(phone);

    // Find user
    const user = await User.findOne({ phone: normalizedPhone }).select('+otp +otpExpiry');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    // Check if account is locked
    if (user.isAccountLocked()) {
      return res.status(403).json({
        success: false,
        message: 'Account is locked. Please try again later.',
      });
    }

    // Verify OTP
    if (user.otp !== otp) {
      await user.incLoginAttempts();
      return res.status(400).json({
        success: false,
        message: 'Invalid OTP',
      });
    }

    // Check OTP expiry
    if (isOTPExpired(user.otpExpiry)) {
      return res.status(400).json({
        success: false,
        message: 'OTP expired. Please request a new one.',
      });
    }

    // Update user
    user.isPhoneVerified = true;
    user.otp = undefined;
    user.otpExpiry = undefined;
    user.lastLogin = new Date();

    // Update name if first time login
    if (name) {
      user.name = name;
    }

    // Reset login attempts
    await user.resetLoginAttempts();
    await user.save();

    // Generate tokens
    const token = generateToken(user._id);
    const refreshToken = generateRefreshToken(user._id);

    // Return success
    res.status(200).json({
      success: true,
      message: 'Login successful',
      data: {
        user: user.toJSON(),
        token,
        refreshToken,
      },
    });
  } catch (error) {
    console.error('Verify OTP error:', error);
    res.status(500).json({
      success: false,
      message: 'Error verifying OTP',
      error: error.message,
    });
  }
};

// Get current user
export const getCurrentUser = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    res.status(200).json({
      success: true,
      data: user,
    });
  } catch (error) {
    console.error('Get current user error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching user',
      error: error.message,
    });
  }
};

// Logout (client-side token deletion, but we can invalidate on server)
export const logout = async (req, res) => {
  try {
    res.status(200).json({
      success: true,
      message: 'Logout successful',
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error logging out',
      error: error.message,
    });
  }
};

// Refresh token
export const refreshToken = async (req, res) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.status(400).json({
        success: false,
        message: 'Refresh token is required',
      });
    }

    // Verify refresh token (implement token verification logic)
    // This is a simplified version
    const newToken = generateToken(req.user._id);

    res.status(200).json({
      success: true,
      data: {
        token: newToken,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error refreshing token',
      error: error.message,
    });
  }
};

// Update user profile
export const updateProfile = async (req, res) => {
  try {
    const { name, bio, language, notificationPreferences, address } = req.body;

    const user = await User.findByIdAndUpdate(
      req.user._id,
      {
        ...(name && { name }),
        ...(bio && { bio }),
        ...(language && { language }),
        ...(notificationPreferences && { notificationPreferences }),
        ...(address && { address }),
      },
      { new: true, runValidators: true }
    );

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      data: user,
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating profile',
      error: error.message,
    });
  }
};

// Change role (admin only or owner request)
export const changeRole = async (req, res) => {
  try {
    const { userId, newRole } = req.body;

    // Check if requester is admin
    if (req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Only admins can change user roles',
      });
    }

    const validRoles = ['tenant', 'owner', 'admin'];
    if (!validRoles.includes(newRole)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid role',
      });
    }

    const user = await User.findByIdAndUpdate(
      userId,
      { role: newRole },
      { new: true }
    );

    res.status(200).json({
      success: true,
      message: 'User role updated successfully',
      data: user,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error changing user role',
      error: error.message,
    });
  }
};
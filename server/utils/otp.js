// Generate random 6-digit OTP
export const generateOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

// Calculate OTP expiry (5 minutes from now)
export const getOTPExpiry = () => {
  return new Date(Date.now() + 5 * 60 * 1000);
};

// Validate OTP format
export const isValidOTP = (otp) => {
  return /^\d{6}$/.test(otp);
};

// Check if OTP is expired
export const isOTPExpired = (expiryTime) => {
  return new Date() > new Date(expiryTime);
};
// SMS Service Utility (Twilio - can be replaced with local SMS provider)
export const sendOTPViaSMS = async (phoneNumber, otp) => {
  try {
    // Placeholder for SMS sending logic
    // In production, integrate with Twilio or local SMS provider
    console.log(`📱 SMS sent to ${phoneNumber}: Your OTP is ${otp}`);
    
    // Uncomment below for actual Twilio integration:
    // const twilio = require('twilio');
    // const client = twilio(
    //   process.env.TWILIO_ACCOUNT_SID,
    //   process.env.TWILIO_AUTH_TOKEN
    // );
    // await client.messages.create({
    //   body: `Your SmartBasha OTP is: ${otp}. Valid for 5 minutes.`,
    //   from: process.env.TWILIO_PHONE,
    //   to: phoneNumber,
    // });
    
    return true;
  } catch (error) {
    console.error('Error sending SMS:', error);
    return false;
  }
};

export const sendSMS = async (phoneNumber, message) => {
  try {
    console.log(`📱 SMS sent to ${phoneNumber}: ${message}`);
    return true;
  } catch (error) {
    console.error('Error sending SMS:', error);
    return false;
  }
};
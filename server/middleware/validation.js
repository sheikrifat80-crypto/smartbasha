import Joi from 'joi';

export const validateRequest = (schema) => {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.body);

    if (error) {
      const message = error.details[0].message;
      return res.status(400).json({
        success: false,
        message: `Validation error: ${message}`,
      });
    }

    // Replace req.body with validated data
    req.body = value;
    next();
  };
};

// Validation schemas
export const sendOTPSchema = Joi.object({
  phone: Joi.string()
    .pattern(/^(\+88)?01[3-9]\d{8}$/)
    .required()
    .messages({
      'string.pattern.base': 'Please provide a valid Bangladesh phone number',
    }),
});

export const verifyOTPSchema = Joi.object({
  phone: Joi.string()
    .pattern(/^(\+88)?01[3-9]\d{8}$/)
    .required(),
  otp: Joi.string()
    .length(6)
    .pattern(/^\d+$/)
    .required()
    .messages({
      'string.length': 'OTP must be 6 digits',
      'string.pattern.base': 'OTP must contain only numbers',
    }),
  name: Joi.string().min(2).max(50),
});

export const createListingSchema = Joi.object({
  title: Joi.string().min(10).max(100).required(),
  description: Joi.string().min(50).max(5000).required(),
  propertyType: Joi.string()
    .valid('bachelor', 'family', 'sublet', 'hostel', 'office', 'shop')
    .required(),
  furnishingType: Joi.string()
    .valid('furnished', 'semi-furnished', 'unfurnished')
    .required(),
  bedrooms: Joi.number().min(1).max(10).required(),
  bathrooms: Joi.number().min(1).max(10).required(),
  rentPerMonth: Joi.number().min(1000).required(),
  advanceMoney: Joi.number().min(0).required(),
  district: Joi.string().required(),
  area: Joi.string().required(),
  fullAddress: Joi.string().required(),
  latitude: Joi.number().required(),
  longitude: Joi.number().required(),
  availableFrom: Joi.date().required(),
  genderPreference: Joi.string().valid('male', 'female', 'any'),
}).unknown(true);

export const contactUnlockSchema = Joi.object({
  listingId: Joi.string().required(),
  paymentMethod: Joi.string()
    .valid('bkash', 'nagad', 'rocket', 'wallet')
    .required(),
});
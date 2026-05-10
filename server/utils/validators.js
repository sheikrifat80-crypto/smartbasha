// Validate Bangladesh phone number
export const isValidBdPhoneNumber = (phone) => {
  const bdPhoneRegex = /^(\+88)?01[3-9]\d{8}$/;
  return bdPhoneRegex.test(phone);
};

// Normalize phone number to standard format
export const normalizeBdPhoneNumber = (phone) => {
  // Remove +88 if present
  let normalized = phone.replace(/^\+88/, '');
  // Add +88 prefix
  return '+88' + normalized;
};

// Validate NID
export const isValidNID = (nid) => {
  return /^\d{10,17}$/.test(nid);
};

// Validate email
export const isValidEmail = (email) => {
  const emailRegex = /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/;
  return emailRegex.test(email);
};

// Validate password strength
export const isStrongPassword = (password) => {
  return password.length >= 6;
};
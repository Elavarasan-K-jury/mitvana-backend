import mongoose from "mongoose";

const addressSchema = new mongoose.Schema({
  address: { type: String },
  address2: { type: String },
  city: { type: String },
  state: { type: String },
  phoneNumber: { type: String },
  firstName: { type: String },
  lastName: { type: String },
  postalCode: { type: String },
  addressType: { type: String },
  country: { type: String },
  shippingNote: { type: String },
  companyName: { type: String },
  alternatePhone: { type: String },
});
const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
  },
  email: {
    type: String,
    required: true,
    unique: true,
  },
  password: {
    type: String,
    required: true,
  },
  address: [addressSchema],
  phone: {
    type: String,
    unique: true,
  },
  isBlocked: {
    type: Boolean,
    default: false,
  },
  isAdmin: {
    type: Boolean,
    default: false,
  },
  isVerified: {
    type: Boolean,
    default: false, // Default to false until email is verified
  },
  verificationCode: {
    type: String, // Store the verification code as a string
  },
  resetPasswordToken: String,
  resetPasswordExpires: Date,
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

export default mongoose.model("User", userSchema);

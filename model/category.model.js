import mongoose from "mongoose";

const categorySchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    unique: true,
  },
  description: {
    type: String,
  },
  customURL: {
    type: String,
  },
 
  isVisibleInNavigation: {
    type: Boolean,
    default: false,
  },
  thumbnail:{
    type: String,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

export default mongoose.model('Category', categorySchema);

import mongoose from "mongoose";

const notifySchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
  },
  productId : {
    type: String,
    required: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

export default mongoose.model('notify', notifySchema);
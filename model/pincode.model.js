import mongoose from "mongoose";

const pincodeSchema = new mongoose.Schema({
  Pincode: {
    type: Number,
    required: true,
    unique: true,
  },
  Service: {
    type: String,
  },
  TAT: {
    type: Number,
  },
});

export default mongoose.model("deliverypincodeandtimes", pincodeSchema);

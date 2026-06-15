import mongoose from "mongoose";

const couponCodeSchema = new mongoose.Schema(
  {
    couponCode: {
      type: String,
      required: true,
      unique: true,
    },
    discountPercentage: {
      type: Number,
      required: true,
    },
    applicableCategory: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
    },
    timesRedeemed: {
      type: Number,
      default: 0,
    },
    minCartValue: {
      type: Number,
    },
    expirationDate: {
      type: Date,
    },
    maximumRedemptions: {
      type: Number,
    },
  },
  { timestamps: true }
);

export default mongoose.model("CouponCode", couponCodeSchema);

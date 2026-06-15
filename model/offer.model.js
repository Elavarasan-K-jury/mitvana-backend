import mongoose from "mongoose";

const offerSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
    },
    discription: {
      type: String,
    },
    applicableProduct: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Product",
      },
    ],
    discountPercentage: {
      type: Number,
      required: true,
    },
    minCartValue: {
      type: Number,
    },
    maxDiscount: {
      type: Number,
    },
  },
  { timestamps: true }
);

export default mongoose.model("Offer", offerSchema);

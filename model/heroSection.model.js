import mongoose from "mongoose";

const heroImageSchema = new mongoose.Schema({
  images: [
    {
      url: { type: String, required: true }, // URL of the image
      content: { type: String, required: true }, // Content related to the image
    },
  ],
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

export default mongoose.model("HeroImage", heroImageSchema);

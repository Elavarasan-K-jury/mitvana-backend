import mongoose from "mongoose";

const colorSchema = new mongoose.Schema({
  parentColor: {
    type: String,
    required: true,
  },
  childColor: {
    type: mongoose.Schema.Types.ObjectId,
        ref: "Color",
  },
  colorCode: {
    type: String,
    required: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

export default mongoose.model("Color", colorSchema);

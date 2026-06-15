import mongoose from "mongoose";

const ingredientsSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true, // e.g., "200ml", "50ml"
  },
  description: {
    type: String,
    required: true, // e.g., "200ml", "50ml"
  },
  image: {
    type: String,
    required: true,
  },
});

export default mongoose.model("ingredients", ingredientsSchema);

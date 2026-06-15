import mongoose from "mongoose";

const PageCategorySchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    unique: true,
  },
  layout: {
    type: Number, // Ensuring it's stored as a number
    required: true
  },
  categories: [{
    type: String, // Array of category names
    required: true
  }]
});

export default mongoose.model('PageCategory', PageCategorySchema);

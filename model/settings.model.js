import mongoose from "mongoose";

const settingSchema = new mongoose.Schema({
  minCartValueForFreeShipping: {
    type: Number,
    required: true,
    default : 500
  },
  topBannerText: {
    type: String,
  },
  adminEmail:{
    type: String,
  }
});

export default mongoose.model("Settings", settingSchema);

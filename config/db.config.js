import mongoose from "mongoose";
import { createDefaultCategory } from "../utils/addUncategorized.js";
import model from "../model/index.js";
import bcrypt from "bcrypt";

const connectDB = async () => {
  try {
    const uri = process.env.MONGO_URI;
    await mongoose.connect(uri).catch((error) => console.log(error));
    const connection = mongoose.connection;
    createDefaultCategory()
    console.log("MONGODB CONNECTED SUCCESSFULLY!");
    const adminEmail = "sunil@digitalwit.in";
    const existingAdmin = await model.UserModel.findOne({ email: adminEmail , isAdmin : true });

    if (!existingAdmin) {
      const hashedPassword = await bcrypt.hash("mitvana@123", 10);
      await model.UserModel.create({
        name: "admin",
        email: adminEmail,
        password: hashedPassword,
        isAdmin : true,
        phone : "1289381902839092"
      });
      console.log("Admin user created successfully!");
    } else {
      console.log("Admin user already exists.");
    }
  } catch (error) {
    console.log(error);
    return error;
  }
};

export default connectDB;

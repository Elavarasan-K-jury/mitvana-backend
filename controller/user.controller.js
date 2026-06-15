import bcrypt from "bcryptjs";
import model from "../model/index.js";
import nodemailer from "nodemailer";
import crypto from "crypto";
import fs from "fs";
import sendMail from "../utils/sendMail.utils.js";
import { fileURLToPath } from "url";
import path from "path";
import { generateToken } from "../utils/jwt.utils.js";

const transporter = nodemailer.createTransport({
  host: process.env.MAIL_HOST, // Use your MAIL_HOST from environment variables
  port: 465, // Standard SMTP port for sending emails
  secure: true, // Set to true for port 465, false for port 587
  requireTLS: true,
  auth: {
    user: process.env.MAIL_USER, // Your IONOS SMTP username
    pass: process.env.MAIL_PASS, // Your IONOS SMTP password
  },
});

// Function to send verification email
const sendVerificationEmail = async (email, verificationCode) => {
  const mailOptions = {
    from: process.env.EMAIL_USER,
    to: email,
    subject: "Email Verification - Mitvana",
    text: `Your verification code is: ${verificationCode}`,
  };
//console.log(mailOptions);

  await transporter.sendMail(mailOptions);
};

const sendResetPasswordEmail = async (email, resetUrl) => {
  const mailOptions = {
    from: process.env.EMAIL_USER,
    to: email,
    subject: "Password Reset Request",
    html: `
      <p>You requested a password reset. Click the link below to reset your password:</p>
      <a href="${resetUrl}">Reset Password</a>
      <p>If you did not request this, please ignore this email.</p>
    `,
  };

  await transporter.sendMail(mailOptions);
};

const generateVerificationCode = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

const registerUser = async (req, res) => {
  console.log("POST /register hit", req.body);
  const { name, email, password, phone } = req.body;
  try {
    // Check if the user already exists
    const existingUser = await model.UserModel.findOne({ email });

    if (existingUser) {
      if (!existingUser.isVerified) {
        // User exists but is not verified, update the verification code and resend the email
        const newVerificationCode = generateVerificationCode();
        existingUser.verificationCode = newVerificationCode;
        await existingUser.save(); // Save the updated user record

        // Resend verification email
        await sendVerificationEmail(email, newVerificationCode);
        return res.status(200).json({
          message:
            "User already registered but not verified. New verification code sent.",
          success: true,
        });
      } else {
        // User is already verified
        return res.status(400).json({
          message: "User is already registered and verified.",
          success: false,
        });
      }
    }


    const existingUserByPhone = await model.UserModel.findOne({ phone });
    if (existingUserByPhone) {
      return res.status(400).json({
        message: "Phone number is already registered.",
        success: false,
      });
    }

    // If user doesn't exist, hash the password and create a new user
    const hashedPassword = await bcrypt.hash(password, 10);
    const verificationCode = generateVerificationCode();
    const user = await model.UserModel.create({
      name,
      email,
      password: hashedPassword,
      phone,
      verificationCode,
    });

    // Send verification email
    await sendVerificationEmail(email, verificationCode);

    res.status(201).json({
      message: "User registered successfully",
      user,
      success: true,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: error.message, success: false });
  }
};

const verifyUserEmail = async (req, res) => {
  const { email, verificationCode } = req.body;
  try {
    const user = await model.UserModel.findOne({ email });
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    if (user.isVerified) {
      return res.status(400).json({ message: "User already verified" });
    }
    if (user.verificationCode !== verificationCode) {
      return res.status(400).json({ message: "Invalid verification code" });
    }

    // Mark user as verified
    user.isVerified = true;
    user.verificationCode = null; // Clear verification code
    await user.save();

    const token = generateToken(user._id);

    const __filename = fileURLToPath(import.meta.url);
    const __dirname = path.dirname(__filename);

    const templatePath = path.join(
      __dirname,
      "../templates",
      "userOnboard.html"
    );

    let emailHtml = fs.readFileSync(templatePath, "utf8");

    emailHtml = emailHtml
      .replace(/{{UserName}}/g, user.name)
      .replace(/{{imagePublicUrl}}/g, process.env.BACKEND_PUBLIC_URL);

    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: user.email,
      subject: "Welcome to Mitvana",
      html: emailHtml,
    };

    // Send the email
    await sendMail.transporter.sendMail(mailOptions);

    res.status(200).json({
      message: "Email verified successfully",
      success: true,
      user,
      token,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Resend verification code
const resendVerificationCode = async (req, res) => {
  const { email } = req.body;
  try {
    const user = await model.UserModel.findOne({ email });
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    if (user.isVerified) {
      return res.status(400).json({ message: "User already verified" });
    }

    // Generate new verification code
    const verificationCode = crypto.randomBytes(3).toString("hex");
    user.verificationCode = verificationCode;
    await user.save();

    // Send new verification email
    await sendVerificationEmail(email, verificationCode);

    res
      .status(200)
      .json({ message: "Verification code resent. Check your email." });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const loginUser = async (req, res) => {
  const { emailOrPhone, password } = req.body;
  const { cartItem, totalCartPrice } = req.body;
  try {
    const user = await model.UserModel.findOne({
      $or: [{ email: emailOrPhone.trim() }, { phone: emailOrPhone.trim() }],
    });
    if (!user) {
      return res
        .status(401)
        .json({ message: "Invalid credentials", success: false });
    }

    if (!user.isVerified) {
      return res.status(401).json({
        message: "Please verify your email before logging in",
        success: false,
      });
    }

    if (user.isBlocked) {
      return res.status(401).json({
        message: "You are Blocked By Admin",
        success: false,
      });
    }

    // Compare the hashed password
    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      return res
        .status(401)
        .json({ message: "Invalid credentials", success: false });
    }

    const token = generateToken(user._id);

    if (cartItem && cartItem.length > 0 && totalCartPrice) {
      const cart = await model.CartModel.findOne({ user: user._id });
      const items = await Promise.all(
        cartItem.map(async (item) => {
          const product = await model.ProductModel.findById(item.productId);
          return {
            product: product,
            quantity: item.quantity,
            selectedColor: item.selectedColor || null,
          };
        })
      );

      if (!cart) {
        await model.CartModel.create({
          user: user._id,
          items: items,
          totalPrice: totalCartPrice,
        });
      } else {
        cart.items = items;
        cart.totalPrice = totalCartPrice;
        await cart.save();
      }
    }

    res.status(200).json({
      message: "User logged in successfully",
      user,
      token,
      success: true,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
const loginAdmin = async (req, res) => {
  const { email, password } = req.body;
  try {

    let admin = await model.UserModel.findOne({ email });


    if (!admin || !admin.isAdmin) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    // Compare the hashed password
    const isMatch = await bcrypt.compare(password, admin.password);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    // Generate JWT token for admin
    const token = generateToken(admin._id);

    res
      .status(200)
      .json({ message: "Admin logged in successfully", admin, token });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const changePasswordAdmin = async (req, res) => {
  try {
    const { password } = req.body;
    const userId = req.user.id;

    const user = await model.UserModel.findById(userId);
    if (!user || !user.isAdmin) {
      return res.status(404).json({ message: "User not found" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);


    user.password = hashedPassword;
    await user.save();

    res.status(200).json({ message: "Password changed successfully" });
  } catch (error) {
    console.log(error)
    res.status(500).json({ message: error.message });
  }
};

const changeEmailAdmin = async (req, res) => {
  try {
    const { email } = req.body;
    const userId = req.user.id;

    const user = await model.UserModel.findById(userId);
    if (!user || !user.isAdmin) {
      return res.status(404).json({ message: "User not found" });
    }
    user.email = email;
    await user.save();

    res.status(200).json({ message: "Email changed successfully" });
  } catch (error) {
    console.log(error)
    res.status(500).json({ message: error.message });
  }
};

const getUserProfile = async (req, res) => {
  try {
    const user = await model.UserModel.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    res.status(200).json(user);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res
        .status(400)
        .json({ message: "Current password and new password are required." });
    }

    if (newPassword.length < 6) {
      return res
        .status(400)
        .json({ message: "New password must be at least 6 characters." });
    }

    const userId = req.user.id;
    const user = await model.UserModel.findById(userId);

    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: "Current password is incorrect." });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    user.password = hashedPassword;
    await user.save();

    res.status(200).json({ message: "Password changed successfully." });
  } catch (error) {
    res.status(500).json({ message: "Server error." });
  }
};

const requestPasswordReset = async (req, res) => {
  const { email } = req.body;
  try {
    const user = await model.UserModel.findOne({
      $or: [{ email }, { phone: email }],
    });

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Generate reset token and expiration (valid for 1 hour)
    const resetToken = crypto.randomBytes(32).toString("hex");
    user.resetPasswordToken = resetToken;
    user.resetPasswordExpires = Date.now() + 3600000; // 1 hour from now
    await user.save();

    // Send reset email
    const resetUrl = `${process.env.FRONTEND_URL}/reset-password?token=${resetToken}&email=${email}`;

    console.log(resetUrl);
    await sendResetPasswordEmail(email, resetUrl);

    res.status(200).json({ message: "Password reset link sent to email" });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Server error" });
  }
};

const resetPassword = async (req, res) => {
  const { email, token, newPassword } = req.body;

  try {
    const user = await model.UserModel.findOne({
      email,
      resetPasswordToken: token,
      resetPasswordExpires: { $gt: Date.now() },
    });

    if (!user) {
      return res.status(400).json({ message: "Invalid or expired token" });
    }

    // Hash new password and save it
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    user.password = hashedPassword;
    user.resetPasswordToken = null;
    user.resetPasswordExpires = null;
    await user.save();

    res.status(200).json({ message: "Password reset successful" });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Server error" });
  }
};

const updateAddress = async (req, res) => {
  try {
    const {
      address,
      address2,
      city,
      state,
      phoneNumber,
      firstName,
      lastName,
      postalCode,
      country,
      shippingNote,
      addressId,
      addressType,
      companyName,
      emailId,
    } = req.body;

    const userId = req.user.id;
    console.log("✌️req.user --->", req.user);

    // Find the user by their ID
    const user = await model.UserModel.findById(userId);
    console.log("✌️user --->", user);

    if (!user) {
      return res.status(400).json({ message: "User not found." });
    }

    // Create the address object
    const newAddress = {
      address,
      address2,
      city,
      state,
      phoneNumber,
      firstName,
      lastName,
      postalCode,
      country,
      shippingNote,
      addressType,
      companyName,
      alternatePhone : emailId,
    };

    user.address = user.address || [];

    if (addressId) {
      // Update existing address if addressId is provided
      const addressIndex = user.address.findIndex((addr) => {
        return addr._id.toString() === addressId;
      });

      if (addressIndex != -1) {
        user.address[addressIndex] = {
          ...user.address[addressIndex],
          ...newAddress,
        };
      } else {
        return res.status(400).json({ message: "Address not found." });
      }
    } else {
      // Add new address
      user.address.push(newAddress);
    }

    // Save the updated user document
    await user.save();

    res.status(200).json({ message: "Address updated successfully", user });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

const deleteAddress = async (req, res) => {
  try {
    const { addressId } = req.params;
    const userId = req.user.id;

    // Find the user by their ID
    const user = await model.UserModel.findById(userId);

    if (!user) {
      return res
        .status(404)
        .json({ message: "User not found.", success: false });
    }

    // Find the address by addressId
    const addressIndex = user.address.findIndex(
      (addr) => addr._id.toString() === addressId
    );

    if (addressIndex === -1) {
      return res
        .status(404)
        .json({ message: "Address not found.", success: false });
    }

    // Remove the address from the user's address list
    user.address.splice(addressIndex, 1);

    // Save the updated user document
    await user.save();

    res
      .status(200)
      .json({ message: "Address deleted successfully", user, success: true });
  } catch (error) {
    console.log(error);
    res
      .status(500)
      .json({ message: "Server error", error: error.message, success: false });
  }
};

const getAllUsers = async (req, res) => {
  try {
    const user = await model.UserModel.find();
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    res.status(200).json(user);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const blockUnBlockUserByAdmin = async (req, res) => {
  try {
    const { block, userId } = req.body;

    const user = await model.UserModel.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    user.isBlocked = block;

    await user.save();

    res.status(200).json(user);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const updateUserProfile = async (req, res) => {
  try {
    const allowedFields = ["name", "phone", "email"];
    const updates = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ message: "No valid fields to update" });
    }

    const user = await model.UserModel.findByIdAndUpdate(
      req.user.id,
      updates,
      { new: true }
    );
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    res.status(200).json({ message: "User updated successfully", user });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const deleteUser = async (req, res) => {
  try {
    await model.UserModel.findByIdAndDelete(req.params.id);
    res.status(200).json({ message: "User deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getAddress = async (req, res) => {
  try {
    const user = await model.UserModel.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    res.status(200).json(user);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const postUserToBlocked = async (req, res) => {
  try {
    const user = await model.UserModel.findByIdAndUpdate(
      req.params.id,
      { isBlocked: true },
      { new: true }
    );
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    res.status(200).json({ message: "User blocked successfully", user });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const deleteParticularUser = async (req, res) => {
  try {
    await model.UserModel.findByIdAndDelete(req.params.id);
    res.status(200).json({ message: "User deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export default {
  registerUser,
  loginUser,
  verifyUserEmail,
  resendVerificationCode,
  loginAdmin,
  getAllUsers,
  getUserProfile,
  updateUserProfile,
  deleteUser,
  blockUnBlockUserByAdmin,
  updateAddress,
  changePassword,
  getAddress,
  deleteAddress,
  requestPasswordReset,
  resetPassword,
  postUserToBlocked,
  deleteParticularUser,
  changePasswordAdmin,
  changeEmailAdmin
};

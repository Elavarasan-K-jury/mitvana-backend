import express from "express";
import controller from "../controller/index.js";
import {
  AdminValidation,
  JWTValidation,
} from "../middlewares/jwt.middleware.js";

const router = express.Router();

// User Registration
router.post("/register", controller.user.registerUser);

// Verify User Email
router.post("/verify-email", controller.user.verifyUserEmail);

router.post("/request-password-reset", controller.user.requestPasswordReset);
router.post("/reset-password", controller.user.resetPassword);
// Resend Verification Code
router.post(
  "/resend-verification-code",
  controller.user.resendVerificationCode
);

// User Login
router.post("/login", controller.user.loginUser);

// Admin Login
router.post("/admin/login", controller.user.loginAdmin);

router.post(
  "/admin/change-password",
  JWTValidation,
  AdminValidation,
  controller.user.changePasswordAdmin
);

router.post(
  "/admin/change-email",
  JWTValidation,
  AdminValidation,
  controller.user.changeEmailAdmin
);



// Get User Profile
router.get("/profile", JWTValidation, controller.user.getUserProfile);
router.get("/", JWTValidation, AdminValidation, controller.user.getAllUsers);

// Update Billing and Shipping Address
router.put("/address", JWTValidation, controller.user.updateAddress);

// Change Password
router.put("/change-password", JWTValidation, controller.user.changePassword);

// Update User Profile
router.put("/profile", JWTValidation, controller.user.updateUserProfile);

// Delete User Account
router.delete("/delete/:id", JWTValidation, controller.user.deleteUser);

router.get("/address", JWTValidation, controller.user.getAddress);
router.delete(
  "/address/:addressId",
  JWTValidation,
  controller.user.deleteAddress
);

router.post(
  "/admin/block-unblock",
  JWTValidation,
  AdminValidation,
  controller.user.blockUnBlockUserByAdmin
);

router.delete(
  "/delete-user/:id",
  JWTValidation,
  AdminValidation,
  controller.user.deleteParticularUser
);

router.post(
  "/block-user/:id",
  JWTValidation,
  AdminValidation,
  controller.user.postUserToBlocked
);

export default router;


import express from "express";
import controller from "../controller/index.js";
import {
  AdminValidation,
  JWTValidation,
} from "../middlewares/jwt.middleware.js"; // Optional: If you need authorization

const router = express.Router();

router.get("/", JWTValidation, controller.coupon.getCouponCodes); // Fetch all coupon codes (authenticated)
router.get("/:id", JWTValidation, controller.coupon.getCouponCodeById); // Fetch a single coupon code by ID (authenticated)
router.post(
  "/",
  JWTValidation,
  AdminValidation,
  controller.coupon.createCouponCode
); // Create a new coupon code (Admin only)
router.put(
  "/:id",
  JWTValidation,
  AdminValidation,
  controller.coupon.updateCouponCode
); // Update a coupon code by ID
router.delete(
  "/:id",
  JWTValidation,
  AdminValidation,
  controller.coupon.deleteCouponCode
); // Delete a coupon code by ID (Admin only)

router.post("/apply", controller.coupon.applyCouponCode);
router.post("/iscoupon", controller.coupon.validateCouponCode);

export default router;

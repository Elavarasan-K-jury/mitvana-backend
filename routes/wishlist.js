// routes/wishlist.routes.js
import express from "express";
import controller from "../controller/index.js";
import { JWTValidation } from "../middlewares/jwt.middleware.js";

const router = express.Router();

router.get("/", JWTValidation, controller.wishlist.getWishlist);
router.post("/add", JWTValidation, controller.wishlist.addToWishlist);
router.delete(
  "/remove/:productId",
  JWTValidation,
  controller.wishlist.removeFromWishlist
);

export default router;

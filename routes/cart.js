import express from "express";
import controller from "../controller/index.js";
import { JWTValidation } from "../middlewares/jwt.middleware.js";

const router = express.Router();

// Get user's cart
router.get("/", JWTValidation, controller.cart.getUserCart);

// Add item to cart
router.post("/", JWTValidation, controller.cart.addItemToCart);

// Update item quantity in cart
router.put("/:itemId", JWTValidation, controller.cart.updateItemQuantity);

// Remove item from cart
router.delete("/delete/:itemId", JWTValidation, controller.cart.removeItemFromCart);

// Clear the cart
router.delete("/", JWTValidation, controller.cart.clearCart);

router.post("/product/is-present", JWTValidation, controller.cart.isItemInCart);


export default router;

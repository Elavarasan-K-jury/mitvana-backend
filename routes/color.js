import express from "express";
import controller from "../controller/index.js";
import {
  AdminValidation,
  JWTValidation,
} from "../middlewares/jwt.middleware.js"; // Optional: If you need authorization

const router = express.Router();

// Routes for CRUD operations on the Color model
router.get("/", controller.color.getColors); // Get all colors
router.get("/:id", controller.color.getColorById); // Get color by ID
router.get("/parent/:parentColor", controller.color.getChildColorsByParent); // Get child colors by parentColor
router.post("/", JWTValidation, AdminValidation, controller.color.createColor); // Create a new color
router.put("/:id", JWTValidation, AdminValidation, controller.color.updateColor); // Update a color by ID
router.delete(
  "/:id",
  JWTValidation,
  AdminValidation,
  controller.color.deleteColor
); // Delete a color by ID

export default router;

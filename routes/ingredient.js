// routes/ingredients.routes.js
import express from "express";
import controller from "../controller/index.js";
import {
  AdminValidation,
  JWTValidation,
} from "../middlewares/jwt.middleware.js"; // Optional: If you need authorization
import upload from "../utils/multer.utils.js";

const router = express.Router();

// Get all ingredients
router.get("/", controller.ingredients.getIngredients);

// Get ingredient by ID
router.get("/:id", controller.ingredients.getIngredientById);

// Create a new ingredient
router.post(
  "/",
  JWTValidation,
  AdminValidation,
  upload.single("image"),
  controller.ingredients.createIngredient
);

// Update an ingredient by ID
router.put(
  "/:id",
  JWTValidation,
  AdminValidation,
  upload.single("image"),
  controller.ingredients.updateIngredient
);

// Delete an ingredient by ID
router.delete(
  "/:id",
  JWTValidation,
  AdminValidation,
  controller.ingredients.deleteIngredient
);

export default router;

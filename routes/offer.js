import express from "express";
import controller from "../controller/index.js";
import {
  AdminValidation,
  JWTValidation,
} from "../middlewares/jwt.middleware.js"; // Optional: If you need authorization

const router = express.Router();

router.get("/", controller.offer.getOffer); // Fetch all oders
router.get("/:id", controller.offer.getOfferById); 
router.get("/product/:id", controller.offer.getOfferByProduct); 

router.post(
  "/",
  JWTValidation,
  AdminValidation,
  controller.offer.createOffer
); // Create a new oder (Admin only)
router.put(
  "/:id",
  JWTValidation,
  AdminValidation,
  controller.offer.updateOffer
); // Update a oder by ID
router.delete(
  "/:id",
  JWTValidation,
  AdminValidation,
  controller.offer.deleteOffer
); // Delete a oder by ID (Admin only)

export default router;

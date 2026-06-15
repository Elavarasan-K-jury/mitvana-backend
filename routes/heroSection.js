import express from "express";
import controller from "../controller/index.js";
import {
  JWTValidation,
  AdminValidation,
} from "../middlewares/jwt.middleware.js";
import upload from "../utils/multer.utils.js";

const router = express.Router();

// Route to upload hero images
router.post(
    "/upload-hero-images",
    JWTValidation,
    AdminValidation,
    upload.fields([
      { name: "new_images[]", maxCount: 10 }, // Handle new images
    ]),
    controller.heroImages.uploadHeroImages
  );
  

router.get(
  "/get-hero-images",
  controller.heroImages.getHeroImages
);

export default router;

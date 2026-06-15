// routes/category.routes.js
import express from "express";
import controller from "../controller/index.js";
import {
  AdminValidation,
  JWTValidation,
} from "../middlewares/jwt.middleware.js"; // Optional: If you need authorization
import upload from "../utils/multer.utils.js";

const router = express.Router();

router.get("/", controller.category.getCategories);
router.get("/:id", controller.category.getCategoryById);
router.post(
  "/",
  JWTValidation,
  AdminValidation,
  upload.single("file"),
  controller.category.createCategory
);

router.post(
  "/admin/change-visibility",
  JWTValidation,
  AdminValidation,
  controller.category.updateCategoryVisibility
);
router.put(
  "/:id",
  JWTValidation,
  AdminValidation,
  upload.single("file"),
  controller.category.updateCategory
);
router.delete(
  "/:id",
  JWTValidation,
  AdminValidation,
  controller.category.deleteCategory
);

router.post(
  "/AddPageCategory",
  JWTValidation,
  AdminValidation,
  controller.category.AddPageCategory
)

router.get(
  "/PageCategory",
  JWTValidation,
  AdminValidation,
  controller.category.getPageCategories
)

export default router;

import express from "express";
import controller from "../controller/index.js";
import {
  AdminValidation,
  JWTValidation,
  optionalJWTValidation,
} from "../middlewares/jwt.middleware.js";
import upload from "../utils/multer.utils.js";
import uploadEdit from "../utils/editMulter.utils.js";

const router = express.Router();

// Add a new product
router.post(
  "/",
  JWTValidation,
  AdminValidation,
  upload.fields([
    { name: "images", maxCount: 10 }, // Multiple product images
    { name: "howToUseImage", maxCount: 1 }, // Single image for howToUseImage
    { name: "thumbnail", maxCount: 1 },
  ]),
  controller.product.addProduct
);

// Get all products
router.get("/", controller.product.getAllProducts);
router.get("/admin/related", controller.product.getProductForRelated);

// Get a single product by ID
router.get("/:id", controller.product.getProductById);
router.get("/admin/:id", controller.product.getProductByIdForAdmin);

// Update a product by ID
router.put(
  "/:id",
  JWTValidation,
  AdminValidation,
  uploadEdit.fields([
    { name: "images", maxCount: 10 }, // Multiple product images
    { name: "howToUseImage", maxCount: 1 }, // Single image for howToUseImage
    { name: "thumbnail", maxCount: 1 },
  ]),
  controller.product.updateProduct
);

// Delete a product by ID
router.delete(
  "/delete-product/:id",
  JWTValidation,
  AdminValidation,
  controller.product.deleteProduct
);

router.get(
  "/duplicate-product/:id",
  JWTValidation,
  AdminValidation,
  controller.product.duplicateProduct
);

// Search products
router.get("/search", controller.product.searchProducts);

router.get(
  "/admin/all/products",
  JWTValidation,
  AdminValidation,
  controller.product.getAllProductsForAdmin
);

// Filter products
router.get("/filter", controller.product.filterProducts);

// Sort products
router.get("/sort", controller.product.sortProducts);

// Get products by category
router.get("/category/:categoryId", controller.product.getProductsByCategoryURL);
router.get("/category-url/:categoryId", controller.product.getProductsByCategoryId);


// Get uniques sizes
router.get("/size/unique-size", controller.product.getUniquesSizes);

// Get featured products
router.get("/homepage/arrival-trending", controller.product.getNewArrivalTrendingProduct);

// Get reviews for a product
router.get("/:id/reviews" , optionalJWTValidation, controller.product.getProductReviews);

router.get("/reviews/get-reviews", controller.product.getAllReviews);
router.post(
  "/reviews/approve-reviews/:reviewId",
  JWTValidation,
  AdminValidation,
  controller.product.approveOrRejectReview
);

// Add a review for a product
router.post(
  "/:id/reviews",
  JWTValidation,
  upload.fields([
    { name: "reviewImage", maxCount: 1 },
    { name: "reviewVideo", maxCount: 1 },
  ]),
  controller.product.addProductReview
);

router.delete(
  "/reviews/delete-reviews/:id",
  JWTValidation,
  AdminValidation,
  controller.product.deleteProductReview
);

router.post(
  "/post-visibilty",
  JWTValidation,
  AdminValidation,
  controller.product.postProductVisibility
);

export default router;

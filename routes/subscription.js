import express from "express";
import controller from "../controller/index.js";
import {
  AdminValidation,
  JWTValidation,
} from "../middlewares/jwt.middleware.js";

const router = express.Router();

router.post("/user-email", controller.subscription.postSubscriptionEmail);
router.get(
  "/get-user",
  JWTValidation,
  AdminValidation,
  controller.subscription.getAllSubscriptionEmail
);

router.put(
  "/edit-user/:id",
  JWTValidation,
  AdminValidation,
  controller.subscription.editSubscriptionEmail
);
router.delete(
  "/delete-user/:id",
  JWTValidation,
  AdminValidation,
  controller.subscription.deleteSubscriptionEmail
);

export default router;

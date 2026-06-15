import express from "express";
import controller from "../controller/index.js";
import {
  AdminValidation,
  JWTValidation,
} from "../middlewares/jwt.middleware.js"; // Optional: If you need authorization

const router = express.Router();

router.post("/charges/detail", controller.pincode.getPincodeDetail);

export default router;

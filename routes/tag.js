import express from "express";
import controller from "../controller/index.js";
import {
  AdminValidation,
  JWTValidation,
} from "../middlewares/jwt.middleware.js"; // Optional: If you need authorization

const router = express.Router();

router.get("/", controller.tag.getTags);
router.get("/:id", controller.tag.getTagById);
router.post("/", JWTValidation, AdminValidation, controller.tag.createTag);
router.put("/:id", JWTValidation, AdminValidation, controller.tag.updateTag);
router.delete("/:id", JWTValidation, AdminValidation, controller.tag.deleteTag);

export default router;

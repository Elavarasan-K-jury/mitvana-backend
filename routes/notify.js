import express from "express";
import controller from "../controller/index.js";

const router = express.Router();

router.post("/user-email", controller.notify.postNotifyMeEmail);

export default router;

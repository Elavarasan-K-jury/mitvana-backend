import express from "express";
import controller from "../controller/index.js";
import {
  AdminValidation,
  JWTValidation,
} from "../middlewares/jwt.middleware.js";
import model from "../model/index.js";
import sendMail from "../utils/sendMail.utils.js";

const router = express.Router();

// Add or update shipping charges
router.post(
  "/shipping-charges",
  JWTValidation,
  AdminValidation,
  controller.settings.addOrUpdateShippingCharges
);

// Get shipping charges
router.get("/shipping-charges", controller.settings.getShippingCharge);

router.post("/contact", async (req, res) => {
  try {
    const { name, email, phone, subject, message } = req.body;

    if (!name || !email || !message) {
      return res
        .status(400)
        .json({ error: "Name, email, and message are required." });
    }

    const setting = await model.SettingsModel.findOne();

    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: setting?.adminEmail || "info@matxinlabs.com",
      subject: subject || "Customer Query",
      html: `<p><strong>Name:</strong> ${name}</p>
             <p><strong>Email:</strong> ${email}</p>
             <p><strong>Phone:</strong> ${phone || "N/A"}</p>
             <p><strong>Subject:</strong> ${subject || "No Subject"}</p>
             <p><strong>Message:</strong> ${message}</p>`,
    };

    await sendMail.transporter.sendMail(mailOptions);

    res.json({
      success: true,
      message: "Message received. We will contact you soon!",
    });
  } catch (error) {
    console.error("Contact email error:", error);
    res.status(500).json({ success: false, message: "Failed to send message. Please try again later." });
  }
});

export default router;

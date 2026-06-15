import nodemailer from "nodemailer";
import path from "path";

const transporter = nodemailer.createTransport({
  host: process.env.MAIL_HOST, // Use your MAIL_HOST from environment variables
  port: 465, // Standard SMTP port for sending emails
  secure: true, // Set to true for port 465, false for port 587
  requireTLS: true,
  auth: {
    user: process.env.MAIL_USER, // Your IONOS SMTP username
    pass: process.env.MAIL_PASS, // Your IONOS SMTP password
  },
});

const handlebarOptions = {
  viewEngine: {
    partialsDir: path.resolve("./views/"),
    defaultLayout: false,
  },
  viewPath: path.resolve("./views/"),
};

export default { transporter, handlebarOptions };


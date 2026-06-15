import "dotenv/config";
import express from "express";
import http from "http";
import cors from "cors";
import mongoose from "mongoose";
import AppError from "./utils/error.utils.js";
import routes from "./routes/index.js";
import errorHandlingMiddleware from "./middlewares/errorhandler.middleware.js";
import connectDB from "./config/db.config.js";
import serveIndex from "serve-index";
import morgan from "morgan";
import { checkAbandonedCarts } from "./cron/abondenedCart.cron.js";
import cron from "node-cron";
import { pagination } from "./utils/pagination.js";
import { updateTrackingStatus } from "./cron/tracking.cron.js";

const app = express();
app.disable("x-powered-by");

const port = Number(process.env.PORT) || 5000;
const server = http.createServer(app);

app.use(morgan("dev"));
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(pagination);
app.use("/public", express.static("public"));
app.use("/public", serveIndex("public"));
app.use("/api/v1", routes);

// catch 404 and forward to error handler
app.all("*", (req, _res, next) => {
  console.log(`Endpoint accessed: ${req.method} ${req.originalUrl}`);
  next(new AppError("Not found", 404));
});

cron.schedule("0 12 * * *", () => {
  checkAbandonedCarts().catch((err) => console.error("Abandoned cart cron error:", err));
});

cron.schedule("0 8 * * *", () => {
  updateTrackingStatus().catch((err) => console.error("Tracking cron error:", err));
});

cron.schedule("0 20 * * *", () => {
  updateTrackingStatus().catch((err) => console.error("Tracking cron error:", err));
});

app.use(errorHandlingMiddleware);

process.on("unhandledRejection", (reason, promise) => {
  console.error("UNHANDLED REJECTION:", reason);
});

process.on("uncaughtException", (err) => {
  console.error("UNCAUGHT EXCEPTION:", err);
  process.exit(1);
});

const gracefulShutdown = async (signal) => {
  console.log(`${signal} received. Shutting down gracefully...`);
  server.close(async () => {
    await mongoose.connection.close();
    console.log("MongoDB connection closed.");
    process.exit(0);
  });
};

process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
process.on("SIGINT", () => gracefulShutdown("SIGINT"));

connectDB().then(() => {
  server.listen(port, () => {
    console.log(`server running on ${port}`);
  });
});

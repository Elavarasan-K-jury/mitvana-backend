import express from "express";
import controller from "../controller/index.js";
import {
  AdminValidation,
  JWTValidation,
} from "../middlewares/jwt.middleware.js";

const router = express.Router();

// View or edit cart
router.get("/cart", JWTValidation, controller.order.viewOrEditCart);
router.post("/cart", JWTValidation, controller.order.updateCart);

// Add or update shipping address
router.post("/address", JWTValidation, controller.order.addOrUpdateAddress);

// Create Order
router.post("/", JWTValidation, controller.order.createOrder);
router.post(
  "/get-price/pincode/:orderId",
  JWTValidation,
  controller.order.getShippingPriceIfAddressChanged,
);

router.post(
  "/order-address/id/order/:orderId",
  JWTValidation,
  controller.order.addOrderAddress,
);
router.get(
  "/razorpay-order/:orderId",
  JWTValidation,
  controller.order.makeOrderForRazorpay,
);

router.get(
  "/generate-invoice/:orderId",
  JWTValidation,
  controller.order.getOrderInvoiceLink,
);

router.get("/:orderId", JWTValidation, controller.order.getOrderByOrderId);
router.post("/cancel-order/user", JWTValidation, controller.order.cancelOrder);

router.get("/", JWTValidation, AdminValidation, controller.order.getOrders);
router.get(
  "/user/all-order",
  JWTValidation,
  controller.order.getOrdersByUserId,
);

router.post(
  "/cancel-order/admin/cancel",
  JWTValidation,
  AdminValidation,
  controller.order.cancelOrderByAdmin,
);

router.get(
  "/get-order/search",
  JWTValidation,
  AdminValidation,
  controller.order.searchFilterInOrder,
);

router.post(
  "/change-status/manual",
  JWTValidation,
  AdminValidation,
  controller.order.changeOrderStatus,
);

router.get(
  "/get-order/for/payment",
  JWTValidation,
  controller.order.getOrdersForPaymentPage,
);

router.post(
  "/shipment/order-tracking",
  JWTValidation,
  controller.order.orderShipmentDetails,
);

export default router;

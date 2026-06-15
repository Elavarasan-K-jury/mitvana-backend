import path from "path";
import model from "../model/index.js";
import { logEvent } from "../services/activityLog.services.js";
import Razorpay from "razorpay";
import fs from "fs";
import sendMail from "../utils/sendMail.utils.js";
import { generateInvoicePDF } from "../utils/generateInvoice.utils.js";
import { fileURLToPath } from "url";
import { sendOrderStatusUpdateEmail } from "../utils/sendOrderStatusUpdate.js";
import {
  createShippmentBlueDart,
  trackShipmentBlueDart,
} from "../utils/bluedartApi.utils.js";

var instance = new Razorpay({
  key_id: process.env.RAZORPAY_KEY,
  key_secret: process.env.RAZORPAY_SECRET,
});

const viewOrEditCart = async (req, res) => {
  try {
    const cart = await model.CartModel.findOne({ user: req.user.id }).populate(
      "items.product",
    );
    if (!cart) {
      await logEvent(
        req.user.id,
        "View Cart Failed",
        "Cart not found",
        {},
        "Failure",
      );
      return res.status(404).json({ message: "Cart not found" });
    }
    await logEvent(
      req.user.id,
      "View Cart Success",
      "Cart retrieved successfully",
      { cart },
    );
    res.status(200).json(cart);
  } catch (error) {
    await logEvent(
      req.user.id,
      "View Cart Failed",
      error.message,
      {},
      "Failure",
    );
    res.status(500).json({ message: error.message });
  }
};

const updateCart = async (req, res) => {
  const { items } = req.body; // Expecting an array of { productId, quantity } objects
  try {
    const cart = await model.CartModel.findOne({ user: req.user.id });
    if (!cart) {
      await logEvent(
        req.user.id,
        "Update Cart Failed",
        "Cart not found",
        { items },
        "Failure",
      );
      return res.status(404).json({ message: "Cart not found" });
    }

    cart.items = items;
    await cart.save();
    await logEvent(
      req.user.id,
      "Update Cart Success",
      "Cart updated successfully",
      { items },
    );
    res.status(200).json({ message: "Cart updated successfully", cart });
  } catch (error) {
    await logEvent(
      req.user.id,
      "Update Cart Failed",
      error.message,
      { items },
      "Failure",
    );
    res.status(500).json({ message: error.message });
  }
};

const addOrUpdateAddress = async (req, res) => {
  const { address } = req.body; // Address object
  try {
    const user = await model.UserModel.findById(req.user.id);
    if (!user) {
      await logEvent(
        req.user.id,
        "Update Address Failed",
        "User not found",
        { address },
        "Failure",
      );
      return res.status(400).json({ message: "User not found" });
    }

    user.address = address; // Update the address field in the user document
    await user.save();
    await logEvent(
      req.user.id,
      "Update Address Success",
      "Address saved successfully",
      { address },
    );
    res
      .status(200)
      .json({ message: "Address saved successfully", address: user.address });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

function getRandomFourDigitNumber() {
  return Math.floor(1000 + Math.random() * 9000);
}
const createOrder = async (req, res) => {
  try {
    const { id } = req.user;

    const { couponCode } = req.body;

    const userCart = await model.CartModel.findOne({ user: id }).populate("items.product");

    if (!userCart || !userCart.items?.length) {
      return res.status(400).json({ message: "Cart is empty" });
    }

    for (const item of userCart.items) {
      if (item.product && item.quantity > item.product.stock) {
        return res.status(400).json({
          message: `Insufficient stock for "${item.product.productTitle}". Available: ${item.product.stock}, requested: ${item.quantity}`,
        });
      }
    }

    const adminSetting = await model.SettingsModel.findOne();

    const minCartValueForFreeShipping = adminSetting
      ? adminSetting.minCartValueForFreeShipping
      : 1000;

    let shippingPrice =
      userCart.totalPrice >= minCartValueForFreeShipping ? 0 : 59;

    let coupon = null;
    let discountPrice = 0;

    if (couponCode) {
      coupon = await model.CouponCodeModel.findOne({
        couponCode: { $regex: new RegExp(couponCode, "i") },
        expirationDate: { $gte: new Date() },
      });

      if (
        coupon &&
        userCart.totalPrice >= coupon.minCartValue &&
        coupon.maximumRedemptions > coupon.timesRedeemed
      ) {
        discountPrice = (userCart.totalPrice * coupon.discountPercentage) / 100;
        // Ensure the discount does not exceed maximumRedemptions
        // discountPrice = Math.min(calculatedDiscount, coupon.maximumRedemptions);
        await model.CouponCodeModel.updateOne(
          { _id: coupon._id },
          { $inc: { timesRedeemed: 1 } },
        );
      }
    }

    const digit = getRandomFourDigitNumber();
    const obj = {
      user: id,
      orderItems: userCart.items,
      itemsPrice: userCart.totalPrice,
      shippingPrice,
      discountPrice,
      totalPrice: userCart.totalPrice + shippingPrice - discountPrice,
      isPaid: false,
      orderStatus: "Order Created",
      orderID: `#${digit}`,
      paymentResult: {
        status: "Pending Payment",
      },
    };

    if (coupon) {
      obj.couponId = coupon ? coupon._id : "";
    }

    const order = await model.OrderModel.create(obj);

    res.status(200).json({ message: "Order Created", order });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: error.message });
  }
};

function formatDate(dateString) {
  const date = new Date(dateString);
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

const getShippingPriceIfAddressChanged = async (req, res) => {
  try {
    const { addressId } = req.body;
    const { orderId } = req.params;
    const { id } = req.user;
    const userCart = await model.CartModel.findOne({ user: id });
    const order = await model.OrderModel.findById(orderId).populate("user");
    const user = await model.UserModel.findById(id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const selectedAddress = user.address.find(
      (addr) => addr._id.toString() === addressId,
    );

    if (!selectedAddress) {
      return res.status(404).json({ message: "Address not found" });
    }

    const { postalCode } = selectedAddress;

    const pincodeDetailDoc = await model.PincodeModel.findOne({
      Pincode: parseInt(postalCode),
    });

    const adminSetting = await model.SettingsModel.findOne();

    const minCartValueForFreeShipping = adminSetting
      ? adminSetting.minCartValueForFreeShipping
      : 1000;

    let shippingCharges = 0;
    // if (pincodeDetailDoc.Service === "EDL") {
    //   shippingCharges = 1440;
    // } else if (pincodeDetailDoc.Service === "Yes") {
    //   shippingCharges =
    //     userCart.totalPrice >= minCartValueForFreeShipping ? 0 : 40;
    // }

    shippingCharges =
      userCart.totalPrice >= minCartValueForFreeShipping ? 0 : 59;

    const updatedTotalPrice =
      userCart.totalPrice + shippingCharges - (order?.discountPrice || 0);

    order.shippingPrice = shippingCharges;
    order.totalPrice = updatedTotalPrice;

    await order.save();
    res
      .status(200)
      .json({ message: "Address saved successfully", shippingCharges });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: error.message });
  }
};

const formatDate2 = (date) => {
  const day = String(date.getDate()).padStart(2, "0"); // Get day and pad with 0 if single digit
  const month = String(date.getMonth() + 1).padStart(2, "0"); // Get month (0-indexed) and pad
  const year = date.getFullYear(); // Get full year
  return `${day}/${month}/${year}`;
};

const addOrderAddress = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { id } = req.user;

    const { addressId, paymentId } = req.body;

    const order = await model.OrderModel.findById(orderId).populate("user");

    const user = await model.UserModel.findById(id);

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const selectedAddress = user.address.find(
      (addr) => addr._id.toString() === addressId,
    );

    if (!selectedAddress) {
      return res.status(404).json({ message: "Address not found" });
    }

    const { address, city, state, postalCode, country } = selectedAddress;

    const obj = selectedAddress;

    const generateInvoiceNumber = (orderId) => {
      const date = new Date();
      const formattedDate = `${date.getFullYear()}${(
        "0" +
        (date.getMonth() + 1)
      ).slice(-2)}${("0" + date.getDate()).slice(-2)}`;
      return `INV-${formattedDate}-${orderId.substring(0, 6).toUpperCase()}`;
    };

    const invoiceNumber = generateInvoiceNumber(order.orderID);

    if (paymentId) {
      const paymentObj = {
        id: paymentId,
        status: "Success",
        update_time: new Date(new Date().getTime() + 5.5 * 60 * 60 * 1000), // UTC+5:30 time
      };

      order.paymentResult = paymentObj;
      order.orderStatus = "Order Placed";
      order.paymentMethod = "online";
      order.isPaid = true;

      for (const product of order?.orderItems) {
        await model.ProductModel.findByIdAndUpdate(product?.product?._id, {
          $inc: { stock: -product.quantity },
        });
      }

      const __filename = fileURLToPath(import.meta.url);
      const __dirname = path.dirname(__filename);

      const templatePath = path.join(
        __dirname,
        "../templates",
        "orderConfirmation.html",
      );

      let emailHtml = fs.readFileSync(templatePath, "utf8");

      let orderItemsHtml = "";
      order?.orderItems?.forEach((item) => {
        const totalPrice =
          (item?.product?.discountedPrice
            ? parseFloat(item.product.discountedPrice)
            : parseFloat(item.product.price)) * item.quantity;
        orderItemsHtml += `
        <table align="center" border="0" cellpadding="0" cellspacing="0" class="row row-8"
                        role="presentation" style="mso-table-lspace: 0pt; mso-table-rspace: 0pt;" width="100%">
                        <tbody>
                            <tr>
                                <td>
                                    <table align="center" border="0" cellpadding="0" cellspacing="0" class="row-content"
                                        role="presentation"
                                        style="mso-table-lspace: 0pt; mso-table-rspace: 0pt; background-color: #FFFFFF; color: #333; width: 650px; margin: 0 auto;"
                                        width="650">
                                        <tbody>
                                            <tr>
                                                <td class="column column-1"
                                                    style="mso-table-lspace: 0pt; mso-table-rspace: 0pt; font-weight: 400; text-align: left; padding-bottom: 5px; padding-top: 5px; vertical-align: top; border-top: 0px; border-right: 0px; border-bottom: 0px; border-left: 0px;"
                                                    width="25%">
                                                    <table border="0" cellpadding="0" cellspacing="0"
                                                        class="image_block block-1" role="presentation"
                                                        style="mso-table-lspace: 0pt; mso-table-rspace: 0pt;"
                                                        width="100%">
                                                        <tr>
                                                            <td class="pad"
                                                                style="width:100%;padding-right:0px;padding-left:0px;">
                                                                <div align="center" class="alignment"
                                                                    style="line-height:10px">
                                                                    <div style="max-width: 130.4px;"><img alt="Image"
                                                                            height="auto" src=${
                                                                              process
                                                                                .env
                                                                                .BACKEND_URL +
                                                                              item
                                                                                ?.product
                                                                                ?.thumbnail
                                                                            }
                                                                            style="display: block; height: auto; border: 0; width: 100%;"
                                                                            title="Image" width="130.4" /></div>
                                                                </div>
                                                            </td>
                                                        </tr>
                                                    </table>
                                                </td>
                                                <td class="column column-2"
                                                    style="mso-table-lspace: 0pt; mso-table-rspace: 0pt; font-weight: 400; text-align: left; border-right: 1px dotted #E8E8E8; padding-bottom: 35px; padding-top: 30px; vertical-align: top; border-top: 0px; border-bottom: 0px; border-left: 0px;"
                                                    width="25%">
                                                    <table border="0" cellpadding="0" cellspacing="0"
                                                        class="paragraph_block block-1" role="presentation"
                                                        style="mso-table-lspace: 0pt; mso-table-rspace: 0pt; word-break: break-word;"
                                                        width="100%">
                                                        <tr>
                                                            <td class="pad"
                                                                style="padding-bottom:5px;padding-right:10px;padding-top:10px;">
                                                                <div
                                                                    style="color:#555555;font-family:'Lato', Tahoma, Verdana, Segoe, sans-serif;font-size:16px;line-height:120%;text-align:left;mso-line-height-alt:19.2px;">
                                                                    <p style="margin: 0; word-break: break-word;"><span
                                                                            style="word-break: break-word; color: rgb(33,144,227);"><strong>${
                                                                              item
                                                                                ?.product
                                                                                ?.productTitle
                                                                            }</strong></span>
                                                                    </p>
                                                                </div>
                                                            </td>
                                                        </tr>
                                                    </table>
                                                </td>
                                                <td class="column column-3"
                                                    style="mso-table-lspace: 0pt; mso-table-rspace: 0pt; font-weight: 400; text-align: left; border-right: 1px dotted #E8E8E8; padding-bottom: 5px; padding-top: 55px; vertical-align: top; border-top: 0px; border-bottom: 0px; border-left: 0px;"
                                                    width="25%">
                                                    <table border="0" cellpadding="0" cellspacing="0"
                                                        class="paragraph_block block-1" role="presentation"
                                                        style="mso-table-lspace: 0pt; mso-table-rspace: 0pt; word-break: break-word;"
                                                        width="100%">
                                                        <tr>
                                                            <td class="pad"
                                                                style="padding-bottom:10px;padding-left:10px;padding-right:10px;">
                                                                <div
                                                                    style="color:#555555;font-family:'Lato', Tahoma, Verdana, Segoe, sans-serif;font-size:20px;line-height:120%;text-align:center;mso-line-height-alt:24px;">
                                                                    <p style="margin: 0; word-break: break-word;"><span
                                                                            style="word-break: break-word;"><strong>${
                                                                              item?.quantity
                                                                            }</strong></span>
                                                                    </p>
                                                                </div>
                                                            </td>
                                                        </tr>
                                                    </table>
                                                    <div class="spacer_block block-2"
                                                        style="height:50px;line-height:50px;font-size:1px;"> </div>
                                                </td>
                                                <td class="column column-4"
                                                    style="mso-table-lspace: 0pt; mso-table-rspace: 0pt; font-weight: 400; text-align: left; padding-bottom: 5px; padding-top: 55px; vertical-align: top; border-top: 0px; border-right: 0px; border-bottom: 0px; border-left: 0px;"
                                                    width="25%">
                                                    <table border="0" cellpadding="0" cellspacing="0"
                                                        class="paragraph_block block-1" role="presentation"
                                                        style="mso-table-lspace: 0pt; mso-table-rspace: 0pt; word-break: break-word;"
                                                        width="100%">
                                                        <tr>
                                                            <td class="pad" style="padding-right:15px;">
                                                                <div
                                                                    style="color:#555555;font-family:'Lato', Tahoma, Verdana, Segoe, sans-serif;font-size:20px;line-height:120%;text-align:center;mso-line-height-alt:24px;">
                                                                    <p style="margin: 0; word-break: break-word;"><span
                                                                            style="word-break: break-word;"><span
                                                                                style="word-break: break-word;"><strong>₹${totalPrice}</strong></span></span>
                                                                    </p>
                                                                </div>
                                                            </td>
                                                        </tr>
                                                    </table>
                                                </td>
                                            </tr>
                                        </tbody>
                                    </table>
                                </td>
                            </tr>
                        </tbody>
                    </table>
      `;
      });
      emailHtml = emailHtml
        .replace(/{{orderNumber}}/g, order.orderID)
        .replace(/{{orderDate}}/g, formatDate(order.createdAt))
        .replace(/{{orderTotal}}/g, order.totalPrice)
        .replace(/{{location}}/g, address)
        .replace(/{{city}}/g, city)
        .replace(/{{state}}/g, state)
        .replace(/{{country}}/g, country)
        .replace(/{{pinCode}}/g, postalCode)
        .replace(/{{subTotal}}/g, order.itemsPrice)
        .replace(
          /{{shippingCharges}}/g,
          order?.shippingPrice > 0 ? order.shippingPrice : "FREE",
        )
        .replace(/{{discountPrice}}/g, order.discountPrice)
        .replace(/{{tax}}/g, "18%")
        .replace(/{{orderTotal}}/g, order.totalPrice)
        .replace(/{{totalItemInOrder}}/g, order?.orderItems?.length)
        .replace(/{{orderItemArray}}/g, orderItemsHtml)
        .replace(/{{imagePublicUrl}}/g, process.env.BACKEND_PUBLIC_URL);

      const mailOptions = {
        from: process.env.EMAIL_USER,
        to: user.email,
        cc: "info@matxinlabs.com",
        subject: "Order Confirmation",
        html: emailHtml,
      };

      // Send the email

      const pdfPath = await generateInvoicePDF(order, selectedAddress);
      const sanitizedOrderID = order.orderID.replace(/#/g, "_");

      order.orderInvoice = `public/uploads/invoice_${sanitizedOrderID}.pdf`;

      const obj = {
        billing: {
          paid_by: "shipper",
        },
        vendor_id: "7605015210",
        description: "Blue Dart",
        purpose: "commercial",
        slug: "bluedart",
        order_source: "api",
        parcel_contents: "Beauty Products",
        is_document: false,
        service_type: "Ground",
        customer_reference: order.orderID,
        invoice_number: invoiceNumber,
        invoice_date: formatDate2(new Date()),
        is_cod: false,
        collect_on_delivery: { amount: 0, currency: "INR" },
        shipment: {
          ship_from: {
            contact_name: "Mitvana Stores",
            company_name: "Matxin Labs Pvt Ltd",
            street1: "No. L-21, F-4, Sector- 14",
            street2: "Jeevan Bhima Nagar",
            city: "Bengaluru",
            state: "KA",
            postal_code: "560075",
            phone: "9113076157",
            email: "info@matxinlabs.com",
            tax_id: "29AAHCM0834C1ZP",
            country: "IN",
            type: "business",
          },
          ship_to: {
            contact_name:
              selectedAddress?.firstName + selectedAddress?.lastName,
            company_name: selectedAddress?.companyName,
            street1: address,
            street2: selectedAddress?.address2,
            city: city,
            state: state,
            postal_code: postalCode,
            phone: selectedAddress?.phoneNumber,
            country: "IN",
            type: "residential",
          },
          return_to: {
            contact_name: "Mitvana Stores",
            company_name: "Matxin Labs Pvt Ltd",
            street1: "No. L-21, F-4, Sector- 14",
            street2: "Jeevan Bhima Nagar",
            city: "Bengaluru",
            state: "KA",
            postal_code: "560075",
            phone: "9113076157",
            email: "info@matxinlabs.com",
            tax_id: "29AAHCM0834C1ZP",
            country: "IN",
            type: "business",
          },
          is_reverse: false,
          is_to_pay: false,
          parcels: [
            {
              description: "PVC - QR code sticker_1000",
              box_type: "custom",
              quantity: 1,
              weight: {
                value: 4.6,
                unit: "kg",
              },
              dimension: {
                width: 23,
                height: 15,
                length: 26,
                unit: "cm",
              },
              items: order?.orderItems.map((item) => ({
                description:
                  item?.product?.productTitle || "Default description",
                origin_country: "IN",
                quantity: item.quantity || 1,
                price: {
                  amount:
                    item?.product?.discountedPrice || item?.product?.price || 0,
                  currency: "INR",
                },
                weight: {
                  value: item.weight || 0,
                  unit: item.weightUnit || "kg",
                },
              })),
            },
          ],
        },
        gst_invoices: [
          {
            invoice_number: invoiceNumber,
            invoice_date: formatDate2(new Date()),
            invoice_value: parseFloat(order?.totalPrice).toFixed(2),
          },
        ],
      };

      const ShipmentCreatedBlueDart = await createShippmentBlueDart(obj);

      order.shipmentDetails.trackingLink =
        ShipmentCreatedBlueDart?.tracking_link;
      order.shipmentDetails.trackingNumbers =
        ShipmentCreatedBlueDart?.tracking_numbers;

      await sendMail.transporter.sendMail({
        from: process.env.EMAIL_USER,
        to: user.email,
        subject: "Order Invoice",
        html: "Please find your invoice attached.",
        attachments: [
          {
            filename: `invoice_${order.orderID}.pdf`,
            path: pdfPath,
          },
        ],
      });
      await sendMail.transporter.sendMail(mailOptions);

      await model.CartModel.findOneAndDelete({ user: id });
    } else {
      const paymentObj = {
        status: "Failed",
        update_time: new Date(new Date().getTime() + 5.5 * 60 * 60 * 1000),
      };

      order.paymentResult = paymentObj;
      order.orderStatus = "Payment Failed";
      order.paymentMethod = "online";

      const __filename = fileURLToPath(import.meta.url);
      const __dirname = path.dirname(__filename);

      const templatePath = path.join(
        __dirname,
        "../templates",
        "orderCancel.html",
      );

      let emailHtml = fs.readFileSync(templatePath, "utf8");

      emailHtml = emailHtml
        .replace(/{{orderNumber}}/g, order.orderID)
        .replace(/{{imagePublicUrl}}/g, process.env.BACKEND_PUBLIC_URL);

      const mailOptions = {
        from: process.env.EMAIL_USER,
        to: user.email,
        cc: "info@matxinlabs.com",
        subject: "Order Cancelled",
        html: emailHtml,
      };

      await sendMail.transporter.sendMail(mailOptions);
    }
    order.shippingAddress = obj;

    await order.save();

    res.status(200).json({ message: "Order Created", order, success: true });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: error.message });
  }
};

const cancelOrder = async (req, res) => {
  try {
    const { orderId, orderStatus, reason } = req.body;
    const order = await model.OrderModel.findById(orderId).populate("user");
    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    order.orderStatus = orderStatus;
    order.cancellationReason = reason;

    await order.save();

    const settings = await model.SettingsModel.findOne();
    const adminEmail = settings?.adminEmail;

    const emailHtml = `
      <h2>Order Cancellation Notification</h2>
      <p>An order has been cancelled with the following details:</p>
      <ul>
        <li><strong>Order ID:</strong> ${order.orderID}</li>
        <li><strong>Customer Name:</strong> ${order?.user?.name}</li>
        <li><strong>Total Price:</strong> ₹${order.totalPrice?.toFixed(2)}</li>
        <li><strong>Order Date:</strong> ${new Date(
          order.createdAt,
        ).toLocaleDateString()}</li>
        <li><strong>Reason for Cancellation:</strong> ${reason}</li>
      </ul>
      <p>Please review the cancellation and take necessary actions.</p>
    `;

    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: adminEmail,
      subject: "Order Confirmation",
      html: emailHtml,
    };

    await sendMail.transporter.sendMail(mailOptions);

    res.status(200).json({ message: "Order Cancelled", order });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: error.message });
  }
};

const getOrderByOrderId = async (req, res) => {
  try {
    const { orderId } = req.params;

    const order = await model.OrderModel.findById(orderId).populate("user");

    res.status(200).json({ message: "Successfull", order, success: true });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: error.message });
  }
};

const getOrders = async (req, res) => {
  try {
    let limit = +parseInt(req.pagination.limit) || 10;
    let page = +parseInt(req.pagination.page) || 1;
    let skip = (req.pagination.page - 1) * limit || 0;
    const totalCount = await model.OrderModel.countDocuments();
    const order = await model.OrderModel.find({
      orderStatus: { $ne: "Order Created" },
    })
      .sort({ createdAt: -1 })
      .populate("user")
      .skip(skip)
      .limit(limit)
      .lean();
    const dataToSend = {
      order,
      limit,
      page,
      total: totalCount,
    };
    res.status(200).json({
      message: "Successfull",
      order: dataToSend,
      success: true,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: error.message });
  }
};

const getOrdersForPaymentPage = async (req, res) => {
  try {
    let limit = +parseInt(req.pagination.limit) || 10;
    let page = +parseInt(req.pagination.page) || 1;
    let skip = (page - 1) * limit;

    const totalCount = await model.OrderModel.countDocuments({
      orderStatus: { $ne: "Order Created" },
      "paymentResult.status": { $nin: ["Failed", "failed", "Pending Payment"] },
    });

    const orders = await model.OrderModel.find({
      orderStatus: { $ne: "Order Created" },
      "paymentResult.status": { $nin: ["Failed", "failed", "Pending Payment"] },
    })
      .sort({ createdAt: -1 })
      .populate("user")
      .skip(skip)
      .limit(limit)
      .lean();

    const dataToSend = {
      orders,
      limit,
      page,
      total: totalCount,
    };

    res.status(200).json({
      message: "Successful",
      order: dataToSend,
      success: true,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message });
  }
};

const getOrdersByUserId = async (req, res) => {
  try {
    const { id } = req.user;

    const order = await model.OrderModel.find({ user: id }).sort({
      createdAt: -1,
    });

    res.status(200).json({ message: "Successfull", order, success: true });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: error.message });
  }
};

const makeOrderForRazorpay = async (req, res) => {
  try {
    const { orderId } = req.params;

    const order = await model.OrderModel.findById(orderId);

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    const orderReq = await instance.orders.create({
      amount: order.totalPrice * 100,
      currency: "INR",
      receipt: "receipt#1",
      partial_payment: false,
      notes: {
        OrderId: orderId,
      },
    });
    res
      .status(200)
      .json({ message: "Razorpay Order Created", order: orderReq });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: error.message });
  }
};

const processPayment = async (req, res) => {
  const { paymentDetails } = req.body; // Payment details object

  try {
    // Retrieve cart and user address
    const cart = await model.CartModel.findOne({ user: req.user.id }).populate(
      "items.product",
    );
    const user = await model.UserModel.findById(req.user.id);

    if (!cart || !user || !user.address) {
      await logEvent(
        req.user.id,
        "Process Payment Failed",
        "Cart, address, or user not found",
        { paymentDetails },
        "Failure",
      );
      return res
        .status(400)
        .json({ message: "Cart, address, or user not found" });
    }

    // const paymentResult = await PaymentService.processPayment(paymentDetails, cart, user.address);

    const order = await model.OrderModel.create({
      user: req.user.id,
      orderItems: cart.items,
      shippingAddress: user.address?.[0] || {},
      paymentResult: {
        id: paymentDetails?.id,
        status: "Success",
        update_time: new Date(),
      },
      orderStatus: "Order Placed",
      itemsPrice: parseFloat(cart.totalPrice || 0),
      totalPrice: parseFloat(cart.totalPrice || 0),
      isPaid: true,
    });

    // Clear the cart after successful order
    await model.CartModel.findOneAndDelete({ user: req.user.id });
    await logEvent(req.user.id, "Order Placed", "Order placed successfully", {
      order,
    });
    res.status(200).json({ message: "Order placed successfully", order });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const cancelOrderByAdmin = async (req, res) => {
  try {
    const { id, reason } = req.body;

    const order = await model.OrderModel.findById(id);
    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    order.orderStatus = "Cancelled by Admin";
    order.cancellationReason = reason;

    for (const item of order.orderItems) {
      if (item.product?._id) {
        await model.ProductModel.findByIdAndUpdate(item.product._id, {
          $inc: { stock: item.quantity },
        });
      }
    }

    await order.save();
    res.status(200).json({ message: "Order Cancelled", order });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: error.message });
  }
};

const searchFilterInOrder = async (req, res) => {
  try {
    const { status, customerName, fromDate, toDate, email } = req.query;
    console.log("✌️{ status, customerName, fromDate, toDate, email } --->", {
      status,
      customerName,
      fromDate,
      toDate,
      email,
    });

    const match = {};

    if (status) {
      match.orderStatus = status;
    }
    if (fromDate && toDate) {
      const from = new Date(fromDate);
      const to = new Date(toDate);

      if (!isNaN(from) && !isNaN(to)) {
        match.createdAt = {
          $gte: from,
          $lt: to,
        };
      } else {
        return res.status(400).json({ message: "Invalid date format" });
      }
    }

    const pipeline = [
      { $match: match },
      {
        $lookup: {
          from: "users",
          localField: "user",
          foreignField: "_id",
          as: "user",
        },
      },
      { $unwind: "$user" },
    ];

    if (customerName) {
      pipeline.push({
        $match: {
          "user.name": { $regex: `^${customerName}`, $options: "i" },
        },
      });
    }
    if (email) {
      pipeline.push({
        $match: {
          "user.email": { $regex: `^${email}`, $options: "i" },
        },
      });
    }

    pipeline.push({ $limit: 10 });

    const orders = await model.OrderModel.aggregate(pipeline);
    return res
      .status(200)
      .json({ message: "Successful", orders, success: true });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: error.message });
  }
};

const changeOrderStatus = async (req, res) => {
  try {
    const { orderId, status } = req.body;
    if (!orderId || !status) {
      return res
        .status(400)
        .json({ message: "Order ID and status are required.", success: false });
    }

    // Allowed status values
    const allowedStatuses = [
      "Order Placed",
      "Order Created",
      "Payment Failed",
      "On Hold",
      "Processing",
      "Dispatched",
      "In Transit",
      "Out for Delivery",
      "Delivered",
      "Cancelled by Admin",
      "Refunded",
      "Failed",
    ];

    if (!allowedStatuses.includes(status)) {
      return res
        .status(400)
        .json({ message: "Invalid status value.", success: false });
    }

    // Fetch the order from the database (replace with your DB model logic)
    const order = await model.OrderModel.findById(orderId).populate("user");

    if (!order) {
      return res
        .status(404)
        .json({ message: "Order not found.", success: false });
    }

    order.orderStatus = status;
    await order.save();

    await sendOrderStatusUpdateEmail(order.user, order, status);

    return res.status(200).json({
      message: "Order status updated successfully.",
      order,
      success: true,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: error.message });
  }
};

const orderShipmentDetails = async (req, res) => {
  try {
    const { orderId } = req.body;

    // Validate input
    if (!orderId) {
      return res
        .status(400)
        .json({ message: "Order ID is required.", success: false });
    }

    // Fetch the order details
    const orderDetail = await model.OrderModel.findById(orderId);
    if (!orderDetail) {
      return res
        .status(404)
        .json({ message: "Order not found.", success: false });
    }

    const orderTrackingNumber =
      orderDetail?.shipmentDetails?.trackingNumbers?.[0];

    // Ensure tracking number exists
    if (!orderTrackingNumber) {
      return res.status(422).json({
        message: "Tracking number is not available for this order.",
        success: false,
      });
    }

    const obj = {
      track_id: orderTrackingNumber,
    };

    // Fetch shipment tracking details
    const trackingDetails = await trackShipmentBlueDart(obj);

    if (!trackingDetails) {
      return res.status(500).json({
        message: "Failed to fetch tracking details.",
        success: false,
      });
    }

    // Update order shipment details
    orderDetail.shipmentDetails.expected_delivery_date =
      trackingDetails?.expected_delivery_date || null;
    orderDetail.shipmentDetails.checkpoints =
      trackingDetails?.checkpoints || [];

    // Save updated order details
    await orderDetail.save();

    res.status(200).json({
      message: "Shipment details updated successfully.",
      success: true,
      trackingDetails,
      orderDetail,
    });
  } catch (error) {
    console.error("Error updating shipment details:", error);
    res.status(500).json({ message: "Internal server error.", success: false });
  }
};

const getOrderInvoiceLink = async (req, res) => {
  try {
    const { orderId } = req.params;

    const order = await model.OrderModel.findById(orderId)
      .populate("user")
      .populate("orderItems.product");

    if (!order) {
      return res
        .status(404)
        .json({ message: "Order not found", success: false });
    }

    if (order.paymentResult.status !== "Success") {
      return res
        .status(400)
        .json({ message: "Order is not paid", success: false });
    }

    if (!order.shippingAddress) {
      return res
        .status(400)
        .json({ message: "Order is not shipped", success: false });
    }

    for (const item of order.orderItems) {
      if (item.product) {
        const existingProduct = await model.ProductModel.findById(
          item.product._id,
        );
        if (existingProduct) {
          item.product.HSN = existingProduct.HSN ? existingProduct.HSN : "";
        }
      }
    }

    await generateInvoicePDF(order, {
      address: order.shippingAddress.address,
      city: order.shippingAddress.city,
      state: order.shippingAddress.state,
      postalCode: order.shippingAddress.postalCode,
      country: order.shippingAddress.country,
    });
    const sanitizedOrderID = order.orderID.replace(/#/g, "_");

    const orderInvoice = `public/uploads/invoice_${sanitizedOrderID}.pdf`;

    res.status(200).json({
      message: "Order Invoice Link",
      link: orderInvoice,
      success: true,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: error.message });
  }
};

export default {
  viewOrEditCart,
  orderShipmentDetails,
  updateCart,
  createOrder,
  addOrUpdateAddress,
  processPayment,
  addOrderAddress,
  makeOrderForRazorpay,
  getOrderByOrderId,
  getOrders,
  getOrdersByUserId,
  cancelOrder,
  cancelOrderByAdmin,
  searchFilterInOrder,
  changeOrderStatus,
  getOrdersForPaymentPage,
  getShippingPriceIfAddressChanged,
  getOrderInvoiceLink,
};

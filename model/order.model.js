import mongoose from "mongoose";

const orderSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  orderID : {
    type : String,
    required : true
  },
  couponId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "CouponCode",
  },
  orderItems: [
    {
      product: {
        type: Object,
        required: true,
      },
      quantity: {
        type: Number,
        required: true,
        min: 1,
      },
      selectedColor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Color",
      },
    },
  ],
  shippingAddress: {
    address: { type: String },
    address2: { type: String },
    city: { type: String },
    state: { type: String },
    phoneNumber: { type: String },
    alternatePhone  : { type: String },
    firstName: { type: String },
    lastName: { type: String },
    postalCode: { type: String },
    country: { type: String },
    addressType :{ type: String },
    shippingNote : { type: String}
  },
  shipmentDetails: {
    trackingNumbers: [{ type: String }], // Array of tracking numbers
    trackingLink: { type: String }, // Tracking link
    expected_delivery_date :  { type: String },
    checkpoints: [
      {
        city: { type: String },
        date: { type: Date },
        remark: { type: String },
        state: { type: String },
        subtag: { type: String },
        tag: { type: String },
      },
    ],
  },
  
  orderInvoice:{
    type: String,
  },
  paymentMethod: {
    type: String,
  },
  paymentResult: {
    id: { type: String },
    status: { type: String },
    update_time: {  type: Date, default: Date.now,},
  },
  itemsPrice: {
    type: Number,
  },
  taxPrice: {
    type: Number,
  },
  shippingPrice: {
    type: Number,
  },
  totalPrice: {
    type: Number,
  },
  discountPrice:{
    type: Number,
  },
  isPaid: {
    type: Boolean,
  },
  paidAt: {
    type: Date,
  },
  isDelivered: {
    type: Boolean,
  },
  orderStatus: {
    type: String,
  },
  cancellationReason :{
    type: String,
  },
  deliveredAt: {
    type: Date,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

export default mongoose.model("Order", orderSchema);

import model from "../model/index.js"; // Adjust this import to point to your actual CouponCode model

// Get all coupon codes
const getCouponCodes = async (req, res) => {
  try {
    const couponCodes = await model.CouponCodeModel.find().populate(
      "applicableCategory"
    );
    res.status(200).json(couponCodes);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get a single coupon code by ID
const getCouponCodeById = async (req, res) => {
  try {
    const couponCode = await model.CouponCodeModel.findById(
      req.params.id
    ).populate("applicableCategory");
    if (!couponCode) {
      return res.status(404).json({ message: "Coupon code not found" });
    }
    res.status(200).json(couponCode);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Create a new coupon code
const createCouponCode = async (req, res) => {
  const {
    couponCode,
    discountPercentage,
    applicableCategory,
    minCartValue,
    expirationDate,
    maximumRedemptions,
  } = req.body;
  try {
    const coupon = await model.CouponCodeModel.create({
      couponCode : couponCode?.trim(),
      discountPercentage,
      applicableCategory: applicableCategory ? applicableCategory : null,
      minCartValue,
      expirationDate,
      maximumRedemptions,
    });
    res
      .status(201)
      .json({ message: "Coupon code created successfully", coupon });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: error.message });
  }
};

// Update an existing coupon code
const updateCouponCode = async (req, res) => {
  const {
    couponCode,
    discountPercentage,
    applicableCategory,
    minCartValue,
    expirationDate,
    maximumRedemptions,
  } = req.body;
  try {
    const coupon = await model.CouponCodeModel.findByIdAndUpdate(
      req.params.id,
      {
        couponCode,
        discountPercentage,
        applicableCategory,
        minCartValue,
        expirationDate,
        maximumRedemptions,
      },
      { new: true }
    );
    if (!coupon) {
      return res.status(404).json({ message: "Coupon code not found" });
    }
    res
      .status(200)
      .json({ message: "Coupon code updated successfully", coupon });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: error.message });
  }
};

// Delete a coupon code
const deleteCouponCode = async (req, res) => {
  try {
    const coupon = await model.CouponCodeModel.findByIdAndDelete(req.params.id);
    if (!coupon) {
      return res.status(404).json({ message: "Coupon code not found" });
    }
    res.status(200).json({ message: "Coupon code deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

async function applyCouponCode(req, res) {
  try {
    const { couponCode } = req.body;
    const coupon = await model.CouponCodeModel.findOne({ couponCode });
    if (!coupon) {
      return res.status(404).json({ message: "Coupon code not found" });
    }
    if (coupon.maximumRedemptions <= coupon.timesRedeemed) {
      return res.status(400).json({ message: "Coupon code has reached its maximum redemptions" });
    }
    coupon.maximumRedemptions -= 1;
    await coupon.save();
    res
      .status(200)
      .json({ message: "Coupon code applied successfully", coupon });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
}

async function validateCouponCode(req, res) {
  try {
    const { couponCode, totalCartValue } = req.body;
    const coupon = await model.CouponCodeModel.findOne({ couponCode : couponCode?.trim() });
    if (!coupon) {
      return res.status(400).json({ message: `Oops! ${couponCode} is invalid or expired. Please try another one.` });
    }
    if (totalCartValue < coupon.minCartValue) {
      return res.status(400).json({ message: `Your order total must be at least ₹${coupon.minCartValue} to use ${couponCode}. Add more items to qualify!` });
    }
    if (coupon.expirationDate < new Date()) {
      return res.status(400).json({ message: `Oops! ${couponCode} is invalid or expired. Please try another one.` });
    }
    if (coupon.timesRedeemed >= coupon.maximumRedemptions) {
      return res.status(400).json({ message: `Oops! ${couponCode} has reached its usage limit.` });
    }
    await coupon.save();
    res
      .status(200)
      .json({ message: "Coupon code applied successfully", coupon });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
}

export default {
  getCouponCodes,
  getCouponCodeById,
  createCouponCode,
  updateCouponCode,
  deleteCouponCode,
  applyCouponCode,
  validateCouponCode
};

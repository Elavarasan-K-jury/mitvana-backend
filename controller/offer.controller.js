import model from "../model/index.js"; // Adjust this import to point to your actual offer model

// Get all coupon codes
const getOffer = async (req, res) => {
  try {
    const offer = await model.OfferModel.find().populate("applicableProduct");
    res.status(200).json(offer);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getOfferByProduct = async (req, res) => {
  try {
    const { productId } = req.params;
    const offer = await model.OfferModel.find({
      applicableProduct: productId,
    }).populate("applicableProduct");
    res.status(200).json(offer);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get a single coupon code by ID
const getOfferById = async (req, res) => {
  try {
    const offer = await model.OfferModel.findById(req.params.id).populate(
      "applicableProduct"
    );
    if (!offer) {
      return res.status(404).json({ message: "Offer not found" });
    }
    res.status(200).json(offer);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Create a new coupon code
const createOffer = async (req, res) => {
  const {
    title,
    discription,
    applicableProduct,
    discountPercentage,
    maxDiscount,
    minCartValue,
  } = req.body;
  try {
    const coupon = await model.OfferModel.create({
      title,
      discription,
      applicableProduct,
      discountPercentage,
      minCartValue,
      maxDiscount,
    });
    res.status(201).json({ message: "Offer created successfully", coupon });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: error.message });
  }
};

// Update an existing coupon code
const updateOffer = async (req, res) => {
  const {
    title,
    discription,
    applicableProduct,
    discountPercentage,
    minCartValue,
    maxDiscount,
  } = req.body;
  try {
    const offer = await model.OfferModel.findByIdAndUpdate(
      req.params.id,
      {
        title,
        discription,
        applicableProduct,
        discountPercentage,
        minCartValue,
        maxDiscount,
      },
      { new: true }
    );
    if (!offer) {
      return res.status(404).json({ message: "Offer  not found" });
    }
    res.status(200).json({ message: "Offer updated successfully", offer });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: error.message });
  }
};

// Delete a coupon code
const deleteOffer = async (req, res) => {
  try {
    const coupon = await model.OfferModel.findByIdAndDelete(req.params.id);
    if (!coupon) {
      return res.status(404).json({ message: "Offer not found" });
    }
    res.status(200).json({ message: "Offer deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export default {
  getOffer,
  getOfferByProduct,
  getOfferById,
  createOffer,
  updateOffer,
  deleteOffer,
};

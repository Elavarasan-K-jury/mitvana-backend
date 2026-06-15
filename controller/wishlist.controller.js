import model from "../model/index.js";
import { logEvent } from "../services/activityLog.services.js";

const getWishlist = async (req, res) => {
  try {
    const wishlist = await model.WishlistModel.findOne({
      user: req.user.id,
    });
    if (!wishlist) {
      await logEvent(
        req.user.id,
        "Get Wishlist Failed",
        "Wishlist not found",
        {},
        "Failure"
      );
      return res.status(404).json({ message: "Wishlist not found" });
    }
    res.status(200).json(wishlist);
  } catch (error) {
    console.log(error)
    await logEvent(
      req.user.id,
      "Get Wishlist Failed",
      error.message,
      {},
      "Failure"
    );
    res.status(500).json({ message: error.message });
  }
};

const addToWishlist = async (req, res) => {
  const { productId, variantId } = req.body;
  try {
    const product = await model.ProductModel.findById(productId);
    if (!product) {
      await logEvent(
        req.user.id,
        "Add to Wishlist Failed",
        "Product not found",
        { productId },
        "Failure"
      );
      return res.status(404).json({ message: "Product not found" });
    }

    let wishlist = await model.WishlistModel.findOne({ user: req.user.id });
    if (!wishlist) {
      wishlist = new model.WishlistModel({ user: req.user.id, products: [] });
    }

    const isProductInWishlist = wishlist?.products?.findIndex(
      (item) => item.product._id.equals(productId)
    );
    if (isProductInWishlist !== -1) {
      await logEvent(
        req.user.id,
        "Add to Wishlist Failed",
        "Product already in wishlist",
        { productId },
        "Failure"
      );
      return res.status(400).json({ message: "Product already in wishlist" });
    }

    wishlist.products.push({ product });
    await wishlist.save();
    await logEvent(
      req.user.id,
      "Product Added to Wishlist",
      `Product added: ${productId} (Variant: ${variantId})`,
      { productId, variantId }
    );
    res.status(200).json({ message: "Product variant added to wishlist", wishlist });
  } catch (error) {
    console.log(error)
    await logEvent(
      req.user.id,
      "Add to Wishlist Failed",
      error.message,
      req.body,
      "Failure"
    );
    res.status(500).json({ message: error.message });
  }
};

const removeFromWishlist = async (req, res) => {
  const { productId } = req.params;
  try {
    const wishlist = await model.WishlistModel.findOne({ user: req.user.id });
    if (!wishlist) {
      return res.status(404).json({ message: "Wishlist not found" });
    }
    console.log(productId)

    const itemIndex = wishlist.products.findIndex(
      (item) => item.product._id.toString() === productId
    );
    if (itemIndex === -1) {
      return res.status(404).json({ message: "Product not found in wishlist" });
    }

    wishlist.products.splice(itemIndex, 1);
    await wishlist.save();
    await logEvent(
      req.user.id,
      "Product Removed from Wishlist",
      `Product removed: ${productId} `,
      { productId }
    );
    res.status(200).json({ message: "Product removed from wishlist", wishlist , success:true });
  } catch (error) {
    console.log(error)
    await logEvent(
      req.user.id,
      "Remove from Wishlist Failed",
      error.message,
      { productId },
      "Failure"
    );
    res.status(500).json({ message: error.message });
  }
};

export default {
  getWishlist,
  addToWishlist,
  removeFromWishlist,
};

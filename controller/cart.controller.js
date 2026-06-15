import model from "../model/index.js";
import { logEvent } from "../services/activityLog.services.js";

const getUserCart = async (req, res) => {
  try {
    const cart = await model.CartModel.findOne({ user: req.user.id })
      .populate("items.product")
      .populate("items.selectedColor");
    console.log("✌️cart --->", cart);
    if (!cart) {
      return res.status(404).json({ message: "Cart not found" });
    }
    res.status(200).json(cart);
  } catch (error) {
    await logEvent(
      req.user.id,
      "Get Cart Failed",
      error.message,
      {},
      "Failure"
    );
    res.status(500).json({ message: error.message });
  }
};

const addItemToCart = async (req, res) => {
  const { productId, quantity, selectedColor } = req.body;

  // Validate input
  if (!productId || !quantity || quantity <= 0) {
    return res
      .status(400)
      .json({ message: "Invalid product ID, variant ID, or quantity" });
  }

  const color = selectedColor ? selectedColor : null;

  try {
    // Find the product
    const product = await model.ProductModel.findById(productId).populate(
      "category tags ingredients"
    );
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    let cart = await model.CartModel.findOne({ user: req.user.id });
    if (!cart) {
      cart = new model.CartModel({
        user: req.user.id,
        items: [],
        totalPrice: 0,
      });
    }

    // Update or add the item in the cart
    const itemIndex = cart.items.findIndex((item) =>
      item.product._id.equals(productId)
    );

    if (itemIndex > -1) {
      // Product already in cart, update quantity
      cart.items[itemIndex].quantity += quantity;
      cart.items[itemIndex].selectedColor = color;
    } else {
      // New product, add to cart
      cart.items.push({ product, quantity, selectedColor: color });
    }
    // Update totalPrice
    cart.totalPrice = cart.items.reduce((total, item) => {
      const price = item.product.discountedPrice
        ? item.product.discountedPrice
        : item.product.price;
      return total + item.quantity * price;
    }, 0);

    // Save the cart

    console.log("cart", cart);
    await cart.save();
    await logEvent(
      req.user.id,
      "Item Added to Cart",
      `Item added: ${productId} `,
      {
        productId,
        quantity,
      }
    );

    res.status(200).json({ message: "Item added to cart", cart });
  } catch (error) {
    await logEvent(
      req.user.id,
      "Add Item to Cart Failed",
      error.message,
      req.body,
      "Failure"
    );
    console.error("Error adding item to cart:", error); // Log error details for debugging
    res.status(500).json({ message: "Internal server error" });
  }
};

const updateItemQuantity = async (req, res) => {
  const { itemId } = req.params;
  const { quantity, type } = req.body;

  try {
    // Find the cart by user ID
    const cart = await model.CartModel.findOne({ user: req.user.id });

    if (!cart) {
      return res.status(404).json({ message: "Cart not found" });
    }

    // Find the item in the cart where product._id matches itemId
    const item = cart.items.find(
      (item) => item.product._id.toString() === itemId
    );

    if (!item) {
      return res.status(404).json({ message: "Item not found in cart" });
    }

    const itemPrice = parseFloat(
      item?.product.discountedPrice || item?.product.price || 0
    );

    if (type == 1) {
      cart.totalPrice = parseFloat(cart.totalPrice || 0) + itemPrice * (quantity - item.quantity);
    } else if (type == 0) {
      cart.totalPrice = Math.max(0, parseFloat(cart.totalPrice || 0) - itemPrice * (item.quantity - quantity));
    } else {
      return res.status(400).json({ message: "Invalid type value. Use 1 to increment or 0 to decrement." });
    }

    item.quantity = quantity;

    // Save the updated cart
    await cart.save();

    // Log the event (assuming logEvent is a function you have set up)
    await logEvent(
      req.user.id,
      "Item Quantity Updated",
      `Item updated: ${itemId}`,
      { itemId, quantity }
    );

    // Respond with the updated cart
    res.status(200).json({ message: "Item quantity updated", cart });
  } catch (error) {
    // Log the error event
    await logEvent(
      req.user.id,
      "Update Item Quantity Failed",
      error.message,
      req.body,
      "Failure"
    );

    // Respond with the error message
    res.status(500).json({ message: error.message });
  }
};

const removeItemFromCart = async (req, res) => {
  const { itemId } = req.params;
  try {
    const cart = await model.CartModel.findOne({ user: req.user.id });
    if (!cart) {
      return res.status(404).json({ message: "Cart not found" });
    }
    const itemIndex = cart.items.findIndex(
      (item) => item.product._id.toString() === itemId
    );
    if (itemIndex === -1) {
      return res.status(404).json({ message: "Item not found in cart" });
    }

    const itemPrice =
      cart.items[itemIndex].quantity *
      (cart.items[itemIndex].product.discountedPrice
        ? cart.items[itemIndex].product.discountedPrice
        : cart.items[itemIndex].product.price);

    cart.totalPrice -= itemPrice;

    cart.items.splice(itemIndex, 1);
    await cart.save();
    await logEvent(
      req.user.id,
      "Item Removed from Cart",
      `Item removed: ${itemId}`,
      { itemId }
    );
    res
      .status(200)
      .json({ message: "Item removed from cart", cart, success: true });
  } catch (error) {
    console.log(error);
    await logEvent(
      req.user.id,
      "Remove Item from Cart Failed",
      error.message,
      { itemId },
      "Failure"
    );
    res.status(500).json({ message: error.message });
  }
};

const clearCart = async (req, res) => {
  try {
    await model.CartModel.findOneAndDelete({ user: req.user.id });
    await logEvent(req.user.id, "Cart Cleared", "All items removed from cart");
    res.status(200).json({ message: "Cart cleared" });
  } catch (error) {
    await logEvent(
      req.user.id,
      "Clear Cart Failed",
      error.message,
      {},
      "Failure"
    );
    res.status(500).json({ message: error.message });
  }
};

const isItemInCart = async (req, res) => {
  try {
    const { productId } = req.body;

    if (!productId) {
      return res
        .status(400)
        .json({ message: "Invalid product ID or variant ID", exists: false });
    }
    const cart = await model.CartModel.findOne({ user: req.user.id });
    if (!cart) {
      return res.status(404).json({ message: "Cart not found" });
    }

    const itemIndex = cart.items.findIndex((item) =>
      item.product._id.equals(productId)
    );

    if (itemIndex > -1) {
      return res
        .status(200)
        .json({ message: "Item is in the cart", exists: true });
    } else {
      return res
        .status(404)
        .json({ message: "Item not found in cart", exists: false });
    }
  } catch (error) {
    console.error("Error checking if item is in cart:", error);
    res.status(500).json({ message: "Error checking cart", exists: false });
  }
};

export default {
  getUserCart,
  addItemToCart,
  updateItemQuantity,
  removeItemFromCart,
  clearCart,
  isItemInCart,
};

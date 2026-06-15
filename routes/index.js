import express from "express";
import userRoute from "./user.js";
import cartRoute from "./cart.js";
import productRoute from "./product.js";
import orderRoute from "./order.js";
import wishlistRoute from "./wishlist.js";
import categoryRoute from "./category.js";
import ingredientRoute from "./ingredient.js";
import tagRoute from "./tag.js";
import settingsRoute from "./settings.js";
import couponCodeRoute from "./couponCode.js";
import offerRoute from "./offer.js";
import pincodeRoute from "./pincode.js";
import colorRoute from "./color.js";
import heroSectionRoute from "./heroSection.js";
import subscriptionRoute from "./subscription.js";
import notifyRoute from "./notify.js";

const router = express.Router();

router.use("/user", userRoute);
router.use("/cart", cartRoute);
router.use("/product", productRoute);
router.use("/order", orderRoute);
router.use("/wishlist", wishlistRoute);
router.use("/category", categoryRoute);
router.use("/ingredient", ingredientRoute);
router.use("/tag", tagRoute);
router.use("/settings", settingsRoute);
router.use("/couponCode", couponCodeRoute);
router.use("/offer", offerRoute);
router.use("/pincode", pincodeRoute);
router.use("/color", colorRoute);
router.use("/homepage", heroSectionRoute);
router.use("/subscription", subscriptionRoute);
router.use("/notify", notifyRoute);

export default router;

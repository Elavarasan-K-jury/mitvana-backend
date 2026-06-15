import userController from "./user.controller.js";
import productController from "./product.controller.js";
import cartController from "./cart.controller.js";
import orderController from "./order.controller.js";
import wishlistController from "./wishlist.controller.js";
import categoryController from "./category.controller.js";
import ingredientController from "./ingredient.controller.js";
import tagsController from "./tags.controller.js";
import settingController from "./setting.controller.js";
import couponCodeController from "./couponCode.controller.js";
import offerController from "./offer.controller.js";
import pincodeController from "./pincode.controller.js";
import colorController from "./color.controller.js";
import heroSectionController from "./heroSection.controller.js";
import subscriptionController from "./subscription.controller.js";
import notifyController from "./notify.controller.js";








export default {
  user: userController,
  product: productController,
  cart: cartController,
  order: orderController,
  wishlist : wishlistController,
  category : categoryController,
  ingredients : ingredientController,
  tag : tagsController,
  settings: settingController,
  coupon : couponCodeController,
  offer : offerController,
  pincode: pincodeController,
  color : colorController,
  heroImages : heroSectionController,
  subscription : subscriptionController,
  notify : notifyController

};

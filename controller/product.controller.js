import mongoose from "mongoose";
import model from "../model/index.js";
import { logEvent } from "../services/activityLog.services.js";
import sendMail from "../utils/sendMail.utils.js";
import { fileURLToPath } from "url";
import path from "path";
import fs from "fs";

const addProduct = async (req, res) => {
  const {
    productTitle,
    productHSN,
    productSubtitle,
    productCustomUrl,
    productMetaDiscription,
    productCustomScript,
    productSku,
    productOGSiteName,
    productTwitterDescription,
    productFacebookDescription,
    name,
    availableColors,
    boughtText,
    productBought,
    sizeOrColor,
    price,
    discountedPrice,
    productFaq,
    description,
    category,
    features,
    productSelected,
    howToUseText,
    relatedProduct,
    tax,
    isDraft,
    stock,
    ingredients = [],
    tags = [],
  } = req.body;

  const { files } = req;

  try {
    const categoryIds = category
      ? category
          .split(",")
          .filter((cat) => mongoose.Types.ObjectId.isValid(cat)) // Ensure valid ObjectId
          .map((cat) => new mongoose.Types.ObjectId(cat))
      : [];

    const alreadyProduct = await model.ProductModel.findOne({
      productCustomUrl,
    });
    if (alreadyProduct) {
      return res
        .status(400)
        .json({ message: "Product already present with given URL" });
    }

    const thumbnail = files["thumbnail"] ? files["thumbnail"][0].path : null;

    const images = files?.images ? files.images.map((file) => file.path) : [];

    const howToUse = { description: howToUseText };
    const parsedIngredients = typeof ingredients === "string" ? JSON.parse(ingredients) : ingredients;
    const ingredientValues = parsedIngredients?.map((item) => item.value);
    const product = await model.ProductModel.create({
      productCustomUrl,
      productTitle,
      productSubtitle,
      productOGSiteName,
      productSku,
      productFacebookDescription,
      productMetaDiscription,
      productTwitterDescription,
      name,
      HSN : productHSN || '',
      productFaq: productFaq ? JSON.parse(productFaq) : null,
      relatedProduct: relatedProduct ? JSON.parse(relatedProduct) : null,
      boughtText,
      productBought,
      productSelected: productSelected !== "null" ? productSelected : null,
      sizeOrColor,
      availableColors: availableColors ? JSON.parse(availableColors) : null,
      productCustomScript,
      price,
      thumbnail: thumbnail,
      tax,
      discountedPrice,
      description,
      category: categoryIds,
      images,
      features,
      tags: tags ? JSON.parse(tags) : null,
      howToUse,
      ingredients: ingredientValues,
      isDraft,
      stock,
    });

    if (isDraft == false) {
      const __filename = fileURLToPath(import.meta.url);
      const __dirname = path.dirname(__filename);

      const templatePath = path.join(
        __dirname,
        "../templates",
        "subscriptionEmail.html"
      );

      let emailHtml = fs.readFileSync(templatePath, "utf8");

      emailHtml = emailHtml
        .replace(/{{imagePublicUrl}}/g, process.env.BACKEND_PUBLIC_URL)
        .replace(/{{productImageUrl}}/g, process.env.BACKEND_URL + thumbnail)
        .replace(/{{productTitle}}/g, productTitle)
        .replace(/{{totalPrice}}/g, discountedPrice)
        .replace(
          /{{redirectUrl}}/g,
          process.env.FRONTEND_URL + "/product/" + productCustomUrl
        );

      const subscriptionEmails = await model.SubscriptionModel.find();

      for (const subscription of subscriptionEmails) {
        const mailOptions = {
          from: process.env.EMAIL_USER,
          to: subscription.email,
          subject: "New Product",
          html: emailHtml,
        };

        try {
          await sendMail.transporter.sendMail(mailOptions);
          console.log(`Email sent to: ${subscription.email}`);
        } catch (error) {
          console.error(
            `Failed to send email to: ${subscription.email}`,
            error
          );
        }
      }
    }

    res.status(201).json({ message: "Product added successfully", product });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message });
  }
};

const getProductForRelated = async(req,res)=>{
  try {
    // Get all products with populated fields
    const products = await model.ProductModel.find({
      isDraft: false,
    })
      .populate("category")
      .populate("ingredients")
      .populate("tags")
      .populate("relatedProduct")
      .populate("availableColors");


    // Respond with the updated product data
    res.status(200).json(products);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
}

const getAllProducts = async (req, res) => {
  try {
    // Get all products with populated fields
    const products = await model.ProductModel.find({
      isDraft: false,
      productSelected: null,
    })
      .populate("category")
      .populate("ingredients")
      .populate("tags")
      .populate("relatedProduct")
      .populate("availableColors");

    // Fetch reviews and calculate avgReview and totalReview for each product
    const updatedProducts = await Promise.all(
      products.map(async (product) => {
        // Find all reviews for the current product
        const reviews = await model.ReviewModel.find({
          product: product._id,
          isApproved: true,
        });

        // Calculate total reviews
        const totalReview = reviews.length;

        // Calculate average rating
        const avgReview = totalReview
          ? reviews.reduce((sum, review) => sum + review.rating, 0) /
            totalReview
          : 0;

        // Add avgReview and totalReview to the product object
        return {
          ...product.toObject(),
          avgReview,
          totalReview,
        };
      })
    );
    
    // Respond with the updated product data
    res.status(200).json(updatedProducts);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getProductByIdForAdmin = async (req, res) => {
  try {
    const product = await model.ProductModel.findById(req.params.id)
      .populate("category")
      .populate("ingredients")
      .populate("tags")
      .populate("relatedProduct")
      .populate("availableColors");
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    res.status(200).json({
      product,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// neeche vala route for all profucts for admin..
const getAllProductsForAdmin = async (req, res) => {
  try {
    let limit = +parseInt(req.pagination.limit) || 10;
    let page = +parseInt(req.pagination.page) || 1;
    let skip = (page - 1) * limit || 0;

    const { name, category, minPrice, maxPrice, isDraft } = req.query;

    let query = {};

    if (name) query.name = { $regex: name, $options: "i" }; // Case-insensitive search
    if (category) {
      const categories = await model.CategoryModel.find({ name: new RegExp(category, 'i') }).select('_id');
      if (categories.length === 0) {
        return res.status(200).json({ products: { products: [], limit, page, total: 0 } });
      }
      
      const categoryIds = categories.map(cat => cat._id);

      // Filter products by category IDs
      query.category = { $in: categoryIds };
    }
    if (minPrice) query.price = { ...query.price, $gte: parseFloat(minPrice) };
    if (maxPrice) query.price = { ...query.price, $lte: parseFloat(maxPrice) };
    if (isDraft !== undefined) query.isDraft = isDraft === "true";
    
    const totalCount = await model.ProductModel.countDocuments(query);
    const products = await model.ProductModel.find(query)
      .populate("category")
      .populate("ingredients")
      .populate("tags")
      .populate("relatedProduct")
      .populate("availableColors")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();


    res.status(200).json({
      products: {
        products,
        limit,
        page,
        total: totalCount,
      },
    });
  } catch (error) {
    console.log("✌️error --->", error);
    res.status(500).json({ message: error.message });
  }
};

const getProductById = async (req, res) => {
  try {
    let product = await model.ProductModel.findOne({
      productCustomUrl: req.params.id,
      isDraft: false,
    })
      .populate("category")
      .populate("ingredients")
      .populate("tags")
      .populate("productSelected")
      .populate("relatedProduct")
      .populate("availableColors");

    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }
    if (product?.relatedProduct && product?.relatedProduct?.length > 0) {
      const updatedRelatedProducts = await Promise.all(
        product.relatedProduct.map(async (relatedProduct) => {
          const reviews = await model.ReviewModel.find({
            product: relatedProduct._id,
            isApproved: true,
          });

          const totalReview = reviews.length;
          const avgReview = totalReview
            ? reviews.reduce((sum, review) => sum + review.rating, 0) /
              totalReview
            : 0;

          return {
            ...relatedProduct.toObject(),
            avgReview,
            totalReview,
          };
        })
      );

      // Convert the product to a plain object and update the relatedProducts
      product = product.toObject(); // Converts the Mongoose document to a plain JS object
      product.relatedProducts = updatedRelatedProducts;
    }

    let parentProductId;

    if (product.productSelected) {
      parentProductId = product.productSelected._id;
    } else {
      parentProductId = product._id;
    }

    const relatedProducts = await model.ProductModel.find({
      productSelected: parentProductId,
      _id: { $ne: product._id },
      isDraft: false,
    })
      .populate("category")
      .populate("ingredients")
      .populate("tags")
      .populate("relatedProduct");

    res.status(200).json({
      product,
      relatedProducts,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: error.message });
  }
};

const updateProduct = async (req, res) => {
  const { id } = req.params;

  const {
    productTitle,
    productSubtitle,
    productCustomUrl,
    productMetaDiscription,
    productCustomScript,
    productSku,
    productOGSiteName,
    productTwitterDescription,
    productFacebookDescription,
    name,
    boughtText,
    productBought,
    sizeOrColor,
    price,
    discountedPrice,
    productFaq,
    description,
    category,
    features,
    productSelected,
    availableColors,
    howToUseText,
    relatedProduct,
    tax,
    isDraft,
    stock,
    ingredients = [],
    tags = [],
    productHSN
    
  } = req.body;
  try {
    const { files } = req;

    // Required fields validation
    if (!productTitle)
      return res.status(400).json({ message: "Product Title is required" });
    if (!productSubtitle)
      return res.status(400).json({ message: "Product Subtitle is required" });

    if (!price) return res.status(400).json({ message: "Price is required" });
    if (!category)
      return res
        .status(400)
        .json({ message: "Category is required and should be an array" });
    if (!stock) return res.status(400).json({ message: "Stock is required" });
    if (!productCustomUrl)
      return res.status(400).json({ message: "Product URL is required" });

    const alreadyProduct = await model.ProductModel.findOne({
      productCustomUrl,
    });

    if (alreadyProduct && alreadyProduct._id.toString() !== id.toString()) {
      return res
        .status(400)
        .json({ message: "Product already present with given URL" });
    }

    const alreadyProductUsingId = await model.ProductModel.findById(id);

    const categoryIds = category
      .split(",")
      .map((cat) => new mongoose.Types.ObjectId(cat));

    const thumbnail = files["thumbnail"]
      ? files["thumbnail"][0].path
      : alreadyProductUsingId.thumbnail;

    const images = files?.images ? files.images.map((file) => file.path) : [];

    // const howToUseImage = files?.howToUseImage
    //   ? files["howToUseImage"][0].path
    //   : null;
    const howToUse = { description: howToUseText };

    const product = await model.ProductModel.findByIdAndUpdate(
      req.params.id,
      {
        productCustomUrl,
        productTitle,
        productSubtitle,
        HSN : productHSN || '',
        productOGSiteName,
        productSku,
        productFacebookDescription,
        productMetaDiscription,
        productTwitterDescription,
        name,
        availableColors: availableColors ? JSON.parse(availableColors) : null,
        productFaq: productFaq ? JSON.parse(productFaq) : null,
        relatedProduct: relatedProduct ? JSON.parse(relatedProduct) : null,
        boughtText,
        productBought,
        productSelected: productSelected !== "null" ? productSelected : null,
        sizeOrColor,
        productCustomScript,
        price,
        thumbnail: thumbnail,
        tax,
        discountedPrice,
        description,
        category: categoryIds,
        images,
        features,
        tags: tags ? JSON.parse(tags) : null,
        howToUse,
        ingredients: ingredients ? JSON.parse(ingredients) : null,
        isDraft,
        stock,
      },
      { new: true }
    )
      .populate("category")
      .populate("ingredients")
      .populate("tags")
      .populate("availableColors");

    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    const __filename = fileURLToPath(import.meta.url);
    const __dirname = path.dirname(__filename);

    const templatePath = path.join(
      __dirname,
      "../templates",
      "NotifyEmail.html"
    );

    let emailHtml = fs.readFileSync(templatePath, "utf8");

    emailHtml = emailHtml
      .replace(/{{imagePublicUrl}}/g, process.env.BACKEND_PUBLIC_URL)
      .replace(/{{productImageUrl}}/g, process.env.BACKEND_URL + thumbnail)
      .replace(/{{productTitle}}/g, productTitle)
      .replace(/{{totalPrice}}/g, discountedPrice)
      .replace(
        /{{redirectUrl}}/g,
        process.env.FRONTEND_URL + "/product/" + productCustomUrl
      );

    const notifyMeEmailList = await model.NotifymeModel.find({
      productId: id,
    });

    for (const notifyEmail of notifyMeEmailList) {
      const mailOptions = {
        from: process.env.EMAIL_USER,
        to: notifyEmail.email,
        subject: "Back in Stock",
        html: emailHtml,
      };
      try {
        await sendMail.transporter.sendMail(mailOptions);
        console.log(`Email sent to: ${notifyEmail.email}`);
      } catch (error) {
        console.error(`Failed to send email to: ${notifyEmail.email}`, error);
      }
    }

    await logEvent(
      req.user.id,
      "Product Updated",
      `Product updated with ID ${product._id}`,
      { productId: product._id }
    );
    res.status(200).json({ message: "Product updated successfully", product });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: error.message });
  }
};

const deleteProduct = async (req, res) => {
  try {
    const productId = req.params.id;

    await model.ProductModel.findByIdAndDelete(productId);

    res.status(200).json({ message: "Product deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const duplicateProduct = async (req, res) => {
  try {
    const productId = req.params.id;

    // Find the original product by its ID
    const originalProduct = await model.ProductModel.findById(productId);

    if (!originalProduct) {
      return res.status(404).json({ message: "Product not found" });
    }

    // Create a new product by duplicating the original product's data
    const newProduct = new model.ProductModel({
      ...originalProduct.toObject(),
      isDraft: true,
      productCustomUrl: `${originalProduct?.productCustomUrl}-2`,
      _id: undefined, // Let MongoDB generate a new ID
      createdAt: undefined, // If you have a createdAt field, reset it
      updatedAt: undefined, // If you have an updatedAt field, reset it
    });

    // Save the new duplicated product
    await newProduct.save();

    res.status(201).json({
      message: "Product duplicated successfully",
      product: newProduct,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const searchProducts = async (req, res) => {
  const { query } = req.query;
  try {
    const products = await model.ProductModel.find({
      $text: { $search: query },
    })
      .populate("category")
      .populate("ingredients")
      .populate("tags")
      .populate("availableColors");
    res.status(200).json(products);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const filterProducts = async (req, res) => {
  const { priceMin, priceMax, category } = req.query;
  try {
    const products = await model.ProductModel.find({
      price: { $gte: priceMin || 0, $lte: priceMax || Infinity },
      category,
    })
      .populate("category")
      .populate("ingredients")
      .populate("tags")
      .populate("availableColors");
    res.status(200).json(products);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const sortProducts = async (req, res) => {
  const { sortBy } = req.query;
  const allowedSortFields = ["price", "createdAt", "productTitle", "stock", "discountedPrice"];
  const safeSortBy = allowedSortFields.includes(sortBy) ? sortBy : "createdAt";
  try {
    const products = await model.ProductModel.find()
      .sort({ [safeSortBy]: 1 })
      .populate("category")
      .populate("ingredients")
      .populate("tags")
      .populate("availableColors");
    res.status(200).json(products);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getProductsByCategoryURL = async (req, res) => {
  try {
    console.log(req.params.categoryId);
    const category = await model.CategoryModel.findOne({
      customURL: req.params.categoryId,
    });

    if (!category) {
      return res.status(404).json({ message: "Category not found" });
    }

    const products = await model.ProductModel.find({
      category: category._id,
      isDraft: false,
      productSelected: null,
    })
      .populate("category")
      .populate("ingredients")
      .populate("tags")
      .populate("availableColors");
    // Fetch reviews and calculate avgReview and totalReview for each product
    const updatedProducts = await Promise.all(
      products.map(async (product) => {
        // Find all reviews for the current product
        const reviews = await model.ReviewModel.find({
          product: product._id,
          isApproved: true,
        });

        // Calculate total reviews
        const totalReview = reviews.length;

        // Calculate average rating
        const avgReview = totalReview
          ? reviews.reduce((sum, review) => sum + review.rating, 0) /
            totalReview
          : 0;

        // Add avgReview and totalReview to the product object
        return {
          ...product.toObject(),
          avgReview,
          totalReview,
        };
      })
    );

    // Respond with the updated product data
    res.status(200).json(updatedProducts);
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: error.message });
  }
};
const getProductsByCategoryId = async (req, res) => {
  try {
    const category = await model.CategoryModel.findOne({
      _id: req.params.categoryId,
    });

    if (!category) {
      return res.status(404).json({ message: "Category not found" });
    }

    const products = await model.ProductModel.find({
      category: category._id,
      isDraft: false,
      productSelected: null,
    })
      .populate("category")
      .populate("ingredients")
      .populate("tags")
      .populate("availableColors");

    const updatedProducts = await Promise.all(
      products.map(async (product) => {
        // Find all reviews for the current product
        const reviews = await model.ReviewModel.find({
          product: product._id,
          isApproved: true,
        });

        // Calculate total reviews
        const totalReview = reviews.length;

        // Calculate average rating
        const avgReview = totalReview
          ? reviews.reduce((sum, review) => sum + review.rating, 0) /
            totalReview
          : 0;

        // Add avgReview and totalReview to the product object
        return {
          ...product.toObject(),
          avgReview,
          totalReview,
        };
      })
    );

    // Respond with the updated product data
    res.status(200).json(updatedProducts);
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: error.message });
  }
};

const getUniquesSizes = async (req, res) => {
  try {
    const result = await model.ProductModel.aggregate([
      { $unwind: "$variants" }, // Unwind the variants array
      { $group: { _id: "$variants.size" } }, // Group by size to get distinct sizes
      { $project: { _id: 0, size: "$_id" } }, // Fo
    ]);
    console.log(result);

    const uniqueSizes = result.map((item) => item.size);
    res.status(200).json(uniqueSizes);
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Server Error" });
  }
};

const getNewArrivalTrendingProduct = async (req, res) => {
  try {
    // Query for trending products: Find products whose tags include a Tag document with "trending" (case-insensitive)
    const allProducts = await model.ProductModel.find({
      isDraft: false,
      productSelected: null,
    })
      .populate("tags")
      .populate("category")
      .populate("ingredients")
      .populate("relatedProduct")
      .populate("availableColors");

    const trendingProducts = allProducts
      .filter((product) =>
        product.tags.some((tag) => /trending/i.test(tag.name))
      )
      .slice(0, 4);
    // Query for new arrival products: Find the latest 8 products by creation date
    const newArrivalProducts = await model.ProductModel.find({
      isDraft: false,
      productSelected: null,
    })
      .sort({ createdAt: -1 }) // Sort by latest
      .limit(8) // Limit to 8 products
      .populate("category")
      .populate("ingredients")
      .populate("relatedProduct")
      .populate("availableColors")
      .populate("tags");

    // Combine results into an object
    res.status(200).json({
      trendingProducts,
      newArrivalProducts,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: error.message });
  }
};
const getProductReviews = async (req, res) => {
  try {
    const userId = req.user?.id;
    const productId = req.params.id;
    const reviews = await model.ReviewModel.find({
      product: productId,
      isApproved: true,
    }).populate("user");

    // Calculate the average rating
    const totalRatings = reviews.reduce(
      (acc, review) => acc + review.rating,
      0
    );
    const avgRating =
      reviews.length > 0 ? (totalRatings / reviews.length).toFixed(2) : 0;

    const distribution = {
      excellent: reviews.filter((review) => review.rating === 5).length,
      veryGood: reviews.filter((review) => review.rating === 4).length,
      average: reviews.filter((review) => review.rating === 3).length,
      poor: reviews.filter((review) => review.rating === 2).length,
      terrible: reviews.filter((review) => review.rating === 1).length,
    };

    let hasReviewed = false;

    if (userId) {
      hasReviewed = await model.ReviewModel.findOne({
        product: productId,
        user: userId,
      });
    }

    if (!hasReviewed || hasReviewed == null) {
      hasReviewed = false;
    }
    res.status(200).json({
      reviews,
      avgRating,
      distribution,
      hasReviewed: hasReviewed ? true : false,
      ...(userId ? {} : { message: "Please login to leave a review" }),
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: error.message });
  }
};

const getAllReviews = async (req, res) => {
  try {
    const reviews = await model.ReviewModel.find()
      .populate("product")
      .populate("user")
      .sort({ createdAt: -1 });

    res.status(200).json({ reviews });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: error.message });
  }
};

const addProductReview = async (req, res) => {
  const userId = req.user.id;
  const { reviewTitle, reviewContent, rating } = req.body;

  try {
    // Handling uploaded image
    const reviewImage =
      req.files && req.files.reviewImage ? req.files.reviewImage[0].path : null;

    // Handling uploaded video
    const reviewVideo =
      req.files && req.files.reviewVideo ? req.files.reviewVideo[0].path : null;

    // Creating the review object
    const review = await model.ReviewModel.create({
      product: req.params.id,
      rating,
      title: reviewTitle,
      user: userId,
      comment: reviewContent,
      image: reviewImage,
      video: reviewVideo,
      isApproved: false,
      status: "Pending",
    });

    return res.status(201).json({
      message: "Review added successfully!",
      review,
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ message: "Failed to add review" });
  }
};

const deleteProductReview = async (req, res) => {
  try {
    await model.ReviewModel.findByIdAndDelete(req.params.id);

    return res.status(201).json({
      message: "Review deleted successfully!",
      success: true,
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ message: "Failed to add review" });
  }
};

const approveOrRejectReview = async (req, res) => {
  try {
    const { reviewId } = req.params;
    const { approve } = req.body;

    let statusText;
    if (approve === true) {
      statusText = "Approved";
    } else if (approve === false) {
      statusText = "Rejected";
    } else {
      return res.status(400).json({ message: "approve must be true or false" });
    }

    const review = await model.ReviewModel.findByIdAndUpdate(reviewId, {
      isApproved: approve,
      status: statusText,
    }, { new: true });

    if (!review) {
      return res.status(404).json({ message: "Review not found" });
    }

    return res.status(200).json({
      message: `Review ${approve ? "Approved" : "Rejected"} successfully!`,
      review,
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ message: "Failed to update review" });
  }
};

const postProductVisibility = async (req, res) => {
  try {
    const { productId, isDraft } = req.body;

    const product = await model.ProductModel.findByIdAndUpdate(
      productId,
      { isDraft },
      { new: true }
    );

    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }
    res
      .status(200)
      .json({ message: "Product visibility updated successfully", product });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export default {
  addProduct,
  getAllProducts,
  getProductById,
  updateProduct,
  deleteProduct,
  searchProducts,
  duplicateProduct,
  filterProducts,
  sortProducts,
  getProductsByCategoryURL,
  getProductsByCategoryId,
  getNewArrivalTrendingProduct,
  getProductReviews,
  getAllReviews,
  addProductReview,
  getUniquesSizes,
  approveOrRejectReview,
  getProductByIdForAdmin,
  postProductVisibility,
  getAllProductsForAdmin,
  deleteProductReview,
  getProductForRelated
};

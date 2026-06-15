import mongoose from "mongoose";

const howToUseSchema = new mongoose.Schema({
  description: {
    type: String,
  },
});

const productSchema = new mongoose.Schema({
  productTitle: {
    type: String,
  },
  productSubtitle: {
    type: String,
  },
  productCustomUrl: {
    type: String,
  },
  productMetaDiscription: {
    type: String,
  },
  productCustomScript: {
    type: String,
  },
  productSku: {
    type: String,
  },
  productOGSiteName: {
    type: String,
  },
  productTwitterDescription: {
    type: String,
  },
  productFacebookDescription: {
    type: String,
  },
  sizeOrColor: {
    type: String,
  },
  boughtText: {
    type: String,
  },
  productBought: {
    type: String,
    default: "",
  },
  price: {
    type: String,
  },
  tax: {
    type: Number,
    default: 18,
  },
  HSN: {
    type: String,
  },
  discountedPrice: {
    type: String,
  },
  stock: {
    type: Number,
    default: 0,
  },
  name: {
    type: String,
  },
  description: {
    type: String,
  },
  category: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
    },
  ],
  tag: {
    type: String,
  },
  features: {
    type: String,
  },
  thumbnail: {
    type: String,
  },
  images: [
    {
      type: String,
    },
  ],
  ratings: {
    type: Number,
    default: 0,
  },
  availableColors: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Color",
    },
  ],
  reviews: [
    {
      user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
      rating: {
        type: Number,
      },
      comment: {
        type: String,
      },
    },
  ],
  productFaq: [
    {
      question: {
        type: String,
      },
      answer: {
        type: String,
      },
    },
  ],
  relatedProduct: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
    },
  ],
  productSelected: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Product",
    default: null,
  },
  howToUse: howToUseSchema,
  tags: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Tag",
    },
  ],
  ingredients: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ingredients",
    },
  ],

  createdAt: {
    type: Date,
    default: Date.now,
  },
  isDraft: {
    type: Boolean,
  },
});

export default mongoose.model("Product", productSchema);

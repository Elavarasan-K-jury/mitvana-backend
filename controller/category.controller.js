import model from "../model/index.js";

const getCategories = async (req, res) => {
  try {
    const categories = await model.CategoryModel.find();
    res.status(200).json(categories);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getCategoryById = async (req, res) => {
  try {
    const category = await model.CategoryModel.findById(req.params.id);
    if (!category) {
      return res.status(404).json({ message: "Category not found" });
    }
    res.status(200).json(category);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const createCategory = async (req, res) => {
  const { name, description, customURL, subCategories, isVisibleInNavigation } =
    req.body; // Text fields are stored in req.body
  const file = req.file; // File is stored in req.file

  if (!name) {
    return res.status(400).send({ msg: "Name required", success: false });
  }
  try {
    const generateSlug = (text) =>
      text
        .toString()
        .toLowerCase()
        .replace(/\s+/g, "-") 
        .replace(/[^\w-]+/g, "") 
        .replace(/--+/g, "-") 
        .replace(/^-+|-+$/g, "");

    const category = await model.CategoryModel.create({
      name,
      description,
      customURL: customURL || generateSlug(name),
      subCategories,
      isVisibleInNavigation: true,
      thumbnail: file?.path,
    });
    res
      .status(201)
      .json({ message: "Category created successfully", category });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: error.message });
  }
};

const updateCategory = async (req, res) => {
  const { name, description, customURL } = req.body; // Text fields are stored in req.body
  const file = req.file; // File is stored in req.file
  if (!name) {
    return res.status(400).send({ msg: "Name required", success: false });
  }
  try {
    const category = await model.CategoryModel.findByIdAndUpdate(
      req.params.id,
      { name, description, thumbnail: file?.path, customURL },
      { new: true }
    );
    if (!category) {
      return res.status(404).json({ message: "Category not found" });
    }
    res
      .status(200)
      .json({ message: "Category updated successfully", category });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const updateCategoryVisibility = async (req, res) => {
  const {id , visible} = req.body;

  try {
    const category = await model.CategoryModel.findByIdAndUpdate(
      id,
      { isVisibleInNavigation : visible },
      { new: true }
    );
    if (!category) {
      return res.status(404).json({ message: "Category not found" });
    }
    res
      .status(200)
      .json({ message: "Category Visibility updated successfully", category });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const AddPageCategory = async (req, res) => {
  console.log(req.body
    
  )
  const { layout, categories, title } = req.body; // Adjusted to receive an array
  console.log(layout,categories,title)
  try {
    let category = await model.pageCategoryModel.findOne({ layout });
    console.log(category)
    if (category) {
      category.categories = categories; // Update category array
      category.title = title; // Update title
      await category.save();

      return res.status(200).json({
        message: "Category updated successfully",
        category,
      });
    } else {
      const newCategory = new model.pageCategoryModel({
        layout,
        categories, // Store as an array
        title,
      });
      await newCategory.save();

      return res.status(201).json({
        message: "Category created successfully",
        category: newCategory,
      });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};


const getPageCategories = async (req, res) => {
  try {
    console.log(999999)
    const categories = await model.pageCategoryModel.find();
    console.log(99999999999 , categories)
    res.status(200).json(categories);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};



const deleteCategory = async (req, res) => {
  try {
    const category = await model.CategoryModel.findById(req.params.id);
    if (!category) {
      return res.status(404).json({ message: "Category not found" });
    }

    // Find or create the "Uncategorized" category
    let uncategorized = await model.CategoryModel.findOne({
      name: "Uncategorized",
    });
    if (!uncategorized) {
      uncategorized = await model.CategoryModel.create({
        name: "Uncategorized",
        description: "Default category for uncategorized items",
        isVisibleInNavigation: false,
        thumbnail: "",
      });
    }

    // Update products containing the deleted category
    const products = await model.ProductModel.find({ category: category._id });
    for (let product of products) {
      // Remove the deleted category
      product.category = product.category.filter(
        (catId) => catId.toString() !== category._id.toString()
      );

      // If no categories are left, assign "Uncategorized"
      if (product.category.length === 0) {
        product.category.push(uncategorized._id);
      }

      await product.save();
    }

    // Delete the category
    await category.deleteOne();

    res
      .status(200)
      .json({
        message:
          "Category deleted and products reassigned to 'Uncategorized' where necessary",
      });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export default {
  getCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
  updateCategoryVisibility,
  AddPageCategory,
  getPageCategories
};

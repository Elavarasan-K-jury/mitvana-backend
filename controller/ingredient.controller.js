import model from "../model/index.js";

const getIngredients = async (req, res) => {
  try {
    const ingredients = await model.IngredientModel.find();
    res.status(200).json(ingredients);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getIngredientById = async (req, res) => {
  try {
    const ingredient = await model.IngredientModel.findById(req.params.id);
    if (!ingredient) {
      return res.status(404).json({ message: "Ingredient not found" });
    }
    res.status(200).json(ingredient);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const createIngredient = async (req, res) => {
  const { title, description } = req.body;

  console.log(title , description , req.file.path)

  // const { image } = req.files;
  try {
    const ingredient = await model.IngredientModel.create({
      title,
      description,
      image : req.file.path,
    });
    res
      .status(201)
      .json({ message: "Ingredient created successfully", ingredient });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const updateIngredient = async (req, res) => {
  const { title, description, image } = req.body;
  try {
    let updateData = { title, description }; // Initialize with fields that should always be updated
  
    if (req.file) {
      updateData.image = req.file.path; // Update image only if req.file exists
    }
    const ingredient = await model.IngredientModel.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true }
    );
    if (!ingredient) {
      return res.status(404).json({ message: "Ingredient not found" });
    }
    res
      .status(200)
      .json({ message: "Ingredient updated successfully", ingredient });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const deleteIngredient = async (req, res) => {
  try {
    const ingredient = await model.IngredientModel.findByIdAndDelete(
      req.params.id
    );
    if (!ingredient) {
      return res.status(404).json({ message: "Ingredient not found" });
    }
    res.status(200).json({ message: "Ingredient deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export default {
  getIngredients,
  getIngredientById,
  createIngredient,
  updateIngredient,
  deleteIngredient,
};

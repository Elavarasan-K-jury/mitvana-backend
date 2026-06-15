import model from "../model/index.js";

// Get all colors
const getColors = async (req, res) => {
  try {
    const colors = await model.ColorModel.find().populate("childColor"); // Populating childColor
    res.status(200).json(colors);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get color by ID
const getColorById = async (req, res) => {
  try {
    const color = await model.ColorModel.findById(req.params.id).populate(
      "childColor"
    ); // Populating childColor
    if (!color) {
      return res.status(404).json({ message: "Color not found" });
    }
    res.status(200).json(color);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Create a new color
const createColor = async (req, res) => {
  const { parentColor, childColor, colorCode } = req.body;
  try {
    const newColor = await model.ColorModel.create({
      parentColor,
      childColor,
      colorCode,
    });
    res
      .status(201)
      .json({ message: "Color created successfully", color: newColor });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Update a color by ID
const updateColor = async (req, res) => {
  const { parentColor, childColor, colorCode } = req.body;
  try {
    const updatedColor = await model.ColorModel.findByIdAndUpdate(
      req.params.id,
      { parentColor, childColor, colorCode },
      { new: true }
    ).populate("childColor"); // Populating childColor
    if (!updatedColor) {
      return res.status(404).json({ message: "Color not found" });
    }
    res
      .status(200)
      .json({ message: "Color updated successfully", color: updatedColor });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Delete a color by ID
const deleteColor = async (req, res) => {
  try {
    const deletedColor = await model.ColorModel.findByIdAndDelete(
      req.params.id
    );
    if (!deletedColor) {
      return res.status(404).json({ message: "Color not found" });
    }
    res.status(200).json({ message: "Color deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get child colors by parent color
const getChildColorsByParent = async (req, res) => {
  const { parentColor } = req.params;
  try {
    // Find all colors where the parentColor matches and populate their childColor
    const childColors = await model.ColorModel.find({ parentColor }).populate(
      "childColor"
    );
    if (childColors.length === 0) {
      return res
        .status(404)
        .json({
          message: "No child colors found for the specified parent color",
        });
    }
    res.status(200).json(childColors);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export default {
  getColors,
  getColorById,
  createColor,
  updateColor,
  deleteColor,
  getChildColorsByParent,
};

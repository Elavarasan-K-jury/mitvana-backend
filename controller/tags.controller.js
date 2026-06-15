
import model from "../model/index.js";

const getTags = async (req, res) => {
  try {
    const tags = await model.TagsModel.find();
    res.status(200).json(tags);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getTagById = async (req, res) => {
  try {
    const tag = await model.TagsModel.findById(req.params.id);
    if (!tag) {
      return res.status(404).json({ message: "tag not found" });
    }
    res.status(200).json(tag);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const createTag = async (req, res) => {
  const { name, description } = req.body;
  console.log(req.body)
  try {
    const tag = await model.TagsModel.create({ name, description });
    res.status(201).json({ message: "Tag created successfully", tag });
  } catch (error) {
    console.log(error)
    res.status(500).json({ message: error.message });
  }
};

const updateTag = async (req, res) => {
  const { name, description } = req.body;
  try {
    const tag = await model.TagsModel.findByIdAndUpdate(
      req.params.id,
      { name, description },
      { new: true }
    );
    if (!tag) {
      return res.status(404).json({ message: "tag not found" });
    }
    res.status(200).json({ message: "Tag updated successfully", tag });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const deleteTag = async (req, res) => {
  try {
    const tag = await model.TagsModel.findByIdAndDelete(req.params.id);
    if (!tag) {
      return res.status(404).json({ message: "tag not found" });
    }
    res.status(200).json({ message: "Tag deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export default {
  getTags,
  getTagById,
  createTag,
  updateTag,
  deleteTag,
};

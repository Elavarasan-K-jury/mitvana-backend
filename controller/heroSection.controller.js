import model from "../model/index.js";

// Upload hero images
const uploadHeroImages = async (req, res) => {
  try {
    // Extract uploaded file paths and contents for new images
    const newImages = req.files["new_images[]"]?.map((file, index) => ({
      url: file.path,
      content: req.body.new_contents ? req.body.new_contents[index] : "",
    })) || [];


    // Extract existing images with their content
    const existingImages = req.body["existing_images"]
      ? JSON.parse(req.body["existing_images"])
      : [];

    // Merge existing and new images
    const allImages = [...existingImages, ...newImages];

    const existingHeroImage = await model.HeroSectionModel.findOne();

    if (existingHeroImage) {
      // Update existing document with both existing and new images
      existingHeroImage.images = allImages;
      await existingHeroImage.save();
      return res
        .status(200)
        .json({ message: "Hero images updated successfully" });
    }

    // Create a new document if no existing hero image is found
    await model.HeroSectionModel.create({ images: allImages });
    res.status(201).json({ message: "Hero images uploaded successfully" });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: error.message });
  }
};

// Get all uploaded hero images
const getHeroImages = async (req, res) => {
  try {
    const heroImages = await model.HeroSectionModel.find();
    res.status(200).json(heroImages);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export default {
  uploadHeroImages,
  getHeroImages,
};

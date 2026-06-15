import model from "../model/index.js";

export const createDefaultCategory = async () => {
    try {
      const uncategorized = await model.CategoryModel.findOneAndUpdate(
        { name: "Uncategorized" }, // Find by name
        {
          name: "Uncategorized",
          description: "Default category for uncategorized items",
          isVisibleInNavigation: false,
          thumbnail: "", // Add a default thumbnail URL if needed
        },
        { upsert: true, new: true } // Create it if it doesn't exist
      );
  
      console.log("Default 'Uncategorized' category:", uncategorized);
    } catch (error) {
      console.error("Error creating default category:", error);
    }
  };
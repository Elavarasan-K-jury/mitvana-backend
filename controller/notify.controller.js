import model from "../model/index.js";

const postNotifyMeEmail = async (req, res) => {
  try {
    const { email, productId } = req.body;

    const isPresent = await model.NotifymeModel.findOne({ email, productId });

    if (!isPresent) {
      await model.NotifymeModel.create({
        email,
        productId,
      });
    }

    res.status(200).json({ message: "Email successfully saved" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export default {
  postNotifyMeEmail,
};

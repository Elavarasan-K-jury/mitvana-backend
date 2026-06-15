import model from "../model/index.js";

const postSubscriptionEmail = async (req, res) => {
  try {
    const { email } = req.body;

    const isPresent = await model.SubscriptionModel.findOne({ email });

    if (!isPresent) {
      await model.SubscriptionModel.create({ email });
    }

    res.status(200).json({ message: "Email successfully saved" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getAllSubscriptionEmail = async (req, res) => {
  try {
    const emails = await model.SubscriptionModel.find();
    res.status(200).json({ message: "Successfully retrieved", emails });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const editSubscriptionEmail = async (req, res) => {
  try {
    const { id } = req.params;
    const { email } = req.body;

    const updatedEmail = await model.SubscriptionModel.findByIdAndUpdate(id, { email }, { new: true });

    if (!updatedEmail) {
      return res.status(404).json({ message: "Email not found" });
    }

    res.status(200).json({ message: "Email successfully updated", updatedEmail });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const deleteSubscriptionEmail = async (req, res) => {
  try {
    const { id } = req.params;

    const deletedEmail = await model.SubscriptionModel.findByIdAndDelete(id);

    if (!deletedEmail) {
      return res.status(404).json({ message: "Email not found" });
    }

    res.status(200).json({ message: "Email successfully deleted" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export default {
  postSubscriptionEmail,
  getAllSubscriptionEmail,
  editSubscriptionEmail,
  deleteSubscriptionEmail
};

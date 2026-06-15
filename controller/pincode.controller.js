import model from "../model/index.js";

const getPincodeDetail = async (req, res) => {
  try {
    const { pinCode, price } = req.body;
    const pincodeDetailDoc = await model.PincodeModel.findOne({
      Pincode: parseInt(pinCode),
    });

    if (!pincodeDetailDoc) {
      return res.status(404).json({ message: "Pincode not found" });
    }

    const adminSetting = await model.SettingsModel.findOne();

    const minCartValueForFreeShipping = adminSetting
      ? adminSetting.minCartValueForFreeShipping
      : 1000;

    // Convert to plain JavaScript object
    const pincodeDetail = pincodeDetailDoc.toObject();

    // if (pincodeDetail.Service === "EDL") {
    //   pincodeDetail.dilveryCharge = 1440;
    // } else if (pincodeDetail.Service === "Yes") {
    //   pincodeDetail.dilveryCharge = 40;
    // }

    pincodeDetail.dilveryCharge =  parseFloat(price) >= minCartValueForFreeShipping ? 0 : 59;

    res.status(200).json({ message: "Pincode Successfully", pincodeDetail });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export default {
  getPincodeDetail,
};

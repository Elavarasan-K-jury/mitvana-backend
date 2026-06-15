import model from "../model/index.js";

const addOrUpdateShippingCharges = async (req, res) => {
    const { minCartValueForFreeShipping, topBannerText, adminEmail } = req.body;

    try {
        // Construct the update object dynamically to avoid overwriting with undefined
        const updateData = {};
        if (minCartValueForFreeShipping !== undefined) updateData.minCartValueForFreeShipping = minCartValueForFreeShipping;
        if (topBannerText !== undefined) updateData.topBannerText = topBannerText;
        if (adminEmail !== undefined) updateData.adminEmail = adminEmail;

        const charges = await model.SettingsModel.findOneAndUpdate(
            {}, // Filter: update the first (or only) document
            updateData, // Update data
            { new: true, upsert: true } // Return the updated document; create it if not found
        );

        res.status(200).json({ message: "Settings Updated Successfully", charges });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error updating settings", error: error.message });
    }
};

const getShippingCharge = async (req, res) => {
    try {
        const charges = await model.SettingsModel.findOne();
        if (!charges) {
            return res.status(404).json({ message: "Shipping charges not found" });
        }
        res.status(200).json(charges);
    } catch (error) {
        console.log(error);
        res.status(500).json({ message: error.message });
    }
};

export default {
    addOrUpdateShippingCharges,
    getShippingCharge
};

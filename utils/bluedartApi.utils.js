import axios from "axios";

const eshipzApi = axios.create({
  headers: {
    "Content-Type": "application/json",
    "X-API-TOKEN": process.env.SHIPPING_API_TOKEN,
  },
});
const apiRequest = async (fullEndpoint, method = "GET", data = null) => {
  try {
    const response = await eshipzApi({
      url: fullEndpoint,
      method,
      data,
    });
    return response.data;
  } catch (error) {
    if (error.response) {
      console.error("API Error:", error.response.data);
    } else {
      console.error("Network or Other Error:", error.message);
    }
    throw error;
  }
};

const createShippmentBlueDart = async (obj) => {
  try {
    const res = await apiRequest(
      "https://app.eshipz.com/api/v1/create-shipments",
      "POST",
      obj
    );

    console.log(res)
    return res?.data;
  } catch (error) {
    console.log(error);
  }
};

const trackShipmentBlueDart = async (obj) => {
  try {
    const res = await apiRequest(
      "https://app.eshipz.com/api/v2/trackings",
      "POST",
      obj
    );
    console.log(res)
    return res;
  } catch (error) {
    console.log(error);
  }
};

export { createShippmentBlueDart, trackShipmentBlueDart };

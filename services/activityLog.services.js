import model from "../model/index.js";

export const logEvent = async (
  user,
  event,
  message,
  data = {},
  status = "Success"
) => {
  try {
    await model.ActivityModel.create({ user, event, message, data, status });
  } catch (error) {
    console.error("Failed to log event:", error.message);
  }
};

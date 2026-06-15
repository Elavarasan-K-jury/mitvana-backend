import model from "../model/index.js";
import { trackShipmentBlueDart } from "../utils/bluedartApi.utils.js";
import { sendOrderStatusUpdateEmail } from "../utils/sendOrderStatusUpdate.js";

const BATCH_SIZE = 100;

export const updateTrackingStatus = async () => {
  try {
    let page = 0;
    let orders;

    do {
      orders = await model.OrderModel.find()
        .populate("user")
        .skip(page * BATCH_SIZE)
        .limit(BATCH_SIZE);

      await Promise.all(
        orders.map(async (order) => {
          try {
            if (order?.shipmentDetails?.trackingNumbers?.length > 0) {
              const trackingNumber = order.shipmentDetails.trackingNumbers[0];
              const trackingDetails = await trackShipmentBlueDart({
                track_id: trackingNumber,
              });

              if (trackingDetails?.length > 0) {
                const latestTag = trackingDetails[0].tag;
                const statusMap = {
                  InfoReceived: "Order Placed",
                  PickedUp: "Dispatched",
                  InTransit: "In Transit",
                  OutForDelivery: "Out for Delivery",
                  Delivered: "Delivered",
                };
                const newStatus = statusMap[latestTag];

                const statusesToSend = [
                  "In Transit",
                  "Dispatched",
                  "Out for Delivery",
                  "Delivered",
                ];

                if (newStatus && order.orderStatus !== newStatus) {
                  order.orderStatus = newStatus;
                  if(statusesToSend.includes(newStatus)){
                    await sendOrderStatusUpdateEmail(
                      order.user,
                      order,
                      newStatus
                    );
                  }
                 
                  await order.save();
                }
              }
            }
          } catch (err) {
            console.error(`Failed to update order ${order._id}:`, err);
          }
        })
      );

      page++;
    } while (orders.length === BATCH_SIZE);
  } catch (error) {
    console.error("Error updating tracking status:", error);
  }
};

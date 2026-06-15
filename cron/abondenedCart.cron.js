import nodemailer from "nodemailer";
import model from "../model/index.js";
import { fileURLToPath } from "url";
import fs from "fs";
import path from "path";

// Set up the email transporter using nodemailer (example with Gmail)
const transporter = nodemailer.createTransport({
  host: process.env.MAIL_HOST, // Use your MAIL_HOST from environment variables
  port: 465, // Standard SMTP port for sending emails
  secure: true, // Set to true for port 465, false for port 587
  auth: {
    user: process.env.MAIL_USER, // Your IONOS SMTP username
    pass: process.env.MAIL_PASS, // Your IONOS SMTP password
  },
});

// Function to send the abandoned cart email
const sendAbandonedCartEmail = async (user, order) => {
  const __filename = fileURLToPath(import.meta.url);
  const __dirname = path.dirname(__filename);

  const templatePath = path.join(
    __dirname,
    "../templates",
    "cartAbondened.html"
  );

  let emailHtml = fs.readFileSync(templatePath, "utf8");

  let orderItemsHtml = "";
  order?.items?.forEach((item) => {
    const totalPrice =
      (item?.product?.discountedPrice
        ? parseFloat(item.product.discountedPrice)
        : parseFloat(item.product.price)) * item.quantity;
    orderItemsHtml += `
        <table
        align="center"
        border="0"
        cellpadding="0"
        cellspacing="0"
        class="row row-6"
        role="presentation"
        style="mso-table-lspace: 0pt; mso-table-rspace: 0pt"
        width="100%"
      >
        <tbody>
          <tr>
            <td>
              <table
                align="center"
                border="0"
                cellpadding="0"
                cellspacing="0"
                class="row-content"
                role="presentation"
                style="
                  mso-table-lspace: 0pt;
                  mso-table-rspace: 0pt;
                  background-color: #ffffff;
                  color: #333;
                  width: 650px;
                  margin: 0 auto;
                "
                width="650"
              >
                <tbody>
                  <tr>
                    <td
                      class="column column-1"
                      style="
                        mso-table-lspace: 0pt;
                        mso-table-rspace: 0pt;
                        font-weight: 400;
                        text-align: left;
                        padding-bottom: 5px;
                        padding-top: 5px;
                        vertical-align: top;
                        border-top: 0px;
                        border-right: 0px;
                        border-bottom: 0px;
                        border-left: 0px;
                      "
                      width="25%"
                    >
                      <table
                        border="0"
                        cellpadding="0"
                        cellspacing="0"
                        class="image_block block-1"
                        role="presentation"
                        style="
                          mso-table-lspace: 0pt;
                          mso-table-rspace: 0pt;
                        "
                        width="100%"
                      >
                        <tr>
                          <td
                            class="pad"
                            style="
                              width: 100%;
                              padding-right: 0px;
                              padding-left: 0px;
                            "
                          >
                            <div
                              align="center"
                              class="alignment"
                              style="line-height: 10px"
                            >
                              <div style="max-width: 130.4px">
                                <img
                                  alt="Image"
                                  height="auto"
                                  src=${
                                    process.env.BACKEND_URL +
                                    item?.product?.thumbnail
                                  }
                                  style="
                                    display: block;
                                    height: auto;
                                    border: 0;
                                    width: 100%;
                                  "
                                  title="Image"
                                  width="130.4"
                                />
                              </div>
                            </div>
                          </td>
                        </tr>
                      </table>
                    </td>
                    <td
                      class="column column-2"
                      style="
                        mso-table-lspace: 0pt;
                        mso-table-rspace: 0pt;
                        font-weight: 400;
                        text-align: left;
                        border-right: 1px dotted #e8e8e8;
                        padding-bottom: 35px;
                        padding-top: 30px;
                        vertical-align: top;
                        border-top: 0px;
                        border-bottom: 0px;
                        border-left: 0px;
                      "
                      width="25%"
                    >
                      <table
                        border="0"
                        cellpadding="0"
                        cellspacing="0"
                        class="paragraph_block block-1"
                        role="presentation"
                        style="
                          mso-table-lspace: 0pt;
                          mso-table-rspace: 0pt;
                          word-break: break-word;
                        "
                        width="100%"
                      >
                        <tr>
                          <td
                            class="pad"
                            style="
                              padding-bottom: 5px;
                              padding-right: 10px;
                              padding-top: 10px;
                            "
                          >
                            <div
                              style="
                                color: #555555;
                                font-family: 'Lato', Tahoma, Verdana,
                                  Segoe, sans-serif;
                                font-size: 16px;
                                line-height: 120%;
                                text-align: left;
                                mso-line-height-alt: 19.2px;
                              "
                            >
                              <p
                                style="margin: 0; word-break: break-word"
                              >
                                <span
                                  style="
                                    word-break: break-word;
                                    color: rgb(33, 144, 227);
                                  "
                                  ><strong>${
                                    item?.product?.productTitle
                                  }</strong></span
                                >
                              </p>
                            </div>
                          </td>
                        </tr>
                      </table>
                    </td>
                    <td
                      class="column column-3"
                      style="
                        mso-table-lspace: 0pt;
                        mso-table-rspace: 0pt;
                        font-weight: 400;
                        text-align: left;
                        border-right: 1px dotted #e8e8e8;
                        padding-bottom: 5px;
                        padding-top: 55px;
                        vertical-align: top;
                        border-top: 0px;
                        border-bottom: 0px;
                        border-left: 0px;
                      "
                      width="25%"
                    >
                      <table
                        border="0"
                        cellpadding="0"
                        cellspacing="0"
                        class="paragraph_block block-1"
                        role="presentation"
                        style="
                          mso-table-lspace: 0pt;
                          mso-table-rspace: 0pt;
                          word-break: break-word;
                        "
                        width="100%"
                      >
                        <tr>
                          <td
                            class="pad"
                            style="
                              padding-bottom: 10px;
                              padding-left: 10px;
                              padding-right: 10px;
                            "
                          >
                            <div
                              style="
                                color: #555555;
                                font-family: 'Lato', Tahoma, Verdana,
                                  Segoe, sans-serif;
                                font-size: 20px;
                                line-height: 120%;
                                text-align: center;
                                mso-line-height-alt: 24px;
                              "
                            >
                              <p
                                style="margin: 0; word-break: break-word"
                              >
                                <span style="word-break: break-word"
                                  ><strong>${item?.quantity}</strong></span
                                >
                              </p>
                            </div>
                          </td>
                        </tr>
                      </table>
                      <div
                        class="spacer_block block-2"
                        style="
                          height: 50px;
                          line-height: 50px;
                          font-size: 1px;
                        "
                      >
                         
                      </div>
                    </td>
                    <td
                      class="column column-4"
                      style="
                        mso-table-lspace: 0pt;
                        mso-table-rspace: 0pt;
                        font-weight: 400;
                        text-align: left;
                        padding-bottom: 5px;
                        padding-top: 55px;
                        vertical-align: top;
                        border-top: 0px;
                        border-right: 0px;
                        border-bottom: 0px;
                        border-left: 0px;
                      "
                      width="25%"
                    >
                      <table
                        border="0"
                        cellpadding="0"
                        cellspacing="0"
                        class="paragraph_block block-1"
                        role="presentation"
                        style="
                          mso-table-lspace: 0pt;
                          mso-table-rspace: 0pt;
                          word-break: break-word;
                        "
                        width="100%"
                      >
                        <tr>
                          <td class="pad" style="padding-right: 15px">
                            <div
                              style="
                                color: #555555;
                                font-family: 'Lato', Tahoma, Verdana,
                                  Segoe, sans-serif;
                                font-size: 20px;
                                line-height: 120%;
                                text-align: center;
                                mso-line-height-alt: 24px;
                              "
                            >
                              <p
                                style="margin: 0; word-break: break-word"
                              >
                                <span style="word-break: break-word"
                                  ><span style="word-break: break-word"
                                    ><strong>₹${totalPrice}</strong></span
                                  ></span
                                >
                              </p>
                            </div>
                          </td>
                        </tr>
                      </table>
                    </td>
                  </tr>
                </tbody>
              </table>
            </td>
          </tr>
        </tbody>
      </table>
      `;
  });
  emailHtml = emailHtml
    .replace(/{{cartInfo}}/g, orderItemsHtml)
    .replace(/{{imagePublicUrl}}/g, process.env.BACKEND_PUBLIC_URL);

  const mailOptions = {
    from: process.env.EMAIL_USER,
    to: user?.email,
    subject: "Your Cart Is Waiting",
    html: emailHtml,
  };

  try {
    await transporter.sendMail(mailOptions);
    await model.CartModel.findByIdAndUpdate(order?._id, {
      isMailSent: true,
    });
    console.log(`Abandoned cart email sent to ${user.email}`);
  } catch (error) {
    console.error("Error sending email:", error);
  }
};

// Main function to find and handle abandoned carts
export const checkAbandonedCarts = async () => {
  const twoDaysAgo = new Date();
  twoDaysAgo.setDate(twoDaysAgo.getDate() - 2);

  try {
    const abandonedCarts = await model.CartModel.find({
      createdAt: { $lt: twoDaysAgo },
    }).populate("user");

    for (const cart of abandonedCarts) {
      if (cart && cart.items?.length > 0 && !cart.isMailSent) {
        const user = await model.UserModel.findById(cart.user);
        if (user) {
          await sendAbandonedCartEmail(user, cart);
        }
      }
    }
  } catch (error) {
    console.error("Error checking abandoned carts:", error);
  }
};

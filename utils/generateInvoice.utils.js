import fs from "fs";
import path from "path";
import puppeteer from "puppeteer";
import { fileURLToPath } from "url";
function formatDate(dateString) {
  const date = new Date(dateString);
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function numberToWord(n) {
  if (n < 0) return false;

  let single_digit = [
    "",
    "One",
    "Two",
    "Three",
    "Four",
    "Five",
    "Six",
    "Seven",
    "Eight",
    "Nine",
  ];
  let double_digit = [
    "Ten",
    "Eleven",
    "Twelve",
    "Thirteen",
    "Fourteen",
    "Fifteen",
    "Sixteen",
    "Seventeen",
    "Eighteen",
    "Nineteen",
  ];
  let below_hundred = [
    "Twenty",
    "Thirty",
    "Forty",
    "Fifty",
    "Sixty",
    "Seventy",
    "Eighty",
    "Ninety",
  ];

  if (n === 0) return "Zero";

  function translate(num) {
    let word = "";
    if (num < 10) {
      word = single_digit[num] + " ";
    } else if (num < 20) {
      word = double_digit[num - 10] + " ";
    } else if (num < 100) {
      let rem = translate(num % 10);
      word = below_hundred[Math.floor(num / 10) - 2] + " " + rem;
    } else if (num < 1000) {
      word =
        single_digit[Math.floor(num / 100)] +
        " Hundred " +
        translate(num % 100);
    } else if (num < 1000000) {
      word =
        translate(Math.floor(num / 1000)).trim() +
        " Thousand " +
        translate(num % 1000);
    } else if (num < 1000000000) {
      word =
        translate(Math.floor(num / 1000000)).trim() +
        " Million " +
        translate(num % 1000000);
    } else {
      word =
        translate(Math.floor(num / 1000000000)).trim() +
        " Billion " +
        translate(num % 1000000000);
    }
    return word.trim();
  }

  let integerPart = Math.floor(n);
  let decimalPart = Math.round((n - integerPart) * 100); // Taking two decimal places

  let result = translate(integerPart);

  if (decimalPart > 0) {
    result += " and " + translate(decimalPart) + " Paise";
  }

  return result.trim() + " ONLY";
}

const round2 = (n) => Math.round(n * 100) / 100;

export async function generateInvoicePDF(order, selectedAddress) {
  try {
    const { address, city, state, postalCode, country } = selectedAddress;
    const __filename = fileURLToPath(import.meta.url);
    const __dirname = path.dirname(__filename);

    const templatePath = path.join(__dirname, "../templates/invoice.html");
    let html = fs.readFileSync(templatePath, "utf8");

    // Replace placeholders with actual data

    const currentDate = new Date();
    const formattedDate = `${currentDate
      .getDate()
      .toString()
      .padStart(2, "0")}${(currentDate.getMonth() + 1)
      .toString()
      .padStart(2, "0")}${currentDate.getFullYear()}`;

    const uniqueNumber = Math.floor(100 + Math.random() * 900);
    const ackNo = `${formattedDate}${(order?.orderID || uniqueNumber).replace(
      "#",
      "",
    )}`;

    html = html
      .replace(/{{imagePublicUrl}}/g, process.env.BACKEND_PUBLIC_URL)
      .replace(/{{userName}}/g, order?.user?.name)
      .replace(/{{userAddress}}/g, address)
      .replace(/{{userCity}}/g, city)
      .replace(/{{userState}}/g, state)
      .replace(/{{userPostalCode}}/g, postalCode)
      .replace(/{{ackDate}}/g, formatDate(new Date()))
      .replace(/{{ackNumber}}/g, ackNo);

    let orderItemsHtml = "";
    order?.orderItems?.forEach((item, index) => {
      // const productPrice = item?.product?.discountedPrice
      //   ? parseFloat(item.product.discountedPrice).toFixed(2)
      //   : parseFloat(item.product.price).toFixed(2);

      // const totalPrice =
      //   (item?.product?.discountedPrice
      //     ? parseFloat(item.product.discountedPrice)
      //     : parseFloat(item.product.price)) * item.quantity;

      // // Calculate the total price after tax for all items
      // const totalPriceAfterTax = (
      //   totalPrice -
      //   totalPrice * ((item?.product?.tax || 0) / 100 || 0.18)
      // ).toFixed(2);
      // // const totalPriceAfterTax = (totalPrice / 1.18).toFixed(2);

      const gstRate = (item?.product?.tax || 0) / 100 || 0.18; // fallback

      const productPriceInclGST = item?.product?.discountedPrice
        ? parseFloat(item.product.discountedPrice)
        : parseFloat(item.product.price);

      const itemTotalInclGST = productPriceInclGST * item.quantity;

      // Extract taxable value
      const totalPriceAfterTax = itemTotalInclGST / (1 + gstRate);

      orderItemsHtml += `
        <div class="data-grid">
          <div class="data-item center border-right">
            <p>${index + 1}</p>
          </div>
          <div class="data-item align-start border-right padding-large">
            <p class="bold-text">${item?.product?.productTitle}</p>
          </div>
          <div class="data-item center border-right">
            <p>${item?.product?.HSN || "30049011"}</p>
          </div>
          <div class="data-item center border-right">
            <p></p>
          </div>
          <div class="data-item center border-right">
            <p class="bold-text">${item?.quantity} Nos</p>
          </div>
          <div class="data-item center border-right">
            <p>${totalPriceAfterTax.toFixed(2)}</p>
          </div>
          <div class="data-item center border-right">
            <p>Nos</p>
          </div>
          <div class="data-item align-end padding-small">
            <p class="bold-text">${totalPriceAfterTax.toFixed(2)}</p>
          </div>
        </div>
      `;
    });

    html = html.replace(/{{orderItems}}/g, orderItemsHtml);

    // const GST_RATE = 0.18;
    // const HALF_GST = 0.09;

    // let taxableProductTotal = 0;
    // let totalProductQuantity = 0;

    // // ---------------- PRODUCTS ----------------
    // order?.orderItems?.forEach((item) => {
    //   console.log(item);
    //   const productPriceInclGST = item?.product?.discountedPrice
    //     ? parseFloat(item.product.discountedPrice)
    //     : parseFloat(item.product.price);

    //   const itemTotalInclGST = productPriceInclGST * item.quantity;

    //   // Extract taxable value (GST-exclusive)
    //   const itemTaxableValue = itemTotalInclGST / (1 + GST_RATE);

    //   taxableProductTotal += itemTaxableValue;
    //   totalProductQuantity += item.quantity;
    // });

    // // ---------------- SHIPPING ----------------
    // const shippingPriceInclGST = parseFloat(order?.shippingPrice || 0);
    // const taxableShippingCharge =
    //   shippingPriceInclGST > 0 ? shippingPriceInclGST / (1 + GST_RATE) : 0;

    // // ---------------- SUBTOTAL (WITHOUT TAX) ----------------
    // const subTotalCharges = taxableProductTotal + taxableShippingCharge;

    // // ---------------- GST ----------------
    // const cgst = subTotalCharges * HALF_GST;
    // const sgst = subTotalCharges * HALF_GST;
    // const totalTax = cgst + sgst;

    // // ---------------- TOTALS ----------------
    // const totalPriceWithoutTax = taxableProductTotal;
    // const totalPriceWithoutTaxIncludingShipping = subTotalCharges;

    // const discountPrice = parseFloat(order?.discountPrice || 0);

    // // Final payable amount
    // const totalOrderValue = subTotalCharges + totalTax - discountPrice;

    let taxableProductTotal = 0;
    let totalProductQuantity = 0;

    let cgst = 0;
    let sgst = 0;
    let igst = 0;

    const isIntraState = state.toLowerCase() === "karnataka";

    let orderItemsTaxHtml = "";

    if (isIntraState) {
      orderItemsTaxHtml += `
        <div class="border-top tax-breakdown-grid">
          <div class="border-right centered padding-4">HSN/SAC</div>
          <div class="border-right centered padding-4">Taxable Value</div>

          <div class="border-right">
            <div class="centered padding-4">CGST</div>
            <div class="rate-amount-grid border-top">
              <div class="border-right centered padding-4">Rate</div>
              <div class="centered padding-4">Amount</div>
            </div>
          </div>

          <div class="border-right">
            <div class="centered padding-4">SGST/UTGST</div>
            <div class="rate-amount-grid border-top">
              <div class="border-right centered padding-4">Rate</div>
              <div class="centered padding-4">Amount</div>
            </div>
          </div>

          <div class="centered flex-column padding-4">
            <p>Total</p>
            <p>Tax Amount</p>
          </div>
        </div>
      `;
    } else {
      orderItemsTaxHtml += `
        <div class="border-top tax-breakdown-grid-2">
          <div class="border-right centered padding-4">HSN/SAC</div>
          <div class="border-right centered padding-4">Taxable Value</div>

          <div class="border-right">
            <div class="centered padding-4">IGST</div>
            <div class="rate-amount-grid-2 border-top">
              <div class="border-right centered padding-4">Rate</div>
              <div class="centered padding-4">Amount</div>
            </div>
          </div>

          <div class="centered flex-column padding-4">
            <p>Total</p>
            <p>Tax Amount</p>
          </div>
        </div>
      `;
    }

    // ---------------- PRODUCTS ----------------
    order?.orderItems?.forEach((item) => {
      const gstRate = (item?.product?.tax || 0) / 100 || 0.18; // fallback

      const productPriceInclGST = item?.product?.discountedPrice
        ? parseFloat(item.product.discountedPrice)
        : parseFloat(item.product.price);

      const itemTotalInclGST = productPriceInclGST * item.quantity;

      // Extract taxable value
      const itemTaxableValue = itemTotalInclGST / (1 + gstRate);

      const itemTax = itemTotalInclGST - itemTaxableValue;

      taxableProductTotal += itemTaxableValue;
      totalProductQuantity += item.quantity;

      if (isIntraState) {
        orderItemsTaxHtml += `
        <div class="border-top tax-amount-grid">
          <div class="border-right padding-4 align-start">${item?.product?.HSN || "30049011"}</div>
          <div class="border-right centered padding-4">${itemTaxableValue.toFixed(2)}</div>
          <div class="border-right end padding-4">${gstRate * 100}%</div>
          <div class="border-right end padding-4">${(itemTax / 2).toFixed(2)}</div>
          <div class="border-right end padding-4">${gstRate * 100}%</div>
          <div class="border-right end padding-4">${(itemTax / 2).toFixed(2)}</div>
          <div class="end padding-4">${itemTax.toFixed(2)}</div>
        </div>
        `;
      } else {
        orderItemsTaxHtml += `
        <div class="border-top tax-amount-grid-2">
          <div class="border-right padding-4 align-start">${item?.product?.HSN || "30049011"}</div>
          <div class="border-right centered padding-4">${itemTaxableValue.toFixed(2)}</div>
          <div class="border-right end padding-4">${gstRate * 100}%</div>
          <div class="border-right end padding-4">${itemTax.toFixed(2)}</div>
          <div class="end padding-4">${itemTax.toFixed(2)}</div>
        </div>
        `;
      }

      if (isIntraState) {
        cgst += itemTax / 2;
        sgst += itemTax / 2;
      } else {
        igst += itemTax;
      }
    });

    // ---------------- SHIPPING ----------------
    const shippingPriceInclGST = parseFloat(order?.shippingPrice || 0);

    // assume shipping GST same as 18% (or make dynamic if needed)
    const SHIPPING_GST = 0.18;

    const taxableShippingCharge =
      shippingPriceInclGST > 0 ? shippingPriceInclGST / (1 + SHIPPING_GST) : 0;

    const shippingTax = shippingPriceInclGST - taxableShippingCharge;

    if (isIntraState) {
      cgst += shippingTax / 2;
      sgst += shippingTax / 2;
    } else {
      igst += shippingTax;
    }

    // ---------------- SUBTOTAL ----------------
    const subTotalCharges = taxableProductTotal + taxableShippingCharge;

    // ---------------- TOTAL TAX ----------------
    const totalTax = cgst + sgst + igst;

    // ---------------- TOTALS ----------------
    const totalPriceWithoutTax = taxableProductTotal;
    const totalPriceWithoutTaxIncludingShipping = subTotalCharges;

    const discountPrice = parseFloat(order?.discountPrice || 0);

    // Final payable amount
    const totalOrderValue = subTotalCharges + totalTax - discountPrice;

    if (isIntraState) {
      orderItemsTaxHtml += `
        <div class="border-top tax-amount-grid">
          <div class="border-right padding-4 align-start">Shipping Charges</div>
          <div class="border-right centered padding-4">${taxableShippingCharge.toFixed(2)}</div>
          <div class="border-right end padding-4">${SHIPPING_GST * 100}%</div>
          <div class="border-right end padding-4">${(shippingTax / 2).toFixed(2)}</div>
          <div class="border-right end padding-4">${SHIPPING_GST * 100}%</div>
          <div class="border-right end padding-4">${(shippingTax / 2).toFixed(2)}</div>
          <div class="end padding-4">${shippingTax.toFixed(2)}</div>
        </div>
        <div class="border-top tax-amount-grid">
          <div class="border-right end bold-text padding-4">Total</div>
          <div class="border-right centered bold-text padding-4">${totalPriceWithoutTaxIncludingShipping.toFixed(2)}</div>
          <div class="border-right padding-4"></div>
          <div class="border-right end bold-text padding-4">${cgst.toFixed(2)}</div>
          <div class="border-right padding-4"></div>
          <div class="border-right end bold-text padding-4">${sgst.toFixed(2)}</div>
          <div class="end bold-text padding-4">${totalTax.toFixed(2)}</div>
        </div>
      `;
      html = html.replace(/{{orderTaxItems}}/g, orderItemsTaxHtml);
    } else {
      orderItemsTaxHtml += `
        <div class="border-top tax-amount-grid-2">
          <div class="border-right padding-4 align-start">Shipping Charges</div>
          <div class="border-right centered padding-4">${taxableShippingCharge.toFixed(2)}</div>
          <div class="border-right end padding-4">${SHIPPING_GST * 100}%</div>
          <div class="border-right end padding-4">${shippingTax.toFixed(2)}</div>
          <div class="end padding-4">${shippingTax.toFixed(2)}</div>
        </div>
        <div class="border-top tax-amount-grid-2">
          <div class="border-right end bold-text padding-4">Total</div>
          <div class="border-right centered bold-text padding-4">${totalPriceWithoutTaxIncludingShipping.toFixed(2)}</div>
          <div class="border-right padding-4"></div>
          <div class="border-right end bold-text padding-4">${igst.toFixed(2)}</div>
          <div class="end bold-text padding-4">${totalTax.toFixed(2)}</div>
        </div>
      `;
      html = html.replace(/{{orderTaxItems}}/g, orderItemsTaxHtml);
    }

    if (isIntraState) {
      const taxHtml = `
        <div class="data-grid">
          <div class="data-item center border-right">
            <p></p>
          </div>
          <div
            class="data-item align-end italic-text border-right padding-large"
          >
            <p class="bold-text">CGST</p>
          </div>
          <div class="data-item center border-right">
            <p></p>
          </div>
          <div class="data-item center border-right">
            <p></p>
          </div>
          <div class="data-item center border-right">
            <p class="bold-text"></p>
          </div>
          <div class="data-item center border-right">
            <p></p>
          </div>
          <div class="data-item center border-right">
            <p></p>
          </div>
          <div class="data-item align-end padding-small">
            <p class="bold-text">${cgst.toFixed(2)}</p>
          </div>
        </div>
        <div class="data-grid">
          <div class="data-item center border-right">
            <p></p>
          </div>
          <div
            class="data-item align-end italic-text border-right padding-large"
          >
            <p class="bold-text">SGST</p>
          </div>
          <div class="data-item center border-right">
            <p></p>
          </div>
          <div class="data-item center border-right">
            <p></p>
          </div>
          <div class="data-item center border-right">
            <p class="bold-text"></p>
          </div>
          <div class="data-item center border-right">
            <p></p>
          </div>
          <div class="data-item center border-right">
            <p></p>
          </div>
          <div class="data-item align-end padding-small">
            <p class="bold-text">${sgst.toFixed(2)}</p>
          </div>
        </div>
      `;
      html = html.replace(/{{taxItems}}/g, taxHtml);
    } else {
      const taxHtml = `
        <div class="data-grid">
          <div class="data-item center border-right">
            <p></p>
          </div>
          <div
            class="data-item align-end italic-text border-right padding-large"
          >
            <p class="bold-text">IGST</p>
          </div>
          <div class="data-item center border-right">
            <p></p>
          </div>
          <div class="data-item center border-right">
            <p></p>
          </div>
          <div class="data-item center border-right">
            <p class="bold-text"></p>
          </div>
          <div class="data-item center border-right">
            <p></p>
          </div>
          <div class="data-item center border-right">
            <p></p>
          </div>
          <div class="data-item align-end padding-small">
            <p class="bold-text">${igst.toFixed(2)}</p>
          </div>
        </div>
      `;
      html = html.replace(/{{taxItems}}/g, taxHtml);
    }

    html = html
      .replace(/{{orderItems}}/g, orderItemsHtml)
      .replace(/{{cgst}}/g, isIntraState ? cgst.toFixed(2) : "0.00")
      .replace(/{{sgst}}/g, isIntraState ? sgst.toFixed(2) : "0.00")
      .replace(/{{igst}}/g, !isIntraState ? igst.toFixed(2) : "0.00")
      .replace(/{{totalTax}}/g, totalTax?.toFixed(2))
      // .replace(/{{totalPriceWithoutTax}}/g, totalPrice.toFixed(2))
      .replace(/{{totalPriceWithoutTax}}/g, totalPriceWithoutTax.toFixed(2))
      .replace(
        /{{totalPriceWithoutTaxIncludingShipping}}/g,
        totalPriceWithoutTaxIncludingShipping.toFixed(2),
      )
      .replace(/{{shippingCharges}}/g, taxableShippingCharge?.toFixed(2) || 0)
      .replace(/{{totalOrderValue}}/g, totalOrderValue?.toFixed(2))
      .replace(/{{totalProductQuantity}}/g, totalProductQuantity)
      .replace(/{{totalAmountInWords}}/g, numberToWord(totalOrderValue))
      .replace(/{{totalTaxInWords}}/g, numberToWord(parseFloat(totalTax)))
      .replace(/{{subTotalCharges}}/g, subTotalCharges?.toFixed(2))
      .replace(/{{discountPrice}}/g, discountPrice?.toFixed(2))
      .replace(
        /{{allHSN}}/g,
        order?.orderItems?.map((item) => item?.product?.HSN).join(", ") ||
          "30049011",
      );

    const sanitizedOrderID = order.orderID.replace(/#/g, "_");

    const pdfPath = path.join(
      __dirname,
      "../public/uploads",
      `invoice_${sanitizedOrderID}.pdf`,
    );

    // Create a PDF from the HTML
    const browser = await puppeteer.launch({
      args: ["--no-sandbox", "--disable-setuid-sandbox"],
    });
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: "domcontentloaded" });

    // await page.pdf({ path: pdfPath, format: "A4" });
    await page.pdf({
      path: pdfPath,
      width: "12in",
      height: "18in",
    });

    await browser.close();

    return pdfPath;
  } catch (error) {
    console.log(error);
  }
}

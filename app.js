import fs from "fs";
import csv from "csv-parser";
import { createObjectCsvWriter } from "csv-writer";

// 1. Define constants
const INPUT_FILE = "products_export.csv";
const OUTPUT_FILE = "output.csv";

// Shopunix required columns
const SHOPUNIX_COLUMNS = [
  "product_available",
  "product_barcode",
  "product_batch_no",
  "product_collections",
  "product_continue_selling",
  "product_detail__time",
  "product_detail__version",
  "product_dimensions",
  "product_discount",
  "product_expiry",
  "product_has_sku_barcode",
  "product_images__-",
  "product_key_features__-",
  "product_name",
  "product_per_customer_quantity",
  "product_price",
  "product_seo__description",
  "product_seo__keywords",
  "product_seo__title",
  "product_sku",
  "product_status",
  "product_stock",
  "product_tags",
  "product_tax",
  "product_type",
  "product_unit",
  "product_vendor",
  "product_weight",
  "score",
  "product_category",
  "product_subcategory",
  "product_brand",
  "product_created_at",
];

// Setup CSV writer
const csvWriter = createObjectCsvWriter({
  path: OUTPUT_FILE,
  header: SHOPUNIX_COLUMNS.map((col) => ({ id: col, title: col })),
});



// 2. Utility functions

// Safely parse a string into a positive number, else return ""
function safeNumber(value) {
  const num = parseFloat(value);
  return Number.isFinite(num) && num > 0 ? num.toString() : "";
}
//  Format Shopify category into "Category | Subcategory"
function formatProductType(categoryPath) {
  if (!categoryPath) return "";
  const parts = categoryPath.split(">").map((p) => p.trim());
  if (parts.length >= 2) {
    const secondLevel = parts[1];
    const lastLevel = parts[parts.length - 1];
    return `${secondLevel} | ${lastLevel}`;
  }
  return categoryPath.trim();
}

// Calculate discount percentage
function calculateDiscount(price, compareAt) {
  if (!price || !compareAt || compareAt <= price) return "";
  return (((compareAt - price) / compareAt) * 100).toFixed(0);
}


// 3. Row transformer

function mapRow(shopifyRow) {
  const price = parseFloat(shopifyRow["Variant Price"] || 0);
  const compareAt = parseFloat(shopifyRow["Variant Compare At Price"] || 0);

  if (!shopifyRow["Title"]) return null;

  return {
    product_available: shopifyRow["Status"] === "active" ? "true" : "false",
    product_barcode: shopifyRow["Variant Barcode"] || "",
    product_batch_no: "",
    product_collections: shopifyRow["Handle"] || "",
    product_continue_selling:
      shopifyRow["Variant Inventory Policy"] === "continue" ? "true" : "false",
    product_detail__time: "",
    product_detail__version: "",
    product_dimensions: "",
    product_discount: calculateDiscount(price, compareAt),
    product_expiry: "",
    product_has_sku_barcode:
      shopifyRow["Variant SKU"] && shopifyRow["Variant Barcode"] ? "true" : "false",
    "product_images__-": shopifyRow["Image Src"] || "",
    "product_key_features__-": "", 
    product_name: shopifyRow["Title"].trim(),
    product_per_customer_quantity: "",
    product_price: safeNumber(shopifyRow["Variant Price"]),
    product_seo__description: shopifyRow["SEO Description"] || "",
    product_seo__keywords: shopifyRow["Tags"] || "",
    product_seo__title: shopifyRow["SEO Title"] || "",
    product_sku: shopifyRow["Variant SKU"] || "",
    product_status: shopifyRow["Published"] === "TRUE" ? "true" : "false",
    product_stock: shopifyRow["Variant Inventory Qty"] || "",
    product_tags: shopifyRow["Tags"] || "",
    product_tax: shopifyRow["Variant Taxable"] === "TRUE" ? "1" : "0",
    product_type: formatProductType(
      shopifyRow["Product Category"] || shopifyRow["Type"]
    ),
    product_unit: shopifyRow["Variant Weight Unit"] || "",
    product_vendor: shopifyRow["Vendor"] || "",
    product_weight: safeNumber(shopifyRow["Variant Grams"]),
    score: "",
    product_category: shopifyRow["Product Category"] || "",
    product_subcategory: "",
    product_brand: shopifyRow["Vendor"] || "",
    product_created_at: shopifyRow["Published"] || "",
  };
}

// 4. CSV Processing
function convertShopifyToShopunix() {
  const records = [];

  fs.createReadStream(INPUT_FILE)
    .pipe(csv())
    .on("data", (row) => {
      const mapped = mapRow(row);
      if (mapped) records.push(mapped);
    })
    .on("end", async () => {
      try {
        await csvWriter.writeRecords(records);
        console.log(`✅ Converted ${records.length} rows -> ${OUTPUT_FILE}`);
      } catch (err) {
        console.error("❌ Error writing CSV:", err.message);
      }
    })
    .on("error", (err) => {
      console.error("❌ Error reading input CSV:", err.message);
    });
}

convertShopifyToShopunix();

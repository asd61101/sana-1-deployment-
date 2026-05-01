import mongoose from "mongoose";

const productSchema = new mongoose.Schema(
  {
    productName: {
      type: String,
      required: [true, "Product name is required"],
      trim: true,
      minlength: [2, "Product name must be at least 2 characters"],
      maxlength: [120, "Product name must be at most 120 characters"],
    },
    productNameNormalized: {
      type: String,
      required: true,
      unique: true,
      index: true,
      select: false,
    },
    country: {
      type: String,
      required: [true, "Country is required"],
      trim: true,
      minlength: [2, "Country must be at least 2 characters"],
      maxlength: [80, "Country must be at most 80 characters"],
    },
    status: {
      type: String,
      enum: ["Active", "Testing", "Paused"],
      required: [true, "Status is required"],
      default: "Active",
      trim: true,
    },
    sellingPrice: {
      type: Number,
      required: [true, "Selling price is required"],
      min: [0, "Selling price cannot be negative"],
    },
    costPerUnit: {
      type: Number,
      required: [true, "Cost per unit is required"],
      min: [0, "Cost per unit cannot be negative"],
    },
    totalLeads: {
      type: Number,
      default: 0,
      min: [0, "Total leads cannot be negative"],
    },
    totalOrders: {
      type: Number,
      default: 0,
      min: [0, "Total orders cannot be negative"],
    },
    totalDeliveredUnits: {
      type: Number,
      default: 0,
      min: [0, "Total delivered units cannot be negative"],
    },
    totalConfirms: {
      type: Number,
      default: 0,
      min: [0, "Total confirms cannot be negative"],
    },
    totalAdSpend: {
      type: Number,
      default: 0,
      min: [0, "Total ad spend cannot be negative"],
    },
    adSpendTikTok: {
      type: Number,
      default: 0,
      min: [0, "TikTok ad spend cannot be negative"],
    },
    adSpendFacebook: {
      type: Number,
      default: 0,
      min: [0, "Facebook ad spend cannot be negative"],
    },
    adSpendGoogle: {
      type: Number,
      default: 0,
      min: [0, "Google ad spend cannot be negative"],
    },
    totalRemittance: {
      type: Number,
      default: 0,
      min: [0, "Total remittance cannot be negative"],
    },
    initialStock: {
      type: Number,
      required: [true, "Initial stock is required"],
      min: [0, "Initial stock cannot be negative"],
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true, versionKey: false },
    toObject: { virtuals: true, versionKey: false },
  },
);

productSchema.pre("validate", function normalizeProductName() {
  this.productName = String(this.productName || "").trim();
  this.productNameNormalized = this.productName.toLowerCase();

  const adSpendChannelsTotal =
    (Number(this.adSpendTikTok) || 0) +
    (Number(this.adSpendFacebook) || 0) +
    (Number(this.adSpendGoogle) || 0);

  if (adSpendChannelsTotal > 0) {
    this.totalAdSpend = adSpendChannelsTotal;
  }
});

productSchema.index(
  { productNameNormalized: 1 },
  {
    unique: true,
    name: "uniq_product_name_ci",
  },
);

// Note:
// If this project already has Product data, rebuild indexes after removing existing duplicates.
// Example in Mongo shell: db.products.dropIndex("uniq_product_name_ci") (if exists), then restart server.

productSchema.virtual("remainingStock").get(function remainingStockGetter() {
  return this.initialStock - this.totalDeliveredUnits;
});

productSchema.virtual("grossRevenue").get(function grossRevenueGetter() {
  return this.sellingPrice * this.totalDeliveredUnits;
});

productSchema.virtual("cogs").get(function cogsGetter() {
  return this.costPerUnit * this.totalDeliveredUnits;
});

productSchema.virtual("grossProfit").get(function grossProfitGetter() {
  return this.grossRevenue - this.cogs;
});

productSchema.virtual("netProfit").get(function netProfitGetter() {
  return this.grossProfit - this.totalAdSpend;
});

productSchema.virtual("profitPerOrder").get(function profitPerOrderGetter() {
  if (this.totalOrders <= 0) {
    return 0;
  }

  return this.netProfit / this.totalOrders;
});

productSchema
  .virtual("breakEvenCostPerDelivered")
  .get(function breakEvenCostPerDeliveredGetter() {
    return Math.max(this.sellingPrice - this.costPerUnit, 0);
  });

productSchema.virtual("breakEvenAdCost").get(function breakEvenAdCostGetter() {
  return this.breakEvenCostPerDelivered * this.totalDeliveredUnits;
});

productSchema
  .virtual("costPerDelivered")
  .get(function costPerDeliveredGetter() {
    if (this.totalDeliveredUnits <= 0) {
      return 0;
    }

    return this.totalAdSpend / this.totalDeliveredUnits;
  });

productSchema.virtual("profitMargin").get(function profitMarginGetter() {
  if (this.sellingPrice <= 0) {
    return 0;
  }

  return ((this.sellingPrice - this.costPerUnit) / this.sellingPrice) * 100;
});

productSchema.virtual("deliveryRate").get(function deliveryRateGetter() {
  if (this.totalLeads <= 0) {
    return 0;
  }

  return (this.totalDeliveredUnits / this.totalLeads) * 100;
});

const Product = mongoose.model("Product", productSchema);

export default Product;

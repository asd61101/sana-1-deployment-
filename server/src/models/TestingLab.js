import mongoose from "mongoose";

const testingLabSchema = new mongoose.Schema(
  {
    productName: {
      type: String,
      required: [true, "Product name is required"],
      trim: true,
      minlength: [2, "Product name must be at least 2 characters"],
      maxlength: [120, "Product name must be at most 120 characters"],
    },
    country: {
      type: String,
      required: [true, "Country is required"],
      trim: true,
      minlength: [2, "Country must be at least 2 characters"],
      maxlength: [80, "Country must be at most 80 characters"],
    },
    totalAdSpend: {
      type: Number,
      required: [true, "Total ad spend is required"],
      min: [0, "Total ad spend cannot be negative"],
      default: 0,
    },
    totalLeads: {
      type: Number,
      required: [true, "Total leads is required"],
      min: [0, "Total leads cannot be negative"],
      default: 0,
    },
    totalOrders: {
      type: Number,
      required: [true, "Total orders is required"],
      min: [0, "Total orders cannot be negative"],
      default: 0,
    },
    totalDeliveredUnits: {
      type: Number,
      required: [true, "Total delivered units is required"],
      min: [0, "Total delivered units cannot be negative"],
      default: 0,
    },
    initialStock: {
      type: Number,
      required: [true, "Initial stock is required"],
      min: [0, "Initial stock cannot be negative"],
      default: 0,
    },
    status: {
      type: String,
      enum: ["Winner", "Loser", "In Testing"],
      required: [true, "Status is required"],
      default: "In Testing",
    },
    testedAt: {
      type: Date,
      required: [true, "Test date is required"],
      default: Date.now,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true, versionKey: false },
    toObject: { virtuals: true, versionKey: false },
  },
);

testingLabSchema.virtual("remainingStock").get(function remainingStockGetter() {
  return this.initialStock - this.totalDeliveredUnits;
});

testingLabSchema
  .virtual("costPerDelivered")
  .get(function costPerDeliveredGetter() {
    if (this.totalDeliveredUnits <= 0) {
      return 0;
    }

    return this.totalAdSpend / this.totalDeliveredUnits;
  });

testingLabSchema.virtual("costPerLead").get(function costPerLeadGetter() {
  if (this.totalLeads <= 0) {
    return 0;
  }

  return this.totalAdSpend / this.totalLeads;
});

testingLabSchema.virtual("conversionRate").get(function conversionRateGetter() {
  if (this.totalLeads <= 0) {
    return 0;
  }

  return (this.totalOrders / this.totalLeads) * 100;
});

const TestingLab = mongoose.model("TestingLab", testingLabSchema);

export default TestingLab;

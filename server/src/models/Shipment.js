import mongoose from "mongoose";

export const shipmentStatuses = [
  "Ordered",
  "In Production",
  "In Transit",
  "Delivered",
];

export const paymentStatuses = ["Paid", "Pending"];

const shipmentSchema = new mongoose.Schema(
  {
    productName: {
      type: String,
      required: [true, "Product name is required"],
      trim: true,
      minlength: [2, "Product name must be at least 2 characters"],
      maxlength: [120, "Product name must be at most 120 characters"],
    },
    supplier: {
      type: String,
      required: [true, "Supplier name is required"],
      trim: true,
      minlength: [2, "Supplier name must be at least 2 characters"],
      maxlength: [120, "Supplier name must be at most 120 characters"],
    },
    quantity: {
      type: Number,
      required: [true, "Quantity is required"],
      min: [1, "Quantity must be at least 1"],
    },
    countryDestination: {
      type: String,
      required: [true, "Country destination is required"],
      trim: true,
      minlength: [2, "Country destination must be at least 2 characters"],
      maxlength: [80, "Country destination must be at most 80 characters"],
    },
    shipmentStatus: {
      type: String,
      enum: shipmentStatuses,
      required: [true, "Shipment status is required"],
      default: "Ordered",
    },
    trackingNumber: {
      type: String,
      trim: true,
      maxlength: [120, "Tracking number must be at most 120 characters"],
      default: "",
    },
    paymentStatus: {
      type: String,
      enum: paymentStatuses,
      required: [true, "Payment status is required"],
      default: "Pending",
    },
    expectedDeliveryDate: {
      type: Date,
      required: [true, "Expected delivery date is required"],
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [500, "Notes cannot exceed 500 characters"],
      default: "",
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

shipmentSchema.index({ expectedDeliveryDate: -1 });
shipmentSchema.index({ shipmentStatus: 1 });
shipmentSchema.index({ paymentStatus: 1 });
shipmentSchema.index({ productName: 1 });
shipmentSchema.index({ supplier: 1 });

const Shipment = mongoose.model("Shipment", shipmentSchema);

export default Shipment;

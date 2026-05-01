import mongoose from "mongoose";

const partnerPaymentSchema = new mongoose.Schema(
  {
    partnerName: {
      type: String,
      required: [true, "Partner name is required"],
      trim: true,
      minlength: [2, "Partner name must be at least 2 characters"],
      maxlength: [120, "Partner name must be at most 120 characters"],
    },
    amount: {
      type: Number,
      required: [true, "Payment amount is required"],
      min: [0, "Payment amount cannot be negative"],
    },
    reason: {
      type: String,
      required: [true, "Payment reason is required"],
      trim: true,
      maxlength: [500, "Payment reason cannot exceed 500 characters"],
    },
    paymentDate: {
      type: Date,
      required: [true, "Payment date is required"],
      default: Date.now,
    },
    status: {
      type: String,
      enum: ["Paid", "Pending"],
      default: "Pending",
      required: [true, "Payment status is required"],
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

partnerPaymentSchema.index({ paymentDate: -1 });
partnerPaymentSchema.index({ status: 1 });
partnerPaymentSchema.index({ partnerName: 1 });

const PartnerPayment = mongoose.model("PartnerPayment", partnerPaymentSchema);

export default PartnerPayment;

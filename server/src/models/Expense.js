import mongoose from "mongoose";

const expenseCategories = [
  "Accounting",
  "Salaries & Wages",
  "Logistics & Shipping",
  "Marketing Tools",
  "Software & Subscriptions",
  "Office Rent",
  "Utilities",
  "Travel",
  "Miscellaneous",
];

const expenseSchema = new mongoose.Schema(
  {
    date: {
      type: Date,
      required: [true, "Date is required"],
      default: Date.now,
    },
    category: {
      type: String,
      required: [true, "Category is required"],
      enum: expenseCategories,
      trim: true,
    },
    amount: {
      type: Number,
      required: [true, "Amount is required"],
      min: [0, "Amount cannot be negative"],
    },
    sourceType: {
      type: String,
      enum: ["Expense", "Accounting"],
      default: "Expense",
      trim: true,
    },
    accountName: {
      type: String,
      trim: true,
      maxlength: [200, "Account name cannot exceed 200 characters"],
      default: "",
    },
    reference: {
      type: String,
      trim: true,
      maxlength: [200, "Reference cannot exceed 200 characters"],
      default: "",
    },
    debit: {
      type: Number,
      default: 0,
      min: [0, "Debit cannot be negative"],
    },
    credit: {
      type: Number,
      default: 0,
      min: [0, "Credit cannot be negative"],
    },
    netAmount: {
      type: Number,
      default: 0,
    },
    entryType: {
      type: String,
      enum: ["Debit", "Credit", "Amount", "Expense"],
      default: "Expense",
      trim: true,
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

expenseSchema.index({ date: -1 });
expenseSchema.index({ category: 1 });

const Expense = mongoose.model("Expense", expenseSchema);

export { expenseCategories };
export default Expense;

import Joi from "joi";
import mongoose from "mongoose";
import Expense, { expenseCategories } from "../models/Expense.js";

const baseExpenseSchema = Joi.object({
  date: Joi.date(),
  category: Joi.string().valid(...expenseCategories),
  amount: Joi.number().min(0),
  notes: Joi.string().allow("").max(500),
});

const createExpenseSchema = baseExpenseSchema.fork(
  ["date", "category", "amount"],
  (field) => field.required(),
);

const updateExpenseSchema = baseExpenseSchema.min(1);

const ensureDatabaseConnection = (res) => {
  if (mongoose.connection.readyState !== 1) {
    res.status(503).json({
      success: false,
      message: "Database unavailable. Please try again shortly.",
    });
    return false;
  }

  return true;
};

const validateObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

const parseValidationError = (error) =>
  error.details.map((detail) => detail.message).join(", ");

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const parseDate = (value) => {
  if (!value) {
    return null;
  }

  const parsedDate = new Date(value);
  if (Number.isNaN(parsedDate.getTime())) {
    return null;
  }

  return parsedDate;
};

const buildExpenseQuery = (queryParams) => {
  const { category, search, fromDate, toDate } = queryParams;
  const query = {};

  if (expenseCategories.includes(String(category || ""))) {
    query.category = category;
  }

  if (search) {
    const safeSearch = escapeRegex(String(search).trim());
    if (safeSearch) {
      query.notes = { $regex: safeSearch, $options: "i" };
    }
  }

  const from = parseDate(fromDate);
  const to = parseDate(toDate);

  if (from || to) {
    query.date = {};

    if (from) {
      query.date.$gte = from;
    }

    if (to) {
      const inclusiveTo = new Date(to);
      inclusiveTo.setHours(23, 59, 59, 999);
      query.date.$lte = inclusiveTo;
    }
  }

  return query;
};

const handleMongoAndValidationError = (error, res, next) => {
  if (error?.name === "ValidationError") {
    const message = Object.values(error.errors || {})
      .map((item) => item.message)
      .join(", ");

    return res.status(400).json({
      success: false,
      message: message || "Validation failed for expense data",
    });
  }

  return next(error);
};

export const getAllExpenses = async (req, res, next) => {
  try {
    if (!ensureDatabaseConnection(res)) {
      return;
    }

    const query = buildExpenseQuery(req.query);
    const expenses = await Expense.find(query).sort({
      date: -1,
      createdAt: -1,
    });

    return res.status(200).json({
      success: true,
      message: "Expenses fetched successfully",
      data: expenses,
    });
  } catch (error) {
    return next(error);
  }
};

export const createExpense = async (req, res, next) => {
  try {
    if (!ensureDatabaseConnection(res)) {
      return;
    }

    const { error, value } = createExpenseSchema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      return res.status(400).json({
        success: false,
        message: parseValidationError(error),
      });
    }

    const expense = await Expense.create(value);

    return res.status(201).json({
      success: true,
      message: "Expense created successfully",
      data: expense,
    });
  } catch (error) {
    return handleMongoAndValidationError(error, res, next);
  }
};

export const updateExpense = async (req, res, next) => {
  try {
    if (!ensureDatabaseConnection(res)) {
      return;
    }

    const { id } = req.params;

    if (!validateObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid expense ID",
      });
    }

    const { error, value } = updateExpenseSchema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      return res.status(400).json({
        success: false,
        message: parseValidationError(error),
      });
    }

    const expense = await Expense.findByIdAndUpdate(id, value, {
      new: true,
      runValidators: true,
    });

    if (!expense) {
      return res.status(404).json({
        success: false,
        message: "Expense not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Expense updated successfully",
      data: expense,
    });
  } catch (error) {
    return handleMongoAndValidationError(error, res, next);
  }
};

export const deleteExpense = async (req, res, next) => {
  try {
    if (!ensureDatabaseConnection(res)) {
      return;
    }

    const { id } = req.params;

    if (!validateObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid expense ID",
      });
    }

    const expense = await Expense.findByIdAndDelete(id);

    if (!expense) {
      return res.status(404).json({
        success: false,
        message: "Expense not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Expense deleted successfully",
      data: expense,
    });
  } catch (error) {
    return next(error);
  }
};

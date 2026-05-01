import Joi from "joi";
import mongoose from "mongoose";
import TestingLab from "../models/TestingLab.js";

const baseTestingSchema = Joi.object({
  productName: Joi.string().trim().min(2).max(120),
  country: Joi.string().trim().min(2).max(80),
  totalAdSpend: Joi.number().min(0),
  totalLeads: Joi.number().integer().min(0),
  totalOrders: Joi.number().integer().min(0),
  totalDeliveredUnits: Joi.number().integer().min(0),
  initialStock: Joi.number().integer().min(0),
  status: Joi.string().valid("Winner", "Loser", "In Testing"),
  testedAt: Joi.date(),
});

const createTestingSchema = baseTestingSchema.fork(
  [
    "productName",
    "country",
    "totalAdSpend",
    "totalLeads",
    "totalOrders",
    "totalDeliveredUnits",
    "initialStock",
    "status",
    "testedAt",
  ],
  (field) => field.required(),
);

const updateTestingSchema = baseTestingSchema.min(1);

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

const parseValidationError = (error) =>
  error.details.map((detail) => detail.message).join(", ");

const validateObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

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

const buildTestingQuery = (queryParams) => {
  const { status, search, fromDate, toDate } = queryParams;
  const query = {};

  if (["Winner", "Loser", "In Testing"].includes(String(status || ""))) {
    query.status = status;
  }

  if (search) {
    const safeSearch = escapeRegex(String(search).trim());

    if (safeSearch) {
      query.productName = { $regex: safeSearch, $options: "i" };
    }
  }

  const from = parseDate(fromDate);
  const to = parseDate(toDate);

  if (from || to) {
    query.testedAt = {};

    if (from) {
      query.testedAt.$gte = from;
    }

    if (to) {
      const inclusiveTo = new Date(to);
      inclusiveTo.setHours(23, 59, 59, 999);
      query.testedAt.$lte = inclusiveTo;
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
      message: message || "Validation failed for testing lab data",
    });
  }

  return next(error);
};

export const getAllTestingLabRecords = async (req, res, next) => {
  try {
    if (!ensureDatabaseConnection(res)) {
      return;
    }

    const query = buildTestingQuery(req.query);
    const rows = await TestingLab.find(query).sort({
      testedAt: -1,
      createdAt: -1,
    });

    return res.status(200).json({
      success: true,
      message: "Testing lab records fetched successfully",
      data: rows,
    });
  } catch (error) {
    return next(error);
  }
};

export const createTestingLabRecord = async (req, res, next) => {
  try {
    if (!ensureDatabaseConnection(res)) {
      return;
    }

    const { error, value } = createTestingSchema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      return res.status(400).json({
        success: false,
        message: parseValidationError(error),
      });
    }

    const row = await TestingLab.create(value);

    return res.status(201).json({
      success: true,
      message: "Testing lab record created successfully",
      data: row,
    });
  } catch (error) {
    return handleMongoAndValidationError(error, res, next);
  }
};

export const updateTestingLabRecord = async (req, res, next) => {
  try {
    if (!ensureDatabaseConnection(res)) {
      return;
    }

    const { id } = req.params;

    if (!validateObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid testing lab record ID",
      });
    }

    const { error, value } = updateTestingSchema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      return res.status(400).json({
        success: false,
        message: parseValidationError(error),
      });
    }

    const row = await TestingLab.findByIdAndUpdate(id, value, {
      new: true,
      runValidators: true,
    });

    if (!row) {
      return res.status(404).json({
        success: false,
        message: "Testing lab record not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Testing lab record updated successfully",
      data: row,
    });
  } catch (error) {
    return handleMongoAndValidationError(error, res, next);
  }
};

export const deleteTestingLabRecord = async (req, res, next) => {
  try {
    if (!ensureDatabaseConnection(res)) {
      return;
    }

    const { id } = req.params;

    if (!validateObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid testing lab record ID",
      });
    }

    const row = await TestingLab.findByIdAndDelete(id);

    if (!row) {
      return res.status(404).json({
        success: false,
        message: "Testing lab record not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Testing lab record deleted successfully",
      data: row,
    });
  } catch (error) {
    return next(error);
  }
};

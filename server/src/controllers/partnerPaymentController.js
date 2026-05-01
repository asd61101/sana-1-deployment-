import Joi from "joi";
import mongoose from "mongoose";
import PartnerPayment from "../models/PartnerPayment.js";

const basePartnerPaymentSchema = Joi.object({
  partnerName: Joi.string().trim().min(2).max(120),
  amount: Joi.number().min(0),
  reason: Joi.string().trim().max(500),
  paymentDate: Joi.date(),
  status: Joi.string().valid("Paid", "Pending"),
});

const createPartnerPaymentSchema = basePartnerPaymentSchema.fork(
  ["partnerName", "amount", "reason", "paymentDate", "status"],
  (field) => field.required(),
);

const updatePartnerPaymentSchema = basePartnerPaymentSchema.min(1);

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

const buildPartnerPaymentQuery = (queryParams) => {
  const { status, search, fromDate, toDate } = queryParams;
  const query = {};

  if (["Paid", "Pending"].includes(String(status || ""))) {
    query.status = status;
  }

  if (search) {
    const safeSearch = escapeRegex(String(search).trim());
    if (safeSearch) {
      query.partnerName = { $regex: safeSearch, $options: "i" };
    }
  }

  const from = parseDate(fromDate);
  const to = parseDate(toDate);

  if (from || to) {
    query.paymentDate = {};

    if (from) {
      query.paymentDate.$gte = from;
    }

    if (to) {
      const inclusiveTo = new Date(to);
      inclusiveTo.setHours(23, 59, 59, 999);
      query.paymentDate.$lte = inclusiveTo;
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
      message: message || "Validation failed for partner payment data",
    });
  }

  return next(error);
};

export const getAllPartnerPayments = async (req, res, next) => {
  try {
    if (!ensureDatabaseConnection(res)) {
      return;
    }

    const query = buildPartnerPaymentQuery(req.query);
    const partnerPayments = await PartnerPayment.find(query).sort({
      paymentDate: -1,
      createdAt: -1,
    });

    return res.status(200).json({
      success: true,
      message: "Partner payments fetched successfully",
      data: partnerPayments,
    });
  } catch (error) {
    return next(error);
  }
};

export const createPartnerPayment = async (req, res, next) => {
  try {
    if (!ensureDatabaseConnection(res)) {
      return;
    }

    const { error, value } = createPartnerPaymentSchema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      return res.status(400).json({
        success: false,
        message: parseValidationError(error),
      });
    }

    const partnerPayment = await PartnerPayment.create(value);

    return res.status(201).json({
      success: true,
      message: "Partner payment created successfully",
      data: partnerPayment,
    });
  } catch (error) {
    return handleMongoAndValidationError(error, res, next);
  }
};

export const updatePartnerPayment = async (req, res, next) => {
  try {
    if (!ensureDatabaseConnection(res)) {
      return;
    }

    const { id } = req.params;

    if (!validateObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid partner payment ID",
      });
    }

    const { error, value } = updatePartnerPaymentSchema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      return res.status(400).json({
        success: false,
        message: parseValidationError(error),
      });
    }

    const partnerPayment = await PartnerPayment.findByIdAndUpdate(id, value, {
      new: true,
      runValidators: true,
    });

    if (!partnerPayment) {
      return res.status(404).json({
        success: false,
        message: "Partner payment not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Partner payment updated successfully",
      data: partnerPayment,
    });
  } catch (error) {
    return handleMongoAndValidationError(error, res, next);
  }
};

export const deletePartnerPayment = async (req, res, next) => {
  try {
    if (!ensureDatabaseConnection(res)) {
      return;
    }

    const { id } = req.params;

    if (!validateObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid partner payment ID",
      });
    }

    const partnerPayment = await PartnerPayment.findByIdAndDelete(id);

    if (!partnerPayment) {
      return res.status(404).json({
        success: false,
        message: "Partner payment not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Partner payment deleted successfully",
      data: partnerPayment,
    });
  } catch (error) {
    return next(error);
  }
};

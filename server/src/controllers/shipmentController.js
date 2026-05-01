import Joi from "joi";
import mongoose from "mongoose";
import Shipment, {
  paymentStatuses,
  shipmentStatuses,
} from "../models/Shipment.js";

const baseShipmentSchema = Joi.object({
  productName: Joi.string().trim().min(2).max(120),
  supplier: Joi.string().trim().min(2).max(120),
  quantity: Joi.number().integer().min(1),
  countryDestination: Joi.string().trim().min(2).max(80),
  shipmentStatus: Joi.string().valid(...shipmentStatuses),
  trackingNumber: Joi.string().allow("").trim().max(120),
  paymentStatus: Joi.string().valid(...paymentStatuses),
  expectedDeliveryDate: Joi.date(),
  notes: Joi.string().allow("").trim().max(500),
});

const createShipmentSchema = baseShipmentSchema.fork(
  [
    "productName",
    "supplier",
    "quantity",
    "countryDestination",
    "shipmentStatus",
    "paymentStatus",
    "expectedDeliveryDate",
  ],
  (field) => field.required(),
);

const updateShipmentSchema = baseShipmentSchema.min(1);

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

const buildShipmentQuery = (queryParams) => {
  const { shipmentStatus, paymentStatus, search, fromDate, toDate } =
    queryParams;
  const query = {};

  if (shipmentStatuses.includes(String(shipmentStatus || ""))) {
    query.shipmentStatus = shipmentStatus;
  }

  if (paymentStatuses.includes(String(paymentStatus || ""))) {
    query.paymentStatus = paymentStatus;
  }

  if (search) {
    const safeSearch = escapeRegex(String(search).trim());

    if (safeSearch) {
      query.$or = [
        { productName: { $regex: safeSearch, $options: "i" } },
        { supplier: { $regex: safeSearch, $options: "i" } },
      ];
    }
  }

  const from = parseDate(fromDate);
  const to = parseDate(toDate);

  if (from || to) {
    query.expectedDeliveryDate = {};

    if (from) {
      query.expectedDeliveryDate.$gte = from;
    }

    if (to) {
      const inclusiveTo = new Date(to);
      inclusiveTo.setHours(23, 59, 59, 999);
      query.expectedDeliveryDate.$lte = inclusiveTo;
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
      message: message || "Validation failed for shipment data",
    });
  }

  return next(error);
};

export const getAllShipments = async (req, res, next) => {
  try {
    if (!ensureDatabaseConnection(res)) {
      return;
    }

    const query = buildShipmentQuery(req.query);
    const shipments = await Shipment.find(query).sort({
      expectedDeliveryDate: 1,
      createdAt: -1,
    });

    return res.status(200).json({
      success: true,
      message: "Shipments fetched successfully",
      data: shipments,
    });
  } catch (error) {
    return next(error);
  }
};

export const createShipment = async (req, res, next) => {
  try {
    if (!ensureDatabaseConnection(res)) {
      return;
    }

    const { error, value } = createShipmentSchema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      return res.status(400).json({
        success: false,
        message: parseValidationError(error),
      });
    }

    const shipment = await Shipment.create(value);

    return res.status(201).json({
      success: true,
      message: "Shipment created successfully",
      data: shipment,
    });
  } catch (error) {
    return handleMongoAndValidationError(error, res, next);
  }
};

export const updateShipment = async (req, res, next) => {
  try {
    if (!ensureDatabaseConnection(res)) {
      return;
    }

    const { id } = req.params;

    if (!validateObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid shipment ID",
      });
    }

    const { error, value } = updateShipmentSchema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      return res.status(400).json({
        success: false,
        message: parseValidationError(error),
      });
    }

    const shipment = await Shipment.findByIdAndUpdate(id, value, {
      new: true,
      runValidators: true,
    });

    if (!shipment) {
      return res.status(404).json({
        success: false,
        message: "Shipment not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Shipment updated successfully",
      data: shipment,
    });
  } catch (error) {
    return handleMongoAndValidationError(error, res, next);
  }
};

export const deleteShipment = async (req, res, next) => {
  try {
    if (!ensureDatabaseConnection(res)) {
      return;
    }

    const { id } = req.params;

    if (!validateObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid shipment ID",
      });
    }

    const shipment = await Shipment.findByIdAndDelete(id);

    if (!shipment) {
      return res.status(404).json({
        success: false,
        message: "Shipment not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Shipment deleted successfully",
      data: shipment,
    });
  } catch (error) {
    return next(error);
  }
};

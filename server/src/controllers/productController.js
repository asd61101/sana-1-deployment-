import Joi from "joi";
import mongoose from "mongoose";
import Product from "../models/Product.js";

const baseProductSchema = Joi.object({
  productName: Joi.string().trim().min(2).max(120),
  country: Joi.string().trim().min(2).max(80),
  status: Joi.string().valid("Active", "Testing", "Paused"),
  sellingPrice: Joi.number().min(0),
  costPerUnit: Joi.number().min(0),
  totalLeads: Joi.number().integer().min(0),
  totalOrders: Joi.number().integer().min(0),
  totalDeliveredUnits: Joi.number().integer().min(0),
  totalConfirms: Joi.number().integer().min(0),
  totalAdSpend: Joi.number().min(0),
  adSpendTikTok: Joi.number().min(0),
  adSpendFacebook: Joi.number().min(0),
  adSpendGoogle: Joi.number().min(0),
  totalRemittance: Joi.number().min(0),
  initialStock: Joi.number().integer().min(0),
});

const createProductSchema = baseProductSchema.fork(
  ["productName", "country", "sellingPrice", "costPerUnit", "initialStock"],
  (field) => field.required(),
);

const updateProductSchema = baseProductSchema.min(1);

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

const validateObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const checkDuplicateName = async (productName, excludeId) => {
  if (!productName) {
    return null;
  }

  const normalizedName = escapeRegex(String(productName).trim());

  const query = {
    productName: { $regex: `^${normalizedName}$`, $options: "i" },
  };

  if (excludeId) {
    query._id = { $ne: excludeId };
  }

  return Product.findOne(query);
};

const DUPLICATE_PRODUCT_NAME_MESSAGE =
  "A product with this name already exists. Please use a different name.";

const handleMongoAndValidationError = (error, res, next) => {
  if (error?.code === 11000) {
    return res.status(409).json({
      success: false,
      message: DUPLICATE_PRODUCT_NAME_MESSAGE,
    });
  }

  if (error?.name === "ValidationError") {
    const message = Object.values(error.errors || {})
      .map((item) => item.message)
      .join(", ");

    return res.status(400).json({
      success: false,
      message: message || "Validation failed for product data",
    });
  }

  return next(error);
};

const buildProductQuery = (queryParams) => {
  const { status, search, fromDate, toDate } = queryParams;
  const query = {};

  if (["Active", "Testing", "Paused"].includes(String(status || ""))) {
    query.status = status;
  }

  if (search) {
    const safeSearch = escapeRegex(String(search).trim());
    if (safeSearch) {
      query.$or = [
        { productName: { $regex: safeSearch, $options: "i" } },
        { country: { $regex: safeSearch, $options: "i" } },
      ];
    }
  }

  const from = parseDate(fromDate);
  const to = parseDate(toDate);

  if (from || to) {
    query.createdAt = {};

    if (from) {
      query.createdAt.$gte = from;
    }

    if (to) {
      const inclusiveTo = new Date(to);
      inclusiveTo.setHours(23, 59, 59, 999);
      query.createdAt.$lte = inclusiveTo;
    }
  }

  return query;
};

export const getAllProducts = async (req, res, next) => {
  try {
    if (!ensureDatabaseConnection(res)) {
      return;
    }

    const query = buildProductQuery(req.query);

    const products = await Product.find(query).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      data: products,
      message: "Products fetched successfully",
    });
  } catch (error) {
    return next(error);
  }
};

export const getProductById = async (req, res, next) => {
  try {
    if (!ensureDatabaseConnection(res)) {
      return;
    }

    const { id } = req.params;

    if (!validateObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID",
      });
    }

    const product = await Product.findById(id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: product,
      message: "Product fetched successfully",
    });
  } catch (error) {
    return next(error);
  }
};

export const createProduct = async (req, res, next) => {
  try {
    if (!ensureDatabaseConnection(res)) {
      return;
    }

    const { error, value } = createProductSchema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      return res.status(400).json({
        success: false,
        message: parseValidationError(error),
      });
    }

    const duplicate = await checkDuplicateName(value.productName);

    if (duplicate) {
      return res.status(409).json({
        success: false,
        message: DUPLICATE_PRODUCT_NAME_MESSAGE,
      });
    }

    const product = await Product.create(value);

    return res.status(201).json({
      success: true,
      data: product,
      message: "Product created successfully",
    });
  } catch (error) {
    return handleMongoAndValidationError(error, res, next);
  }
};

export const updateProduct = async (req, res, next) => {
  try {
    if (!ensureDatabaseConnection(res)) {
      return;
    }

    const { id } = req.params;

    if (!validateObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID",
      });
    }

    const { error, value } = updateProductSchema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      return res.status(400).json({
        success: false,
        message: parseValidationError(error),
      });
    }

    const duplicate = await checkDuplicateName(value.productName, id);

    if (duplicate) {
      return res.status(409).json({
        success: false,
        message: DUPLICATE_PRODUCT_NAME_MESSAGE,
      });
    }

    const product = await Product.findByIdAndUpdate(id, value, {
      new: true,
      runValidators: true,
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: product,
      message: "Product updated successfully",
    });
  } catch (error) {
    return handleMongoAndValidationError(error, res, next);
  }
};

export const deleteProduct = async (req, res, next) => {
  try {
    if (!ensureDatabaseConnection(res)) {
      return;
    }

    const { id } = req.params;

    if (!validateObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID",
      });
    }

    const product = await Product.findByIdAndDelete(id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: product,
      message: "Product deleted successfully",
    });
  } catch (error) {
    return next(error);
  }
};

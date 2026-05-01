import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import connectDB from "./config/db.js";
import authRoutes from "./routes/auth.js";
import appConfigRoutes from "./routes/appConfigRoutes.js";
import dashboardRoutes from "./routes/dashboardRoutes.js";
import expenseRoutes from "./routes/expenseRoutes.js";
import partnerPaymentRoutes from "./routes/partnerPaymentRoutes.js";
import productRoutes from "./routes/productRoutes.js";
import shipmentRoutes from "./routes/shipmentRoutes.js";
import testingLabRoutes from "./routes/testingLabRoutes.js";
import migrationRoutes from "./routes/migrationRoutes.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:5173";

connectDB();

app.use(
  cors({
    origin: CLIENT_URL,
    credentials: true,
  }),
);
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/app-config", appConfigRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/products", productRoutes);
app.use("/api/testing-lab", testingLabRoutes);
app.use("/api/expenses", expenseRoutes);
app.use("/api/partner-payments", partnerPaymentRoutes);
app.use("/api/shipments", shipmentRoutes);
app.use("/api/migrate", migrationRoutes);

app.get("/api/health", (req, res) => {
  res.status(200).json({ success: true, message: "Backend is running" });
});

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
  });
});

app.use((error, req, res, next) => {
  console.error("[Server Error]", error);

  if (res.headersSent) {
    return next(error);
  }

  return res.status(500).json({
    success: false,
    message: "Internal server error",
  });
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});

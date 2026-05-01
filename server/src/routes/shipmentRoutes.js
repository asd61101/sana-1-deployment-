import express from "express";
import {
  createShipment,
  deleteShipment,
  getAllShipments,
  updateShipment,
} from "../controllers/shipmentController.js";

const router = express.Router();

router.get("/", getAllShipments);
router.post("/", createShipment);
router.put("/:id", updateShipment);
router.delete("/:id", deleteShipment);

export default router;

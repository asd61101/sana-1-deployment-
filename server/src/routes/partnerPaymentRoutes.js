import express from "express";
import {
  createPartnerPayment,
  deletePartnerPayment,
  getAllPartnerPayments,
  updatePartnerPayment,
} from "../controllers/partnerPaymentController.js";

const router = express.Router();

router.get("/", getAllPartnerPayments);
router.post("/", createPartnerPayment);
router.put("/:id", updatePartnerPayment);
router.delete("/:id", deletePartnerPayment);

export default router;

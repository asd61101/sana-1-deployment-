import express from "express";
import {
  createTestingLabRecord,
  deleteTestingLabRecord,
  getAllTestingLabRecords,
  updateTestingLabRecord,
} from "../controllers/testingLabController.js";

const router = express.Router();

router.get("/", getAllTestingLabRecords);
router.post("/", createTestingLabRecord);
router.put("/:id", updateTestingLabRecord);
router.delete("/:id", deleteTestingLabRecord);

export default router;

import express from "express";
import {
  createRegistration,
  getRegistrations,
  getRegistrationById,
  getRegistrationByRegisterNo,
  updateRegistration,
  deleteRegistration,
  getRegistrationStats,
} from "../controllers/registrationController.js";

import { protect } from "../middleware/auth.js";

const router = express.Router();

/* ================= PUBLIC ROUTES (No Auth Required) ================= */
// USED BY REGISTRATION FORM - Submit new registration
router.post("/register", createRegistration);

// Public health check
router.get("/health", (req, res) => {
  res.json({ status: "OK", message: "API is running" });
});

/* ================= PROTECTED ADMIN ROUTES (Auth Required) ================= */

// DASHBOARD & LISTINGS
// Get all registrations with pagination & search
// Usage: GET /api/registrations?page=1&limit=10&search=John
router.get("/registrations", protect, getRegistrations);

// STATISTICS
// Get registration statistics (total, today, active)
// Usage: GET /api/registrations/stats
router.get("/registrations/stats", protect, getRegistrationStats);

// GET BY REGISTER NUMBER
// Find registration by custom register number (JOYS001, JOYS002, etc.)
// Usage: GET /api/registrations/register/JOYS001
router.get("/registrations/register/:registerNo", protect, getRegistrationByRegisterNo);

// GET BY ID
// Find single registration by MongoDB ID
// Usage: GET /api/registrations/60f7a1b2c3d4e5f6a7b8c9d0
router.get("/registrations/:id", protect, getRegistrationById);

// UPDATE REGISTRATION
// Update registration by ID (only allowed fields)
// Usage: PUT /api/registrations/60f7a1b2c3d4e5f6a7b8c9d0
router.put("/registrations/:id", protect, updateRegistration);

// DELETE REGISTRATION
// Delete registration by ID
// Usage: DELETE /api/registrations/60f7a1b2c3d4e5f6a7b8c9d0
router.delete("/registrations/:id", protect, deleteRegistration);

export default router;
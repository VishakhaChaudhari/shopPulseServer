import express from "express";
import { adminOnly, isAuthenticated } from "../middlewares/auth.js";
import { getDashboardStats } from "../controllers/stats.js";

const app = express.Router();

app.get("/stats", isAuthenticated, adminOnly, getDashboardStats);

export default app;

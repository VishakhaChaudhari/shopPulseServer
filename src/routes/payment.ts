import express from "express";
import { adminOnly, isAuthenticated } from "../middlewares/auth.js";
import {
  allCoupons,
  applyDiscount,
  createPaymentIntent,
  deleteCoupon,
  getCoupon,
  newCoupon,
  updateCoupon,
} from "../controllers/payment.js";

const app = express.Router();

app.post("/create", isAuthenticated, createPaymentIntent);
app.get("/discount", isAuthenticated, applyDiscount);
app.post("/coupon/new", isAuthenticated, adminOnly, newCoupon);
app.get("/coupon/all", isAuthenticated, adminOnly, allCoupons);

app
  .route("/coupon/:id")
  .get(isAuthenticated, adminOnly, getCoupon)
  .put(isAuthenticated, adminOnly, updateCoupon)
  .delete(isAuthenticated, adminOnly, deleteCoupon);

export default app;

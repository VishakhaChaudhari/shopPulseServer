import express from "express";
import { adminOnly, isAuthenticated } from "../middlewares/auth.js";
import {
  allOrders,
  deleteOrder,
  getSingleOrder,
  myOrders,
  newOrder,
  processOrder,
} from "../controllers/order.js";

const app = express.Router();

app.post("/new", isAuthenticated, newOrder);
app.get("/my", isAuthenticated, myOrders);
app.get("/all", isAuthenticated, adminOnly, allOrders);

app
  .route("/:id")
  .get(isAuthenticated, getSingleOrder)
  .put(isAuthenticated, adminOnly, processOrder)
  .delete(isAuthenticated, adminOnly, deleteOrder);

export default app;

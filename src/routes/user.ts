import express from "express";
import {
  deleteUser,
  forgotPassword,
  getAllUsers,
  getUser,
  login,
  resetPassword,
  signup,
} from "../controllers/user.js";
import { adminOnly, isAuthenticated } from "../middlewares/auth.js";

const app = express.Router();

app.post("/signup", signup);
app.post("/login", login);
app.post("/forgot-password", forgotPassword);
app.put("/reset-password/:token", resetPassword);
app.get("/all", isAuthenticated, adminOnly, getAllUsers);
app.route("/:id").get(isAuthenticated, getUser).delete(isAuthenticated, adminOnly, deleteUser);

export default app;

import express from "express";
import {
  generateDescription,
  generateImage,
} from "../controllers/product-ai.js";
import {
  allReviewsOfProduct,
  deleteProduct,
  deleteReview,
  getAdminProducts,
  getAllCategories,
  getAllProducts,
  getSingleProduct,
  getlatestProducts,
  newProduct,
  newReview,
  updateProduct,
  getNewArrivals,
  getTrendingProducts,
  newCategory,
} from "../controllers/product.js";
import { adminOnly, isAuthenticated } from "../middlewares/auth.js";
import { mutliUpload, singleImgUpload } from "../middlewares/multer.js";

const app = express.Router();

app.post("/new", isAuthenticated, adminOnly, mutliUpload, newProduct);
app.post("/category/new", isAuthenticated, adminOnly, singleImgUpload, newCategory);
app.get("/all", isAuthenticated, getAllProducts);
app.get("/latest", isAuthenticated, getlatestProducts);
app.get("/categories", isAuthenticated, getAllCategories);
app.get("/admin-products", isAuthenticated, adminOnly, getAdminProducts);
app.get("/new-arrivals", isAuthenticated, getNewArrivals);
app.get("/trending", isAuthenticated, getTrendingProducts);
app.post(
  "/generate-description",
  isAuthenticated,
  adminOnly,
  generateDescription
);
app.post("/generate-image", isAuthenticated, adminOnly, generateImage);
app.get("/reviews/:id", isAuthenticated, allReviewsOfProduct);

app
  .route("/:id")
  .get(isAuthenticated, getSingleProduct)
  .put(isAuthenticated, adminOnly, mutliUpload, updateProduct)
  .delete(isAuthenticated, adminOnly, deleteProduct);

app.post("/review/new/:id", isAuthenticated, newReview);
app.delete("/review/:id", isAuthenticated, deleteReview);

export default app;

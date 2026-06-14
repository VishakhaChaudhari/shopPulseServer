import { v2 as cloudinary } from "cloudinary";
import { config } from "dotenv";
import express from "express";
import Stripe from "stripe";
import cors from "cors";
import morgan from "morgan";
import { connectDB, connectRedis } from "./utils/features.js";
import { errorMiddleware } from "./middlewares/error.js";
import userRoute from "./routes/user.js";
import productRoute from "./routes/products.js";
import orderRoute from "./routes/order.js";
import paymentRoute from "./routes/payment.js";
import dashboardRoute from "./routes/stats.js";

config({
  path: "./.env",
});

const port = Number(process.env.PORT) || 4000;
const mongoURI = process.env.MONGO_URI || "";
const stripeKey = process.env.STRIPE_KEY || "";
const redisURI = process.env.REDIS_URI || "";
const clientURL = process.env.CLIENT_URL || "";

export const redisTTL = 60 * 60 * 4;

void connectDB(mongoURI);
export const redis = connectRedis(redisURI);

const cloudinaryConfig: {
  cloud_name?: string;
  api_key?: string;
  api_secret?: string;
} = {};

if (process.env.CLOUD_NAME) {
  cloudinaryConfig.cloud_name = process.env.CLOUD_NAME;
}

if (process.env.CLOUD_API_KEY) {
  cloudinaryConfig.api_key = process.env.CLOUD_API_KEY;
}

if (process.env.CLOUD_API_SECRET) {
  cloudinaryConfig.api_secret = process.env.CLOUD_API_SECRET;
}

cloudinary.config(cloudinaryConfig);

export const stripe = new Stripe(stripeKey);

const app = express();

app.use(express.json());
app.use(morgan("dev"));
app.use(
  cors({
    origin: [clientURL],
    methods: ["GET", "POST", "PUT", "DELETE"],
    credentials: true,
  })
);

app.get("/", (req, res) => {
  void req;

  res.send("API Working with /api/v1");
});

app.use("/api/v1/user", userRoute);
app.use("/api/v1/product", productRoute);
app.use("/api/v1/order", orderRoute);
app.use("/api/v1/payment", paymentRoute);
app.use("/api/v1/dashboard", dashboardRoute);

app.use("/uploads", express.static("uploads"));
app.use(errorMiddleware);

app.listen(port, () => {
  console.log(`Express is working on http://localhost:${port}`);
});

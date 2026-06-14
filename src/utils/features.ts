import { v2 as cloudinary, type UploadApiResponse } from "cloudinary";
import { Redis } from "ioredis";
import mongoose, { type Types } from "mongoose";
import { redis } from "../app.js";
import { Product } from "../models/product.js";
import { Review } from "../models/review.js";
import type { InvalidateCacheProps, OrderItemType } from "../types/types.js";

export const findAverageRatings = async (productId: Types.ObjectId) => {
  let totalRating = 0;

  const reviews = await Review.find({ product: productId });
  reviews.forEach((review) => {
    totalRating += review.rating;
  });

  const averageRating = Math.floor(totalRating / reviews.length) || 0;

  return {
    numOfReviews: reviews.length,
    ratings: averageRating,
  };
};

const getBase64 = (file: Express.Multer.File) =>
  `data:${file.mimetype};base64,${file.buffer.toString("base64")}`;

export const uploadToCloudinary = async (files: Express.Multer.File[]) => {
  const uploads = files.map((file) =>
    cloudinary.uploader.upload(getBase64(file))
  );

  const result = await Promise.all(uploads);

  return result.map((item: UploadApiResponse) => ({
    public_id: item.public_id,
    url: item.secure_url,
  }));
};

export const deleteFromCloudinary = async (publicIds: string[]) => {
  await Promise.all(publicIds.map((id) => cloudinary.uploader.destroy(id)));
};

export const connectRedis = (redisURI: string) => {
  const client = new Redis(redisURI);

  client.on("connect", () => console.log("Redis Connected"));
  client.on("error", (error: unknown) => console.log(error));

  return client;
};

export const connectDB = async (uri: string) => {
  try {
    const connection = await mongoose.connect(uri, {
      dbName: "Ecommerce_24",
    });

    console.log(`DB Connected to ${connection.connection.host}`);
  } catch (error) {
    console.log(error);
  }
};

const deleteKeys = async (keys: string[]) => {
  if (keys.length === 0) {
    return;
  }

  await redis.del(...keys);
};

export const invalidateCache = async ({
  product,
  order,
  admin,
  review,
  userId,
  orderId,
  productId,
}: InvalidateCacheProps) => {
  if (review) {
    await deleteKeys([`reviews-${productId}`]);
  }

  if (product) {
    const productKeys: string[] = [
      "latest-products",
      "categories",
      "all-products",
      "new-arrivals",
      "trending-products",
    ];

    if (typeof productId === "string") {
      productKeys.push(`product-${productId}`);
    }

    if (Array.isArray(productId)) {
      productId.forEach((id) => productKeys.push(`product-${id}`));
    }

    await deleteKeys(productKeys);
  }

  if (order) {
    const orderKeys: string[] = ["all-orders"];

    if (userId) {
      orderKeys.push(`my-orders-${userId}`);
    }

    if (orderId) {
      orderKeys.push(`order-${orderId}`);
    }

    await deleteKeys(orderKeys);
  }

  if (admin) {
    await deleteKeys(["admin-stats"]);
  }
};

export const reduceStock = async (orderItems: OrderItemType[]) => {
  for (const item of orderItems) {
    const product = await Product.findById(item.productId);

    if (!product) {
      throw new Error("Product Not Found");
    }

    product.stock -= item.quantity;
    await product.save();
  }
};

export const calculatePercentage = (thisMonth: number, lastMonth: number) => {
  if (lastMonth === 0) {
    return thisMonth * 100;
  }

  const percent = (thisMonth / lastMonth) * 100;
  return Number(percent.toFixed(0));
};

export const getInventories = async ({
  categories,
  productsCount,
}: {
  categories: any[];
  productsCount: number;
}) => {
  const categoriesCount = await Promise.all(
    categories.map((category) => Product.countDocuments({ category: category._id }))
  );

  const categoryCount: Record<string, number>[] = [];

  categories.forEach((category, index) => {
    categoryCount.push({
      [category.name]:
        productsCount === 0
          ? 0
          : Math.round(((categoriesCount[index] ?? 0) / productsCount) * 100),
    });
  });

  return categoryCount;
};

interface ChartDocument {
  createdAt: Date;
  discount?: number;
  total?: number;
}

interface ChartDataProps {
  length: number;
  docArr: ChartDocument[];
  today: Date;
  property?: "discount" | "total";
}

export const getChartData = ({
  length,
  docArr,
  today,
  property,
}: ChartDataProps) => {
  const data: number[] = new Array(length).fill(0);

  docArr.forEach((item) => {
    const creationDate = item.createdAt;
    const monthDiff = (today.getMonth() - creationDate.getMonth() + 12) % 12;

    if (monthDiff < length) {
      if (property) {
        const currentIndex = length - monthDiff - 1;
        data[currentIndex] = (data[currentIndex] ?? 0) + (item[property] ?? 0);
      } else {
        const currentIndex = length - monthDiff - 1;
        data[currentIndex] = (data[currentIndex] ?? 0) + 1;
      }
    }
  });

  return data;
};

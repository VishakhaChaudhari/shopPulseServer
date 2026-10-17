import type { Request } from "express";
import { Types } from "mongoose";
import { redis, redisTTL } from "../app.js";
import { TryCatch } from "../middlewares/error.js";
import { Product } from "../models/product.js";
import { Review } from "../models/review.js";
import { User } from "../models/user.js";
import { Category } from "../models/category.js";
import type {
  BaseQuery,
  NewProductRequestBody,
  SearchRequestQuery,
} from "../types/types.js";
import {
  deleteFromCloudinary,
  findAverageRatings,
  invalidateCache,
  uploadToCloudinary,
} from "../utils/features.js";
import ErrorHandler from "../utils/utility-class.js";

interface UserQuery {
  id?: string;
}

interface ReviewRequestBody {
  comment: string | undefined;
  rating: number;
}

export const getlatestProducts = TryCatch(async (req, res, next) => {
  void req;
  void next;

  const products = await redis.get("latest-products");

  if (products) {
    return res.status(200).json({
      success: true,
      products: JSON.parse(products),
    });
  }

  const fetchedProducts = await Product.find({}).sort({ createdAt: -1 }).limit(5);
  await redis.set("latest-products", JSON.stringify(fetchedProducts), "EX", redisTTL);

  return res.status(200).json({
    success: true,
    products: fetchedProducts,
  });
});

export const getAllCategories = TryCatch(async (req, res, next) => {
  void req;
  void next;

  const categories = await redis.get("categories");

  if (categories) {
    return res.status(200).json({
      success: true,
      categories: JSON.parse(categories),
    });
  }

  const fetchedCategories = await Category.find({});
  await redis.set("categories", JSON.stringify(fetchedCategories), "EX", redisTTL);

  return res.status(200).json({
    success: true,
    categories: fetchedCategories,
  });
});

export const getAdminProducts = TryCatch(async (req, res, next) => {
  void req;
  void next;

  const products = await redis.get("all-products");

  if (products) {
    return res.status(200).json({
      success: true,
      products: JSON.parse(products),
    });
  }

  const fetchedProducts = await Product.find({});
  await redis.set("all-products", JSON.stringify(fetchedProducts), "EX", redisTTL);

  return res.status(200).json({
    success: true,
    products: fetchedProducts,
  });
});

export const getSingleProduct = TryCatch(async (req, res, next) => {
  const id = req.params.id;
  const key = `product-${id}`;

  const product = await redis.get(key);

  if (product) {
    return res.status(200).json({
      success: true,
      product: JSON.parse(product),
    });
  }

  const fetchedProduct = await Product.findById(id);

  if (!fetchedProduct) {
    return next(new ErrorHandler("Product Not Found", 404));
  }

  await redis.set(key, JSON.stringify(fetchedProduct), "EX", redisTTL);

  return res.status(200).json({
    success: true,
    product: fetchedProduct,
  });
});

export const newProduct = TryCatch(
  async (req: Request<{}, {}, NewProductRequestBody>, res, next) => {
    const { name, price, stock, category, description } = req.body;
    const photos = req.files as Express.Multer.File[] | undefined;

    if (!photos) {
      return next(new ErrorHandler("Please add Photo", 400));
    }

    if (photos.length < 1) {
      return next(new ErrorHandler("Please add atleast one Photo", 400));
    }

    if (photos.length > 5) {
      return next(new ErrorHandler("You can only upload 5 Photos", 400));
    }

    if (!name || !price || !stock || !category || !description) {
      return next(new ErrorHandler("Please enter All Fields", 400));
    }

    const photosURL = await uploadToCloudinary(photos);

    await Product.create({
      name,
      price,
      description,
      stock,
      category: new Types.ObjectId(category),
      photos: photosURL,
    });

    await invalidateCache({ product: true, admin: true });

    return res.status(201).json({
      success: true,
      message: "Product Created Successfully",
    });
  }
);

export const updateProduct = TryCatch(
  async (req: Request<{ id: string }, {}, NewProductRequestBody>, res, next) => {
    const { id } = req.params;
    const { name, price, stock, category, description } = req.body;
    const photos = req.files as Express.Multer.File[] | undefined;

    const product = await Product.findById(id);

    if (!product) {
      return next(new ErrorHandler("Product Not Found", 404));
    }

    if (photos && photos.length > 0) {
      const photosURL = await uploadToCloudinary(photos);
      const ids = product.photos.map((photo) => photo.public_id);

      await deleteFromCloudinary(ids);
      product.photos = photosURL;
    }

    if (name) {
      product.name = name;
    }

    if (price) {
      product.price = price;
    }

    if (stock) {
      product.stock = stock;
    }

    if (category) {
      product.category = new Types.ObjectId(category);
    }

    if (description) {
      product.description = description;
    }

    await product.save();

    await invalidateCache({
      product: true,
      productId: String(product._id),
      admin: true,
    });

    return res.status(200).json({
      success: true,
      message: "Product Updated Successfully",
    });
  }
);

export const deleteProduct = TryCatch(async (req, res, next) => {
  const product = await Product.findById(req.params.id);

  if (!product) {
    return next(new ErrorHandler("Product Not Found", 404));
  }

  const ids = product.photos.map((photo) => photo.public_id);

  await deleteFromCloudinary(ids);
  await product.deleteOne();

  await invalidateCache({
    product: true,
    productId: String(product._id),
    admin: true,
  });

  return res.status(200).json({
    success: true,
    message: "Product Deleted Successfully",
  });
});

export const getAllProducts = TryCatch(
  async (req: Request<{}, {}, {}, SearchRequestQuery>, res, next) => {
    void next;

    const { search, sort, category, price } = req.query;
    const page = Number(req.query.page) || 1;
    const key = `products-${search}-${sort}-${category}-${price}-${page}`;

    const cachedData = await redis.get(key);

    if (cachedData) {
      const data = JSON.parse(cachedData) as {
        totalPage: number;
        products: unknown[];
      };

      return res.status(200).json({
        success: true,
        products: data.products,
        totalPage: data.totalPage,
      });
    }

    const limit = 10;
    const skip = (page - 1) * limit;
    const baseQuery: BaseQuery = {};

    if (search) {
      baseQuery.name = {
        $regex: search,
        $options: "i",
      };
    }

    if (price) {
      baseQuery.price = {
        $lte: Number(price),
      };
    }

    if (category) {
      const categoryValue = String(category);

      if (Types.ObjectId.isValid(categoryValue)) {
        baseQuery.category = categoryValue;
      } else {
        const matchedCategory = await Category.findOne({
          name: {
            $regex: categoryValue.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
            $options: "i",
          },
        });

        if (!matchedCategory) {
          return res.status(200).json({
            success: true,
            products: [],
            totalPage: 0,
          });
        }

        baseQuery.category = String(matchedCategory._id);
      }
    }

    const sortOption: Record<string, 1 | -1> | undefined = sort
      ? { price: sort === "asc" ? 1 : -1 }
      : undefined;

    const productsPromise = Product.find(baseQuery)
      .sort(sortOption)
      .limit(limit)
      .skip(skip);

    const [products, filteredOnlyProduct] = await Promise.all([
      productsPromise,
      Product.find(baseQuery),
    ]);

    const totalPage = Math.ceil(filteredOnlyProduct.length / limit);

    await redis.set(
      key,
      JSON.stringify({ products, totalPage }),
      "EX",
      30
    );

    return res.status(200).json({
      success: true,
      products,
      totalPage,
    });
  }
);

export const allReviewsOfProduct = TryCatch(async (req, res, next) => {
  void next;

  const key = `reviews-${req.params.id}`;
  const reviews = await redis.get(key);

  if (reviews) {
    return res.status(200).json({
      success: true,
      reviews: JSON.parse(reviews),
    });
  }

  const fetchedReviews = await Review.find({
    product: req.params.id as string,
  })
    .populate({ path: "user", select: "name photo" })
    .sort({ updatedAt: -1 })
    .lean();

  await redis.set(key, JSON.stringify(fetchedReviews), "EX", redisTTL);

  return res.status(200).json({
    success: true,
    reviews: fetchedReviews,
  });
});

export const newReview = TryCatch(
  async (
    req: Request<{ id: string }, {}, ReviewRequestBody>,
    res,
    next
  ) => {
    const userId = req.user?._id;

    if (!userId) {
      return next(new ErrorHandler("Not Logged In", 404));
    }

    const product = await Product.findById(req.params.id);

    if (!product) {
      return next(new ErrorHandler("Product Not Found", 404));
    }

    const { comment, rating } = req.body;

    const alreadyReviewed = await Review.findOne({
      user: userId,
      product: product._id,
    });

    if (alreadyReviewed) {
      alreadyReviewed.comment = comment;
      alreadyReviewed.rating = rating;

      await alreadyReviewed.save();
    } else {
      await Review.create({
        comment,
        rating,
        user: userId,
        product: product._id,
      });
    }

    const { ratings, numOfReviews } = await findAverageRatings(product._id);

    product.ratings = ratings;
    product.numOfReviews = numOfReviews;

    await product.save();

    await invalidateCache({
      product: true,
      productId: String(product._id),
      admin: true,
      review: true,
    });

    return res.status(alreadyReviewed ? 200 : 201).json({
      success: true,
      message: alreadyReviewed ? "Review Update" : "Review Added",
    });
  }
);

export const deleteReview = TryCatch(
  async (req: Request<{ id: string }>, res, next) => {
    const userId = req.user?._id;

    if (!userId) {
      return next(new ErrorHandler("Not Logged In", 404));
    }

    const review = await Review.findById(req.params.id);

    if (!review) {
      return next(new ErrorHandler("Review Not Found", 404));
    }

    const isAuthenticUser = review.user.toString() === userId.toString();

    if (!isAuthenticUser) {
      return next(new ErrorHandler("Not Authorized", 401));
    }

    await review.deleteOne();

    const product = await Product.findById(review.product);

    if (!product) {
      return next(new ErrorHandler("Product Not Found", 404));
    }

    const { ratings, numOfReviews } = await findAverageRatings(product._id);

    product.ratings = ratings;
    product.numOfReviews = numOfReviews;

    await product.save();

    await invalidateCache({
      product: true,
      productId: String(product._id),
      admin: true,
      review: true,
    });

    return res.status(200).json({
      success: true,
      message: "Review Deleted",
    });
  }
);

export const getNewArrivals = TryCatch(async (req, res, next) => {
  void req;
  void next;

  const products = await redis.get("new-arrivals");

  if (products) {
    return res.status(200).json({
      success: true,
      products: JSON.parse(products),
    });
  }

  const oneMonthAgo = new Date();
  oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);

  const fetchedProducts = await Product.find({
    createdAt: { $gte: oneMonthAgo },
  }).sort({ createdAt: -1 });

  await redis.set("new-arrivals", JSON.stringify(fetchedProducts), "EX", redisTTL);

  return res.status(200).json({
    success: true,
    products: fetchedProducts,
  });
});

export const getTrendingProducts = TryCatch(async (req, res, next) => {
  void req;
  void next;

  const products = await redis.get("trending-products");

  if (products) {
    return res.status(200).json({
      success: true,
      products: JSON.parse(products),
    });
  }

  const fetchedProducts = await Product.find({
    numOfReviews: { $gt: 1000 },
    ratings: { $gt: 4 },
  });

  await redis.set("trending-products", JSON.stringify(fetchedProducts), "EX", redisTTL);

  return res.status(200).json({
    success: true,
    products: fetchedProducts,
  });
});

export const newCategory = TryCatch(async (req, res, next) => {
  const { name } = req.body;
  const imgFile = req.file as Express.Multer.File | undefined;

  if (!name) {
    return next(new ErrorHandler("Please enter Category Name", 400));
  }

  if (!imgFile) {
    return next(new ErrorHandler("Please upload Category Image", 400));
  }

  const uploadResult = await uploadToCloudinary([imgFile]);

  if (!uploadResult || uploadResult.length === 0) {
    return next(new ErrorHandler("Image upload failed", 500));
  }

  const imgUrl = uploadResult[0]?.url;

  if (!imgUrl) {
    return next(new ErrorHandler("Image upload failed", 500));
  }

  await Category.create({
    name,
    img: imgUrl,
  });

  await invalidateCache({ product: true, admin: true });

  return res.status(201).json({
    success: true,
    message: "Category Created Successfully",
  });
});

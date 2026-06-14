import type { Request } from "express";
import { Types } from "mongoose";
import { redis, redisTTL } from "../app.js";
import { TryCatch } from "../middlewares/error.js";
import { Order } from "../models/order.js";
import { User } from "../models/user.js";
import type { NewOrderRequestBody } from "../types/types.js";
import { sendEmail } from "../utils/email.js";
import { invalidateCache, reduceStock } from "../utils/features.js";
import { buildOrderConfirmationEmail } from "../utils/order-confirmation-email.js";
import { buildOrderDispatchedEmail } from "../utils/order-dispatched-email.js";
import ErrorHandler from "../utils/utility-class.js";

export const myOrders = TryCatch(
  async (req: Request, res, next) => {
    void next;

    const user = req.user?._id;
    if (!user) {
      return next(new ErrorHandler("Please login first", 401));
    }
    const key = `my-orders-${user}`;

    let orders = await redis.get(key);

    if (orders) {
      return res.status(200).json({
        success: true,
        orders: JSON.parse(orders),
      });
    }

    const fetchedOrders = await Order.find({ user });
    await redis.set(key, JSON.stringify(fetchedOrders), "EX", redisTTL);

    return res.status(200).json({
      success: true,
      orders: fetchedOrders,
    });
  }
);

export const allOrders = TryCatch(async (req, res, next) => {
  void req;
  void next;

  const key = "all-orders";
  const orders = await redis.get(key);

  if (orders) {
    return res.status(200).json({
      success: true,
      orders: JSON.parse(orders),
    });
  }

  const fetchedOrders = await Order.find().populate("user", "name");
  await redis.set(key, JSON.stringify(fetchedOrders), "EX", redisTTL);

  return res.status(200).json({
    success: true,
    orders: fetchedOrders,
  });
});

export const getSingleOrder = TryCatch(async (req, res, next) => {
  const { id } = req.params;
  const key = `order-${id}`;

  const order = await redis.get(key);

  if (order) {
    return res.status(200).json({
      success: true,
      order: JSON.parse(order),
    });
  }

  const fetchedOrder = await Order.findById(id).populate("user", "name");

  if (!fetchedOrder) {
    return next(new ErrorHandler("Order Not Found", 404));
  }

  await redis.set(key, JSON.stringify(fetchedOrder), "EX", redisTTL);

  return res.status(200).json({
    success: true,
    order: fetchedOrder,
  });
});

export const newOrder = TryCatch(
  async (req: Request<{}, {}, NewOrderRequestBody>, res, next) => {
    const {
      shippingInfo,
      orderItems,
      subtotal,
      tax,
      shippingCharges,
      discount,
      total,
    } = req.body;

    const user = req.user?._id;

    if (!shippingInfo || !orderItems || !user || !subtotal || !tax || !total) {
      return next(new ErrorHandler("Please Enter All Fields", 400));
    }

    const order = await Order.create({
      shippingInfo,
      orderItems: orderItems.map((item) => ({
        ...item,
        productId: new Types.ObjectId(item.productId),
      })),
      user,
      subtotal,
      tax,
      shippingCharges,
      discount,
      total,
    });

    await reduceStock(orderItems);

    await invalidateCache({
      product: true,
      order: true,
      admin: true,
      userId: user,
      productId: order.orderItems.map((item) => String(item.productId)),
    });

    try {
      const orderUser = await User.findById(user);

      if (orderUser) {
        const { plainTextContent, htmlContent } = buildOrderConfirmationEmail(
          orderUser.name,
          order
        );

        await sendEmail({
          to: orderUser.email,
          subject: "Your ShopPulse order has been received",
          plainTextContent,
          htmlContent,
        });
      }
    } catch (error) {
      console.error("Order confirmation email failed:", error);
    }

    return res.status(201).json({
      success: true,
      message: "Order Placed Successfully",
    });
  }
);

export const processOrder = TryCatch(async (req, res, next) => {
  const { id } = req.params;

  const order = await Order.findById(id);

  if (!order) {
    return next(new ErrorHandler("Order Not Found", 404));
  }

  const previousStatus = order.status;

  if (previousStatus === "Processing") {
    order.status = "Dispatched";
  } else if (
    previousStatus === "Dispatched" ||
    (previousStatus as string) === "Shipped"
  ) {
    order.status = "Delivered";
  } else if (previousStatus === "Delivered") {
    return next(new ErrorHandler("Order is already delivered", 400));
  } else {
    return next(new ErrorHandler("Invalid order status", 400));
  }

  await order.save();

  await invalidateCache({
    product: false,
    order: true,
    admin: true,
    userId: order.user,
    orderId: String(order._id),
  });

  if (previousStatus === "Processing" && order.status === "Dispatched") {
    try {
      const orderUser = await User.findById(order.user);

      if (orderUser) {
        const contactEmail =
          process.env.SENDGRID_FROM_EMAIL || "shoppulse.web@gmail.com";
        const { plainTextContent, htmlContent } = buildOrderDispatchedEmail(
          orderUser.name,
          String(order._id),
          contactEmail
        );

        await sendEmail({
          to: orderUser.email,
          subject: "Your ShopPulse order has been dispatched",
          plainTextContent,
          htmlContent,
        });
      }
    } catch (error) {
      console.error("Order dispatched email failed:", error);
    }
  }

  return res.status(200).json({
    success: true,
    message: "Order Processed Successfully",
  });
});

export const deleteOrder = TryCatch(async (req, res, next) => {
  const { id } = req.params;
  const order = await Order.findById(id);

  if (!order) {
    return next(new ErrorHandler("Order Not Found", 404));
  }

  await order.deleteOne();

  await invalidateCache({
    product: false,
    order: true,
    admin: true,
    userId: order.user,
    orderId: String(order._id),
  });

  return res.status(200).json({
    success: true,
    message: "Order Deleted Successfully",
  });
});

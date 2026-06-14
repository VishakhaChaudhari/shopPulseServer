import type { Request } from "express";
import crypto from "crypto";
import { User } from "../models/user.js";
import ErrorHandler from "../utils/utility-class.js";
import { TryCatch } from "./error.js";

const base64UrlDecode = (str: string) => {
  return Buffer.from(str, "base64url").toString("utf8");
};

export const isAuthenticated = TryCatch(
  async (req: Request, res, next) => {
    void res;

    let token = req.headers.authorization;

    if (!token) {
      return next(new ErrorHandler("Please login first", 401));
    }

    if (token.startsWith("Bearer ")) {
      token = token.slice(7);
    }

    const parts = token.split(".");
    if (parts.length !== 3) {
      return next(new ErrorHandler("Please login first", 401));
    }

    const [header, payload, signature] = parts;
    if (!header || !payload || !signature) {
      return next(new ErrorHandler("Please login first", 401));
    }
    const secret = process.env.JWT_SECRET || "jwt_secret";

    const computedSignature = crypto
      .createHmac("sha256", secret)
      .update(`${header}.${payload}`)
      .digest("base64url");

    if (signature !== computedSignature) {
      return next(new ErrorHandler("Please login first", 401));
    }

    let decodedPayload: {
      _id: string;
      name: string;
      email: string;
      role: "admin" | "user";
    };

    try {
      decodedPayload = JSON.parse(base64UrlDecode(payload));
    } catch {
      return next(new ErrorHandler("Please login first", 401));
    }

    const userExists = await User.exists({ _id: decodedPayload._id });

    if (!userExists) {
      return next(new ErrorHandler("Please login first", 401));
    }

    req.user = decodedPayload;

    next();
  }
);

export const adminOnly = TryCatch(
  async (req: Request, res, next) => {
    void res;

    if (!req.user) {
      return next(new ErrorHandler("Please login first", 401));
    }

    if (req.user.role !== "admin") {
      return next(new ErrorHandler("You cannot access this resource since you are not an admin", 403));
    }

    next();
  }
);

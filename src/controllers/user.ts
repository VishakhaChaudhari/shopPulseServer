import type { NextFunction, Request, Response } from "express";
import crypto from "crypto";
import { v4 as uuid } from "uuid";
import { User } from "../models/user.js";
import type {
  ForgotPasswordRequestBody,
  LoginRequestBody,
  ResetPasswordRequestBody,
  SignupRequestBody,
} from "../types/types.js";
import { TryCatch } from "../middlewares/error.js";
import { sendEmail } from "../utils/email.js";
import { buildResetPasswordEmail } from "../utils/reset-password-email.js";
import ErrorHandler from "../utils/utility-class.js";

const hashPassword = (password: string) =>
  crypto.createHash("md5").update(password).digest("hex");

const base64UrlEncode = (value: string) =>
  Buffer.from(value).toString("base64url");

const generateToken = (user: {
  _id: string;
  name: string;
  email: string;
  role: "admin" | "user";
}) => {
  const header = base64UrlEncode(
    JSON.stringify({
      alg: "HS256",
      typ: "JWT",
    })
  );
  const payload = base64UrlEncode(
    JSON.stringify({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
    })
  );
  const secret = process.env.JWT_SECRET || "jwt_secret";
  const signature = crypto
    .createHmac("sha256", secret)
    .update(`${header}.${payload}`)
    .digest("base64url");

  return `${header}.${payload}.${signature}`;
};

const getResetSecret = () =>
  crypto
    .createHash("sha256")
    .update(process.env.JWT_SECRET || "reset_secret")
    .digest();

const encryptResetPayload = (payload: string) => {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", getResetSecret(), iv);
  const encrypted = Buffer.concat([
    cipher.update(payload, "utf8"),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();

  return Buffer.concat([iv, authTag, encrypted]).toString("base64url");
};

const decryptResetPayload = (token: string) => {
  try {
    const tokenBuffer = Buffer.from(token, "base64url");
    const iv = tokenBuffer.subarray(0, 12);
    const authTag = tokenBuffer.subarray(12, 28);
    const encrypted = tokenBuffer.subarray(28);
    const decipher = crypto.createDecipheriv("aes-256-gcm", getResetSecret(), iv);

    decipher.setAuthTag(authTag);

    return Buffer.concat([
      decipher.update(encrypted),
      decipher.final(),
    ]).toString("utf8");
  } catch {
    return null;
  }
};

const sendResetPasswordEmail = async (
  email: string,
  userName: string,
  resetLink: string
) => {
  const { plainTextContent, htmlContent } = buildResetPasswordEmail(
    resetLink,
    userName
  );

  await sendEmail({
    to: email,
    subject: "Reset your password",
    plainTextContent,
    htmlContent,
  });
};

export const signup = TryCatch(
  async (
    req: Request<{}, {}, SignupRequestBody>,
    res: Response,
    next: NextFunction
  ) => {
    const { name, email, password, gender, dob } = req.body;

    if (!name || !email || !password || !gender || !dob) {
      return next(new ErrorHandler("Please add all fields", 400));
    }

    const existingUser = await User.findOne({ email });

    if (existingUser) {
      return next(new ErrorHandler("User already exists please login", 400));
    }

    const user = await User.create({
      _id: uuid(),
      name,
      email,
      password: hashPassword(password),
      gender,
      dob: new Date(dob),
    });

    const token = generateToken(user);

    return res.status(201).json({
      success: true,
      message: `Welcome, ${user.name}`,
      token,
    });
  }
);

export const login = TryCatch(
  async (
    req: Request<{}, {}, LoginRequestBody>,
    res: Response,
    next: NextFunction
  ) => {
    const { email, password } = req.body;

    if (!email || !password) {
      return next(new ErrorHandler("Please add all fields", 400));
    }

    const user = await User.findOne({ email }).select("+password");

    if (!user) {
      return next(new ErrorHandler("Signup first", 404));
    }

    if (user.password !== hashPassword(password)) {
      return next(new ErrorHandler("Invalid email or password", 401));
    }

    const token = generateToken(user);

    return res.status(200).json({
      success: true,
      message: `Welcome, ${user.name}`,
      token,
    });
  }
);

export const forgotPassword = TryCatch(
  async (
    req: Request<{}, {}, ForgotPasswordRequestBody>,
    res: Response,
    next: NextFunction
  ) => {
    const { email } = req.body;

    if (!email) {
      return next(new ErrorHandler("Please enter email", 400));
    }

    const user = await User.findOne({ email });

    if (!user) {
      return next(new ErrorHandler("User does not exists", 404));
    }

    const resetPayload = `${user.email}:${user._id}:${Date.now()}`;
    const encryptedToken = encryptResetPayload(resetPayload);
    const frontendURL = process.env.CLIENT_URL || "";
    const resetLink = `${frontendURL}/reset-password?token=${encryptedToken}`;

    await sendResetPasswordEmail(user.email, user.name, resetLink);

    return res.status(200).json({
      success: true,
      message: "Reset password link sent to email",
    });
  }
);

export const resetPassword = TryCatch(
  async (
    req: Request<{ token: string }, {}, ResetPasswordRequestBody>,
    res: Response,
    next: NextFunction
  ) => {
    const { token } = req.params;
    const { password } = req.body;

    if (!password) {
      return next(new ErrorHandler("Please enter password", 400));
    }

    const decryptedPayload = decryptResetPayload(token);

    if (!decryptedPayload) {
      return next(new ErrorHandler("Invalid token", 400));
    }

    const [email, id, createdAt] = decryptedPayload.split(":");

    if (!email || !id || !createdAt) {
      return next(new ErrorHandler("Invalid token", 400));
    }

    const tokenAge = Date.now() - Number(createdAt);
    const twentyFourHours = 24 * 60 * 60 * 1000;

    if (Number.isNaN(tokenAge)) {
      return next(new ErrorHandler("Invalid token", 400));
    }

    if (tokenAge > twentyFourHours) {
      return next(new ErrorHandler("Token expired", 400));
    }

    const user = await User.findOneAndUpdate(
      { _id: id, email },
      { password: hashPassword(password) },
      { new: true }
    );

    if (!user) {
      return next(new ErrorHandler("Invalid token", 400));
    }

    const authToken = generateToken(user);

    return res.status(200).json({
      success: true,
      message: "Password reset successfully",
      token: authToken,
    });
  }
);

export const getAllUsers = TryCatch(async (req, res, next) => {
  void req;
  void next;

  const users = await User.find({});

  return res.status(200).json({
    success: true,
    users,
  });
});

export const getUser = TryCatch(async (req, res, next) => {
  const id = req.params.id;
  const user = await User.findById(id);

  if (!user) {
    return next(new ErrorHandler("Invalid Id", 400));
  }

  return res.status(200).json({
    success: true,
    user,
  });
});

export const deleteUser = TryCatch(async (req, res, next) => {
  const id = req.params.id;
  const user = await User.findById(id);

  if (!user) {
    return next(new ErrorHandler("Invalid Id", 400));
  }

  await user.deleteOne();

  return res.status(200).json({
    success: true,
    message: "User Deleted Successfully",
  });
});

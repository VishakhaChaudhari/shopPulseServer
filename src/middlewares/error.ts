import type { NextFunction, Request, Response } from "express";
import type { ControllerType } from "../types/types.js";
import ErrorHandler from "../utils/utility-class.js";

type ErrorWithName = ErrorHandler & { name?: string };

export const errorMiddleware = (
  err: ErrorWithName,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  void req;
  void next;

  err.message ||= "Internal Server Error";
  err.statusCode ||= 500;

  if (err.name === "CastError") {
    err.message = "Invalid ID";
  }

  return res.status(err.statusCode).json({
    success: false,
    message: err.message,
  });
};

export const TryCatch =
  (func: ControllerType) =>
  (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(func(req, res, next)).catch(next);
  };

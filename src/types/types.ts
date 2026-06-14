import type { NextFunction, Request, Response } from "express";

export interface SignupRequestBody {
  name: string;
  email: string;
  password: string;
  gender: "male" | "female";
  dob: Date | string;
}

export interface LoginRequestBody {
  email: string;
  password: string;
}

export interface ForgotPasswordRequestBody {
  email: string;
}

export interface ResetPasswordRequestBody {
  password: string;
}

export interface NewProductRequestBody {
  name: string;
  category: string;
  price: number;
  stock: number;
  description: string;
}

export interface GenerateDescriptionRequestBody {
  keywords: string;
}

export interface GenerateImageRequestBody {
  description: string;
}

export type ControllerType = (
  req: Request<any, any, any, any>,
  res: Response,
  next: NextFunction
) => Promise<void | Response>;

export interface SearchRequestQuery {
  search?: string;
  price?: string;
  category?: string;
  sort?: "asc" | "desc";
  page?: string;
}

export interface BaseQuery {
  name?: {
    $regex: string;
    $options: string;
  };
  price?: { $lte: number };
  category?: string;
}

export interface InvalidateCacheProps {
  product?: boolean;
  order?: boolean;
  admin?: boolean;
  review?: boolean;
  userId?: string;
  orderId?: string;
  productId?: string | string[];
}

export interface OrderItemType {
  name: string;
  photo: string;
  price: number;
  quantity: number;
  productId: string;
}

export interface ShippingInfoType {
  address: string;
  city: string;
  state: string;
  country: string;
  pinCode: number;
}

export interface NewOrderRequestBody {
  shippingInfo: ShippingInfoType;
  user: string;
  subtotal: number;
  tax: number;
  shippingCharges: number;
  discount: number;
  total: number;
  orderItems: OrderItemType[];
}

declare global {
  namespace Express {
    interface Request {
      user?: {
        _id: string;
        name: string;
        email: string;
        role: "admin" | "user";
      };
    }
  }
}

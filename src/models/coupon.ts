import { model, Schema } from "mongoose";

export interface CouponDocument {
  code: string;
  amount: number;
}

const couponSchema = new Schema<CouponDocument>({
  code: {
    type: String,
    required: [true, "Please enter the Coupon Code"],
    unique: true,
  },
  amount: {
    type: Number,
    required: [true, "Please enter the Discount Amount"],
  },
});

export const Coupon = model<CouponDocument>("Coupon", couponSchema);

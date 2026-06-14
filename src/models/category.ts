import { model, Schema } from "mongoose";

export interface CategoryDocument {
  name: string;
  img: string;
}

const categorySchema = new Schema<CategoryDocument>(
  {
    name: {
      type: String,
      required: [true, "Please enter Category Name"],
      unique: true,
      trim: true,
    },
    img: {
      type: String,
      required: [true, "Please enter Category Image"],
    },
  },
  {
    timestamps: true,
  }
);

export const Category = model<CategoryDocument>("Category", categorySchema);

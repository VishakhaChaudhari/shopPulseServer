import type { Request } from "express";
import { TryCatch } from "../middlewares/error.js";
import {
  generateProductDescription,
  generateProductImage,
} from "../utils/ai-services.js";
import ErrorHandler from "../utils/utility-class.js";

interface GenerateDescriptionBody {
  keywords: string;
}

interface GenerateImageBody {
  description: string;
}

export const generateDescription = TryCatch(
  async (req: Request<{}, {}, GenerateDescriptionBody>, res, next) => {
    const { keywords } = req.body;

    if (!keywords || !keywords.trim()) {
      return next(new ErrorHandler("Please provide product keywords", 400));
    }

    const description = await generateProductDescription(keywords.trim());

    return res.status(200).json({
      success: true,
      description,
    });
  }
);

export const generateImage = TryCatch(
  async (req: Request<{}, {}, GenerateImageBody>, res, next) => {
    const { description } = req.body;

    if (!description || !description.trim()) {
      return next(new ErrorHandler("Please provide a product description", 400));
    }

    const url = await generateProductImage(description.trim());

    return res.status(200).json({
      success: true,
      image: { url },
    });
  }
);

import { GoogleGenerativeAI } from "@google/generative-ai";
import { v2 as cloudinary } from "cloudinary";
import ErrorHandler from "./utility-class.js";

const DESCRIPTION_SYSTEM_INSTRUCTION =
  "You are an expert e-commerce copywriter. Rewrite the following product keywords into a compelling, professional, and formal product description.";

const getGeminiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    throw new ErrorHandler("Gemini API key is not configured", 500);
  }

  return new GoogleGenerativeAI(apiKey);
};

const getCloudflareConfig = () => {
  const apiToken = process.env.CLOUDFLARE_API_TOKEN;
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;

  if (!apiToken || !accountId) {
    throw new ErrorHandler("Cloudflare API credentials are not configured", 500);
  }

  return { apiToken, accountId };
};

  export const generateProductDescription = async (keywords: string) => {
    const genAI = getGeminiClient();
    const model = genAI.getGenerativeModel({
      model: "gemini-3.5-flash",
      systemInstruction: DESCRIPTION_SYSTEM_INSTRUCTION,
    });

    const result = await model.generateContent(keywords);
    const description = result.response.text().trim();

    if (!description) {
      throw new ErrorHandler("Failed to generate product description", 500);
    }

    return description;
  };

export const generateProductImage = async (description: string) => {
  const { apiToken, accountId } = getCloudflareConfig();

  const response = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/@cf/stabilityai/stable-diffusion-xl-base-1.0`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ prompt: description }),
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    throw new ErrorHandler(
      `Image generation failed: ${errorText || response.statusText}`,
      500
    );
  }

  const imageBuffer = Buffer.from(await response.arrayBuffer());
  const dataUri = `data:image/png;base64,${imageBuffer.toString("base64")}`;

  const uploadResult = await cloudinary.uploader.upload(dataUri, {
    folder: "products/ai-generated",
  });

  return uploadResult.secure_url;
};

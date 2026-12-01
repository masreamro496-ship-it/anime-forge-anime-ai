import { createServerFn } from "@tanstack/react-start";
import { createHash } from "crypto";
import { z } from "zod";
import { CLOUD_UPLOAD_PURPOSES, resolveCloudUploadConfig } from "./security-input";

export const CLOUDINARY_CLOUD_NAME = "dmkjoxcz0";
export const CLOUDINARY_API_KEY = "722411546596762";

/**
 * Returns signed upload params for Cloudinary direct upload from the browser.
 * The API secret never leaves the server.
 */
export const signCloudinaryUpload = createServerFn({ method: "POST" })
  .inputValidator((input) => z.object({ purpose: z.enum(CLOUD_UPLOAD_PURPOSES) }).strict().parse(input))
  .handler(async ({ data }) => {
    const { requireOldUser } = await import("./wallet.server");
    const { userId, token, email } = await requireOldUser();
    if (data.purpose === "adminAudio") {
      const { syncRank } = await import("./ranks.server");
      const rank = await syncRank(userId, token, email);
      if (!rank.isAdmin) throw new Error("غير مسموح برفع هذا الملف");
    }

    const upload = resolveCloudUploadConfig(data.purpose, userId);
    const secret = process.env.CLOUDINARY_API_SECRET;
    if (!secret) throw new Error("CLOUDINARY_API_SECRET not configured");

    const timestamp = Math.floor(Date.now() / 1000);

    // Build the params to sign (alphabetical order, exclude file/api_key/signature/resource_type/cloud_name)
    const toSign: Record<string, string | number> = {
      folder: upload.folder,
      timestamp,
    };
    if (upload.eager) toSign.eager = upload.eager;

    const sortedKeys = Object.keys(toSign).sort();
    const paramString = sortedKeys.map((k) => `${k}=${toSign[k]}`).join("&");
    const signature = createHash("sha1").update(paramString + secret).digest("hex");

    return {
      cloud_name: CLOUDINARY_CLOUD_NAME,
      api_key: CLOUDINARY_API_KEY,
      timestamp,
      signature,
      folder: upload.folder,
      eager: upload.eager,
      resource_type: upload.resourceType,
    };
  });

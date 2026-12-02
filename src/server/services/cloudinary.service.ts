import crypto from "node:crypto";
import { getIntegrationEnv } from "@/lib/env";

export interface CloudinaryUploadResult { secure_url: string; public_id: string; resource_type: string; }

export async function uploadImageToCloudinary(file: File, folder = "virtualfit/products"): Promise<CloudinaryUploadResult | null> {
  const env = getIntegrationEnv();
  if (!env.CLOUDINARY_CLOUD_NAME || !env.CLOUDINARY_API_KEY || !env.CLOUDINARY_API_SECRET) return null;
  const timestamp = Math.floor(Date.now() / 1000);
  const signatureBase = `folder=${folder}&timestamp=${timestamp}${env.CLOUDINARY_API_SECRET}`;
  const signature = crypto.createHash("sha1").update(signatureBase).digest("hex");
  const body = new FormData();
  body.append("file", file);
  body.append("api_key", env.CLOUDINARY_API_KEY);
  body.append("timestamp", String(timestamp));
  body.append("folder", folder);
  body.append("signature", signature);
  const response = await fetch(`https://api.cloudinary.com/v1_1/${env.CLOUDINARY_CLOUD_NAME}/image/upload`, { method: "POST", body });
  const payload = (await response.json().catch(() => null)) as Partial<CloudinaryUploadResult> & { error?: { message?: string } } | null;
  if (!response.ok || !payload?.secure_url || !payload.public_id) throw new Error(payload?.error?.message ?? "Cloudinary upload failed.");
  return { secure_url: payload.secure_url, public_id: payload.public_id, resource_type: payload.resource_type ?? "image" };
}

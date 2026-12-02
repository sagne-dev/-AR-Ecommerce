import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/admin-auth";
import { ApiError, handleApiError } from "@/server/errors/api-error";
import { uploadImageToCloudinary } from "@/server/services/cloudinary.service";

const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

const ALLOWED_TYPES: Record<string, { ext: string; check: (b: Buffer) => boolean }> = {
  "image/jpeg": {
    ext: "jpg",
    check: (b) => b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  },
  "image/png": {
    ext: "png",
    check: (b) =>
      b.length >= 4 &&
      b[0] === 0x89 &&
      b[1] === 0x50 &&
      b[2] === 0x4e &&
      b[3] === 0x47,
  },
  "image/webp": {
    ext: "webp",
    check: (b) =>
      b.length >= 12 &&
      b.subarray(0, 4).toString("ascii") === "RIFF" &&
      b.subarray(8, 12).toString("ascii") === "WEBP",
  },
};

export async function POST(request: Request) {
  try {
    await requireAdminSession();

    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      throw new ApiError("VALIDATION_ERROR", "Please select an image file.", 400);
    }

    const typeInfo = ALLOWED_TYPES[file.type];
    if (!typeInfo) {
      throw new ApiError(
        "VALIDATION_ERROR",
        "Only JPEG, PNG, and WebP images are supported.",
        400,
      );
    }

    if (file.size <= 0 || file.size > MAX_FILE_BYTES) {
      throw new ApiError(
        "VALIDATION_ERROR",
        "Image file must be between 1 byte and 5 MB.",
        400,
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    if (!typeInfo.check(buffer)) {
      throw new ApiError(
        "VALIDATION_ERROR",
        "File content does not match the declared image format.",
        400,
      );
    }

    const cloudinaryResult = await uploadImageToCloudinary(file);
    if (cloudinaryResult) {
      return NextResponse.json(
        { data: { url: cloudinaryResult.secure_url, provider: "cloudinary", publicId: cloudinaryResult.public_id } },
        { status: 201 },
      );
    }

    const filename = `${randomUUID()}.${typeInfo.ext}`;
    const uploadDir = path.join(process.cwd(), "public", "images", "uploads");
    await fs.mkdir(uploadDir, { recursive: true });
    await fs.writeFile(path.join(uploadDir, filename), buffer);

    return NextResponse.json(
      { data: { url: `/images/uploads/${filename}` } },
      { status: 201 },
    );
  } catch (error) {
    return handleApiError(error);
  }
}

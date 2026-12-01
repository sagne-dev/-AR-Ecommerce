import { NextResponse } from "next/server";
import { z } from "zod";
import {
  createAdminSessionToken,
  getAdminCookieOptions,
  verifyAdminCredentials,
} from "@/lib/admin-auth";
import { handleApiError } from "@/server/errors/api-error";

const loginSchema = z.object({
  email: z.string().trim().email("Please enter a valid admin email."),
  password: z.string().min(1, "Password is required."),
});

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as unknown;
    const { email, password } = loginSchema.parse(body);

    let isValid = false;
    try {
      isValid = verifyAdminCredentials(email, password);
    } catch {
      return NextResponse.json(
        {
          error: {
            code: "ADMIN_NOT_CONFIGURED",
            message:
              "Admin authentication is not configured on the server. Set ADMIN_EMAIL, ADMIN_PASSWORD, and ADMIN_SESSION_SECRET in .env.",
          },
        },
        { status: 503 },
      );
    }

    if (!isValid) {
      return NextResponse.json(
        {
          error: {
            code: "INVALID_CREDENTIALS",
            message: "Invalid admin email or password.",
          },
        },
        { status: 401 },
      );
    }

    const token = createAdminSessionToken(email);
    const response = NextResponse.json(
      {
        data: {
          authenticated: true,
          email: email.trim().toLowerCase(),
        },
      },
      { status: 200 },
    );

    response.cookies.set({
      ...getAdminCookieOptions(),
      value: token,
    });

    return response;
  } catch (error) {
    return handleApiError(error);
  }
}

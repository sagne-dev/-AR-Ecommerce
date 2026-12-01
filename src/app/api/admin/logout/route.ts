import { NextResponse } from "next/server";
import { getAdminCookieOptions } from "@/lib/admin-auth";

export async function POST() {
  const response = NextResponse.json(
    {
      data: {
        authenticated: false,
      },
    },
    { status: 200 },
  );

  response.cookies.set({
    ...getAdminCookieOptions(0),
    value: "",
  });

  return response;
}

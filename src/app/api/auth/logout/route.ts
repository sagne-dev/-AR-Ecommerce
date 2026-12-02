import { NextResponse } from "next/server";
import { getCustomerCookieOptions } from "@/lib/customer-auth";

export async function POST() {
  const response = NextResponse.json({ data: { authenticated: false } });
  response.cookies.set({ ...getCustomerCookieOptions(0), value: "" });
  return response;
}

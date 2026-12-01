import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/admin-auth";
import { handleApiError } from "@/server/errors/api-error";
import { listAdminOrders } from "@/server/services/admin-operations.service";

export async function GET() {
  try {
    await requireAdminSession();
    const orders = await listAdminOrders();
    return NextResponse.json({ data: orders }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}

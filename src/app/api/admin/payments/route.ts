import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/admin-auth";
import { handleApiError } from "@/server/errors/api-error";
import { listAdminPayments } from "@/server/services/admin-operations.service";

export async function GET() {
  try {
    await requireAdminSession();
    const payments = await listAdminPayments();
    return NextResponse.json({ data: payments }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}

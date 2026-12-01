import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/admin-auth";
import { handleApiError } from "@/server/errors/api-error";
import { listAdminCustomers } from "@/server/services/admin-operations.service";

export async function GET() {
  try {
    await requireAdminSession();
    const customers = await listAdminCustomers();
    return NextResponse.json({ data: customers }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}

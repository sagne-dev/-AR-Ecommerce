import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/admin-auth";
import { handleApiError } from "@/server/errors/api-error";
import { getAdminOverview } from "@/server/services/admin-operations.service";

export async function GET() {
  try {
    await requireAdminSession();
    const overview = await getAdminOverview();
    return NextResponse.json({ data: overview }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}

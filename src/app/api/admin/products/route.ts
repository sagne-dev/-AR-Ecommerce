import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/admin-auth";
import { handleApiError } from "@/server/errors/api-error";
import {
  createAdminProduct,
  listAdminProducts,
} from "@/server/services/admin-product.service";

export async function GET(request: Request) {
  try {
    await requireAdminSession();

    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") ?? undefined;
    const category = searchParams.get("category") ?? undefined;

    const products = await listAdminProducts({ search, category });
    return NextResponse.json({ data: products }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}


export async function POST(request: Request) {
  try {
    await requireAdminSession();

    const body = (await request.json()) as unknown;
    const created = await createAdminProduct(body);
    revalidateTag("catalog", "max");
    revalidatePath("/");
    revalidatePath("/products");
    revalidatePath("/admin");
    return NextResponse.json({ data: created }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}

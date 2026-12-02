import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/admin-auth";
import { handleApiError } from "@/server/errors/api-error";
import {
  deleteAdminProduct,
  updateAdminProduct,
} from "@/server/services/admin-product.service";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    await requireAdminSession();

    const { id } = await context.params;
    const body = (await request.json()) as unknown;
    const updated = await updateAdminProduct(id, body);
    revalidateTag("catalog", "max");
    revalidatePath("/");
    revalidatePath("/products");
    revalidatePath(`/products/${updated.slug}`);
    revalidatePath("/admin");
    return NextResponse.json({ data: updated }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    await requireAdminSession();

    const { id } = await context.params;
    const deleted = await deleteAdminProduct(id);
    revalidateTag("catalog", "max");
    revalidatePath("/");
    revalidatePath("/products");
    revalidatePath("/admin");
    return NextResponse.json({ data: deleted }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}

import { NextResponse } from "next/server";
import { verifyChapaPayment } from "@/server/services/chapa.service";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const txRef = url.searchParams.get("tx_ref") ?? url.searchParams.get("trx_ref");
  if (!txRef) return NextResponse.json({ error: { message: "Missing transaction reference." } }, { status: 400 });
  const paid = await verifyChapaPayment(txRef);
  return NextResponse.json({ data: { txRef, paid } }, { status: paid ? 200 : 400 });
}

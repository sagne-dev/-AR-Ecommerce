import { NextResponse } from "next/server";
import { z } from "zod";
import { createCustomerSessionToken, getCustomerCookieOptions } from "@/lib/customer-auth";
import { hashPassword } from "@/lib/password";
import { getPrismaClient } from "@/lib/prisma";
import { handleApiError } from "@/server/errors/api-error";

const schema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email(),
  password: z.string().min(8).max(128),
  phone: z.string().trim().max(40).optional(),
});

export async function POST(request: Request) {
  try {
    const input = schema.parse(await request.json());
    const email = input.email.toLowerCase();
    const prisma = getPrismaClient();
    const existing = await prisma.customer.findUnique({ where: { email } });
    if (existing?.passwordHash) {
      return NextResponse.json({ error: { code: "CONFLICT", message: "An account with this email already exists." } }, { status: 409 });
    }
    const customer = existing
      ? await prisma.customer.update({ where: { id: existing.id }, data: { name: input.name, phone: input.phone, passwordHash: await hashPassword(input.password) } })
      : await prisma.customer.create({ data: { name: input.name, email, phone: input.phone, passwordHash: await hashPassword(input.password) } });
    const token = await createCustomerSessionToken({ customerId: customer.id, email: customer.email, name: customer.name });
    const response = NextResponse.json({ data: { authenticated: true, customer: { id: customer.id, name: customer.name, email: customer.email } } }, { status: 201 });
    response.cookies.set({ ...getCustomerCookieOptions(), value: token });
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}

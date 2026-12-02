import { NextResponse } from "next/server";
import { z } from "zod";
import { createCustomerSessionToken, getCustomerCookieOptions } from "@/lib/customer-auth";
import { verifyPassword } from "@/lib/password";
import { getPrismaClient } from "@/lib/prisma";
import { handleApiError } from "@/server/errors/api-error";

const schema = z.object({ email: z.string().trim().email(), password: z.string().min(1) });

export async function POST(request: Request) {
  try {
    const input = schema.parse(await request.json());
    const customer = await getPrismaClient().customer.findUnique({ where: { email: input.email.toLowerCase() } });
    if (!customer?.passwordHash || !(await verifyPassword(input.password, customer.passwordHash))) {
      return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Invalid email or password." } }, { status: 401 });
    }
    const token = await createCustomerSessionToken({ customerId: customer.id, email: customer.email, name: customer.name });
    const response = NextResponse.json({ data: { authenticated: true, customer: { id: customer.id, name: customer.name, email: customer.email } } });
    response.cookies.set({ ...getCustomerCookieOptions(), value: token });
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}

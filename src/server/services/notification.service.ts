import { getIntegrationEnv } from "@/lib/env";

export async function sendOrderEmail(input: { to: string; subject: string; html: string }): Promise<boolean> {
  const env = getIntegrationEnv();
  if (!env.RESEND_API_KEY || !env.RESEND_FROM_EMAIL) return false;
  const response = await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" }, body: JSON.stringify({ from: env.RESEND_FROM_EMAIL, to: [input.to], subject: input.subject, html: input.html }) });
  return response.ok;
}

export async function sendOrderSms(input: { to: string; body: string }): Promise<boolean> {
  const env = getIntegrationEnv();
  if (!env.TWILIO_ACCOUNT_SID || !env.TWILIO_AUTH_TOKEN || !env.TWILIO_FROM_NUMBER) return false;
  const body = new URLSearchParams({ To: input.to, From: env.TWILIO_FROM_NUMBER, Body: input.body });
  const auth = Buffer.from(`${env.TWILIO_ACCOUNT_SID}:${env.TWILIO_AUTH_TOKEN}`).toString("base64");
  const response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${env.TWILIO_ACCOUNT_SID}/Messages.json`, { method: "POST", headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/x-www-form-urlencoded" }, body });
  return response.ok;
}

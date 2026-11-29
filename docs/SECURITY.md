
# Security Requirements

## 1. General Principles

Follow secure-by-default development practices.

- Never expose secrets in client-side code.
- Validate all external input.
- Use server-side authorization for protected operations.
- Minimize the collection of personal data.
- Avoid storing information that the application does not need.
- Keep dependencies updated.
- Handle errors without exposing internal implementation details.

## 2. Environment Variables

- Store private credentials in environment variables.
- Maintain `.env.example` with placeholder values.
- Add `.env` to `.gitignore`.
- Never commit production credentials.
- Never expose database connection strings to the browser.
- Only use public-prefixed environment variables for genuinely public configuration.

## 3. Camera Privacy

The camera is a sensitive user resource.

Requirements:
- Request permission only after an explicit user action.
- Explain why camera access is required.
- Do not start the camera automatically.
- Process frames locally by default.
- Do not upload or store camera footage.
- Stop camera tracks when the user exits.
- Provide a visible way to stop camera access.
- Handle permission denial gracefully.

Snapshot capture must be user-initiated.

## 4. API Security

- Validate request bodies and query parameters with Zod.
- Reject invalid identifiers and quantities.
- Enforce access control on protected resources.
- Do not rely on frontend validation alone.
- Use appropriate HTTP status codes.
- Avoid leaking stack traces.
- Apply rate limiting to sensitive endpoints where appropriate.

## 5. Commerce Security

- Never trust prices sent by the browser.
- Calculate totals on the server.
- Verify product availability.
- Validate cart ownership.
- Use database transactions for order creation.
- Prevent unauthorized modification of orders.
- Do not store raw payment card information.

If a real payment provider is introduced later:
- Use its official integration.
- Verify payment webhooks.
- Verify webhook signatures.
- Prevent duplicate payment processing.
- Do not treat a frontend success redirect as proof of payment.

## 6. Database Security

- Use Prisma safely.
- Avoid raw SQL unless necessary.
- Parameterize raw queries.
- Restrict database permissions.
- Protect database credentials.
- Back up production data.
- Never expose private records through public endpoints.

## 7. File and Asset Security

- Validate uploaded file types and sizes if uploads are introduced.
- Do not trust filenames or file extensions.
- Store uploads outside executable application paths.
- Do not expose private storage credentials.
- Serve only approved product assets.

## 8. Dependency Security

- Review new dependencies before installing.
- Avoid unnecessary packages.
- Check package maintenance and security history.
- Keep dependencies updated.
- Review security advisories.

## 9. Security Verification

Before release:
- Check for committed secrets.
- Check API authorization.
- Test invalid input.
- Test unauthorized requests.
- Test cart ownership.
- Test price manipulation attempts.
- Review error messages.
- Review dependency vulnerabilities.

Security is an ongoing responsibility, not a one-time checklist.

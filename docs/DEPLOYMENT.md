
# Deployment and Production Guide

## 1. Objective

Deploy VirtualFit as a reliable web application with a secure database and optimized static assets.

## 2. Deployment Architecture

Recommended production architecture:

- **Web application:** Vercel for the Next.js frontend and server routes.
- **Database:** Managed PostgreSQL (Neon, Render PostgreSQL, Supabase, or equivalent).
- **Background/provider services:** Render worker or equivalent if asynchronous jobs are introduced.
- **Images:** Cloudinary for product uploads and transformations.
- **Payments:** Chapa for ETB payments; keep callback URLs on the deployed HTTPS domain.
- **Notifications:** Resend for email and Twilio for SMS.
- **Source control/CI:** GitHub Actions with deployment checks before production.

Vercel is the primary host for the current App Router application. Render is suitable for a managed PostgreSQL instance or future long-running workers; do not run the Next.js server in two production locations without a deliberate traffic and session strategy.

## 3. Environment Configuration

Maintain separate environments:

- Local development.
- Preview or staging.
- Production.

Required configuration should be documented in `.env.example`.

Example:

```env
DATABASE_URL=
```

Never commit actual credentials.

Use hosting-provider environment variable settings for production secrets.

## 4. Database Deployment

Before production:

1. Create a managed PostgreSQL database.
2. Configure a secure connection.
3. Apply reviewed Prisma migrations.
4. Verify database connectivity.
5. Confirm backup availability.
6. Verify production data access permissions.

Use:

```bash
npx prisma migrate deploy
```

Do not use development migration commands as a production deployment strategy.

## 5. Application Build

Before deployment:

```bash
npm install
npx prisma generate
npm run lint
npx tsc --noEmit
npm test
npm run build
```

Run only scripts that are configured in the project.

Resolve build errors before deployment.

## 6. GitHub Workflow

Recommended workflow:

- `main`: production-ready code.
- `develop`: integration branch if needed.
- `feature/*`: individual features.
- Pull requests: review changes before merging.

Keep commits focused and descriptive.

Do not deploy unreviewed experimental changes directly to production.

## 7. CI/CD

A basic GitHub Actions workflow should:

1. Check out the repository.
2. Install dependencies.
3. Generate Prisma Client.
4. Run linting.
5. Run TypeScript checks.
6. Run automated tests.
7. Build the application.

Deploy only after the required checks succeed.

## 8. Camera and Browser Requirements

The deployed AR experience requires a secure context for browser camera access.

Use HTTPS in production.

Test:
- Camera permission.
- Camera initialization.
- Model loading.
- Video and WebGL alignment.
- Snapshot capture.
- Mobile compatibility.

Do not assume that camera functionality working on localhost guarantees it will work identically on every deployed browser.

## 9. Asset Deployment

- Optimize product images.
- Compress 3D models.
- Use appropriate texture sizes.
- Avoid unnecessarily large GLB files.
- Configure correct asset URLs.
- Verify that production can load all required models.
- Provide fallback UI for missing assets.

## 10. Monitoring

Monitor:
- Application errors.
- API failures.
- Database connectivity.
- Page performance.
- Asset loading failures.
- AR initialization failures.

Use a monitoring service when appropriate.

Do not log camera footage or unnecessary personal information.

## 11. Backup and Recovery

For production:
- Enable database backups.
- Define a recovery procedure.
- Test restoration periodically.
- Document rollback procedures.
- Keep production migrations under version control.

## 12. Release Checklist

Before production release:

- [ ] Build succeeds.
- [ ] TypeScript checks succeed.
- [ ] Linting succeeds.
- [ ] Automated tests pass.
- [ ] Database migrations are reviewed.
- [ ] Environment variables are configured.
- [ ] No secrets are committed.
- [ ] HTTPS is enabled.
- [ ] Camera permissions work.
- [ ] 3D assets load.
- [ ] Product and cart flows work.
- [ ] Mobile layout is tested.
- [ ] Error handling is verified.
- [ ] Backups are configured.
- [ ] Known limitations are documented.

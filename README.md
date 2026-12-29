This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

### Required Environment Variables (Vercel / Production)

| Variable | Description |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string |
| `AUTH_SECRET` | Random secret (at least 32 chars, must not be the placeholder) used to sign session & receipt cookies and hash IPs |
| `REDIS_URL` | Hosted Redis URL (used for distributed rate limiting with atomic Lua script; falls back to a per-instance in-memory limiter with warnings if missing/unreachable) |
| `APP_URL` | Canonical app origin (e.g. `https://stylqo.com`) used to build password reset links (never uses request `Host` header) |
| `RESEND_API_KEY` | Resend API key for transactional password reset emails (required in production; dev logs the link to console if unset) |
| `EMAIL_FROM` | Verified sender address for Resend (e.g. `STYLQO <no-reply@stylqo.com>`) |
| `SEED_ADMIN_EMAIL` | Admin email for `prisma/seed.ts` (lowercased automatically) |
| `SEED_ADMIN_PASSWORD` | **Required in every environment** when running `prisma/seed.ts` |
| `S3_ENDPOINT` / `S3_REGION` / `S3_BUCKET` / `S3_ACCESS_KEY_ID` / `S3_SECRET_ACCESS_KEY` | Object storage credentials for image uploads |

### Future VPS Deployment (Nginx Reverse Proxy)

`src/lib/client-ip.ts` reads the client IP from `x-forwarded-for`. On Vercel, the platform edge sets this header safely. When moving to a VPS behind Nginx, **overwrite** `X-Forwarded-For` with `$remote_addr` so clients cannot spoof their IP to bypass rate limits:

```nginx
location / {
    proxy_pass http://127.0.0.1:3000;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $remote_addr;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-Proto $scheme;
}
```

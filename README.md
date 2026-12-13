# InternBridge — Freemium Project-Based Virtual Internship Platform

**InternBridge** is a production-ready EdTech SaaS platform where students discover structured virtual internships, apply, complete practical modules and assignments, receive rubric-based mentor evaluations, and earn verifiable PDF completion certificates with embedded QR codes.

> Branding is centralized in [`src/config/brand.ts`](src/config/brand.ts) and can be customized via `VITE_BRAND_NAME`.

---

## Architecture & Tech Stack

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, shadcn/ui (Radix UI), Lucide Icons, React Router v7, TanStack Query, React Hook Form + Zod, Sonner toasts
- **PDF & QR Certificates:** `jspdf` + `qrcode` (client-side vector PDF generation embedding a scannable QR code pointing to `/verify/:verificationId`)
- **Backend:** Supabase (Auth, PostgreSQL with Row Level Security, Private Storage Buckets, Deno Edge Functions)
- **Recommendations:** 100% deterministic rule-based matching on student skills, interests, and categories (zero paid AI APIs)
- **Deployment Targets:** Cloudflare Pages (Frontend) + Supabase (Backend)
- **Optional Integrations:** Resend (transactional email), Cloudflare Turnstile (bot protection), Razorpay (Phase 2 webhook scaffold — intentionally disabled in v1)

---

## Folder Structure

```text
├── public/
│   └── _redirects                        # Cloudflare Pages SPA routing
├── supabase/
│   ├── config.toml                       # Supabase CLI local config
│   ├── migrations/
│   │   ├── 20261213000100_initial_schema.sql
│   │   └── 20261213000200_rls_and_functions.sql
│   ├── seed.sql                          # Clearly marked sample programs & default settings
│   └── functions/
│       ├── _shared/                      # CORS & service-role admin auth helpers
│       ├── issue-certificate/            # Admin-only completion check + cert issuance
│       ├── revoke-certificate/           # Admin-only revocation + audit log
│       ├── admin-manage-role/            # Admin-only role promotion/demotion
│       ├── verify-turnstile/             # Optional Cloudflare Turnstile verification
│       └── razorpay-webhook/             # Phase 2 payment webhook scaffold (disabled in v1)
├── src/
│   ├── config/brand.ts                   # Centralized branding & env loader
│   ├── context/AuthContext.tsx           # Auth session, profile & entitlement state
│   ├── lib/
│   │   ├── supabase.ts                   # Supabase client, file validators, signed URLs
│   │   ├── validators.ts                 # Zod schemas for all forms
│   │   ├── workflow-rules.ts             # Transition guards & completion criteria evaluator
│   │   ├── recommendations.ts            # Rule-based internship recommender
│   │   ├── certificate-pdf.ts            # PDF + QR code certificate generator
│   │   └── utils.ts                      # Formatting & className helpers
│   ├── services/api.ts                   # Typed Supabase & Edge Function API layer
│   ├── types/database.ts                 # Full database entity types
│   ├── components/
│   │   ├── ui/                           # shadcn/ui design system primitives
│   │   ├── layout/                       # PublicLayout, DashboardLayout, BrandLogo
│   │   ├── auth/ProtectedRoute.tsx       # Role-aware route guards
│   │   └── internships/InternshipCard.tsx
│   ├── pages/
│   │   ├── public/                       # Landing, Explorer, Detail, Verify, Pricing, Mentor, Legal
│   │   ├── auth/                         # Login, Register, Forgot Password, Verify Email
│   │   ├── student/                      # Dashboard, Profile, Applications, Internships, Workspace, Certs
│   │   ├── mentor/                       # Dashboard, Submission Reviews, Assigned Students
│   │   └── admin/                        # Analytics, Internships/Tasks, Applications, Mentors, Completions, Users, Content, Audit Logs
│   └── test/workflow-rules.test.ts       # Vitest unit tests for business & security rules
├── .env.example
└── package.json
```

---

## Local Development Setup

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
Fill in your Supabase project credentials:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`
- `VITE_APP_URL` (e.g., `http://localhost:5173`)
- Optional: `VITE_TURNSTILE_SITE_KEY`, `VITE_BRAND_NAME`

> **Security:** Never expose `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, or `RAZORPAY_*` secrets in `.env` or any `VITE_*` variable. Configure those exclusively in Supabase Edge Function secrets.

### 3. Apply Database Migrations & Seed Data
Using the Supabase CLI (or by running the SQL files in the Supabase SQL Editor in order):

```bash
supabase link --project-ref <your-project-ref>
supabase db push
```
To load the clearly marked sample internships, categories, skills, and default freemium settings, execute `supabase/seed.sql` in the Supabase SQL Editor.

### 4. Deploy Supabase Edge Functions
```bash
supabase functions deploy issue-certificate
supabase functions deploy revoke-certificate
supabase functions deploy admin-manage-role
supabase functions deploy verify-turnstile
supabase functions deploy razorpay-webhook
```

Optional Edge Function secrets (only if enabling Resend emails or Turnstile):
```bash
supabase secrets set RESEND_API_KEY=re_xxx RESEND_FROM_EMAIL=noreply@yourdomain.com
supabase secrets set TURNSTILE_SECRET_KEY=xxx
```

### 5. Create the First Admin Account Securely
Public registration **always** assigns the `student` role via the `handle_new_user()` database trigger. To bootstrap your first administrator:

1. Register a normal account through `/auth/register` (or create a user in Supabase Auth Dashboard).
2. Run the following SQL once in the **Supabase SQL Editor** (service-role context):
   ```sql
   UPDATE public.profiles
   SET role = 'admin'
   WHERE email = 'your-admin-email@example.com';
   ```
3. Sign out and sign back in. You can now access `/admin` and promote additional mentors or admins securely from **Admin → Users & Entitlements**.

### 6. Run Locally
```bash
npm run dev
```

---

## Testing & Verification

Run automated unit tests and TypeScript / production build checks:
```bash
npm test
npm run build
```

### End-to-End Verification Checklist
1. Register a student at `/auth/register` and complete `/student/profile` (including private PDF resume upload).
2. Browse `/internships`, open a program, and submit an application.
3. Log in as Admin (`/admin/applications`), accept the application (auto-creates enrollment).
4. Promote a mentor in `/admin/users` and assign them in `/admin/mentors`.
5. Log in as Student, open `/student/workspace/:enrollmentId`, and submit mandatory tasks + final project.
6. Log in as Mentor (`/mentor/reviews`), score using the rubric, request changes or approve, then recommend completion in `/mentor/students`.
7. Log in as Admin (`/admin/completions`), click **Approve & Issue** to run `issue-certificate`.
8. Log in as Student (`/student/certificates`), click **Download PDF**, and scan or open `/verify/:verificationId`.
9. As Admin (`/admin/completions`), revoke the certificate with a reason and confirm `/verify/:verificationId` immediately displays **Revoked**.

---

## Deployment to Cloudflare Pages

1. Connect your Git repository to **Cloudflare Pages**.
2. Set build configuration:
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
3. Add environment variables in Cloudflare Pages (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_APP_URL`).
4. `public/_redirects` is already included so client-side routes (`/verify/:id`, `/student/*`, etc.) resolve cleanly.
5. In Supabase Dashboard → **Authentication → URL Configuration**, add your Cloudflare Pages URL to **Site URL** and **Redirect URLs**.

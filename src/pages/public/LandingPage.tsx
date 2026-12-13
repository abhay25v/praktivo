import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  ClipboardCheck,
  Code2,
  FileCheck2,
  Layers,
  QrCode,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { InternshipCard } from '@/components/internships/InternshipCard';
import {
  fetchFreemiumConfig,
  fetchPublishedInternships,
  fetchPublishedTestimonials,
} from '@/services/api';
import { BRAND } from '@/config/brand';

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Discover & Apply',
    description:
      'Complete your student profile, explore structured free or premium internship tracks, and submit your application.',
    icon: Layers,
  },
  {
    step: '02',
    title: 'Build Practical Projects',
    description:
      'Work through weekly learning modules, submit real code or deliverables, and iterate on structured tasks.',
    icon: Code2,
  },
  {
    step: '03',
    title: 'Receive Mentor Evaluations',
    description:
      'Assigned mentors review your work against transparent rubrics, request improvements, and approve completed milestones.',
    icon: ClipboardCheck,
  },
  {
    step: '04',
    title: 'Earn Verified Certificates',
    description:
      'Once all criteria are met and approved, download a PDF certificate with a QR code linked to public verification.',
    icon: Award,
  },
];

const BENEFITS = [
  {
    title: 'Structured Weekly Curriculum',
    description:
      'Every program breaks complex real-world workflows into clear weekly modules, deliverables, and evaluation rubrics.',
    icon: FileCheck2,
  },
  {
    title: 'Genuine Mentor Review Loops',
    description:
      'Submissions go through real review states — Approved or Changes Requested — so you learn from actionable feedback.',
    icon: Users,
  },
  {
    title: 'Merit-Only Verifiable Credentials',
    description:
      'Certificates are never sold or auto-issued on registration. Every credential can be independently verified by QR code.',
    icon: ShieldCheck,
  },
];

const FAQ_ITEMS = [
  {
    q: 'How do I earn a completion certificate?',
    a: `Certificates are issued by ${BRAND.issuerName} only after you satisfy all configured completion requirements for your enrolled internship—including mandatory task approvals, final project submission, mentor recommendation, and final admin approval. Registration or payment alone never generates a certificate.`,
  },
  {
    q: 'Are free internships eligible for certificates?',
    a: 'Yes. Completing an eligible free internship and passing all evaluations earns a downloadable PDF completion certificate at no additional certificate purchase fee.',
  },
  {
    q: 'How can recruiters or institutions verify a certificate?',
    a: 'Every issued certificate includes a unique verification ID and embedded QR code pointing to /verify/<verification-id>. Anyone can check the holder name, program title, issuer, completion date, and current validity status (Valid or Revoked).',
  },
  {
    q: 'How does the Premium plan work right now?',
    a: 'Free internships are open to all registered students. Premium cohorts offer advanced project tracks and expanded mentor support. Direct online checkout is intentionally disabled in the current release while payment gateway integration is finalized.',
  },
  {
    q: 'Does InternBridge claim employer or university accreditation?',
    a: `No. All certificates clearly identify ${BRAND.issuerName} as the issuing platform for structured virtual internship completion.`,
  },
];

export function LandingPage() {
  const [verifyInput, setVerifyInput] = useState('');
  const navigate = useNavigate();

  const { data: featured = [] } = useQuery({
    queryKey: ['internships', 'featured'],
    queryFn: () => fetchPublishedInternships({ featuredOnly: true }),
  });

  const { data: freemium } = useQuery({
    queryKey: ['platform_settings', 'freemium'],
    queryFn: fetchFreemiumConfig,
  });

  const { data: testimonials = [] } = useQuery({
    queryKey: ['testimonials', 'published'],
    queryFn: fetchPublishedTestimonials,
  });

  const handleVerifySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = verifyInput.trim();
    if (!cleaned) return;
    navigate(`/verify/${encodeURIComponent(cleaned)}`);
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="surface-grid border-b border-border bg-card">
        <div className="container py-16 md:py-24">
          <div className="mx-auto max-w-3xl text-center">
            <Badge variant="default" className="mb-4 px-3 py-1">
              <Sparkles className="h-3.5 w-3.5" />
              Project-Based Virtual Internships
            </Badge>
            <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-5xl sm:leading-[1.12]">
              Build practical engineering &amp; product skills through mentor-evaluated internships
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              {BRAND.name} connects students with structured, milestone-driven virtual internships.
              Complete real deliverables, iterate with mentor feedback, and earn verifiable
              completion certificates.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Button asChild size="lg" className="w-full sm:w-auto">
                <Link to="/internships">
                  Explore Internships
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="w-full sm:w-auto">
                <Link to="/become-mentor">Become a Mentor</Link>
              </Button>
            </div>
            <p className="mt-5 text-xs text-muted-foreground">
              Free tracks available &middot; Merit-based certificates only &middot; Public QR
              verification
            </p>
          </div>
        </div>
      </section>

      {/* Featured Internships */}
      <section className="container py-16">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              Structured Programs
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-foreground">
              Featured Virtual Internships
            </h2>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Hands-on curricula with weekly modules, graded rubrics, and capstone deliverables.
            </p>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link to="/internships">
              View All Programs
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>

        {featured.length > 0 ? (
          <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {featured.slice(0, 6).map((internship) => (
              <InternshipCard key={internship.id} internship={internship} />
            ))}
          </div>
        ) : (
          <Card className="mt-8 border-dashed">
            <CardContent className="flex flex-col items-center justify-center py-12 text-center">
              <p className="text-sm font-medium text-foreground">
                Published internships will appear here once your Supabase database is connected and
                seeded.
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Run the migrations and <code>supabase/seed.sql</code> to load the sample catalog.
              </p>
              <Button asChild variant="outline" size="sm" className="mt-4">
                <Link to="/internships">Open Internship Explorer</Link>
              </Button>
            </CardContent>
          </Card>
        )}
      </section>

      {/* How It Works */}
      <section className="border-y border-border bg-card py-16">
        <div className="container">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              End-to-End Lifecycle
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight">How {BRAND.name} Works</h2>
            <p className="mt-1.5 text-sm text-muted-foreground">
              A clear, accountable workflow from application to verified credential.
            </p>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {HOW_IT_WORKS.map((item) => {
              const Icon = item.icon;
              return (
                <Card key={item.step} className="bg-background/60">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className="font-mono text-xs font-semibold text-muted-foreground">
                        {item.step}
                      </span>
                    </div>
                    <CardTitle className="pt-3">{item.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {item.description}
                    </p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* Benefits for Students */}
      <section className="container py-16">
        <div className="grid gap-8 lg:grid-cols-3">
          {BENEFITS.map((benefit) => {
            const Icon = benefit.icon;
            return (
              <div key={benefit.title} className="flex gap-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-primary shadow-subtle">
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-foreground">{benefit.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                    {benefit.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Free vs Premium Comparison */}
      <section className="border-y border-border bg-card py-16">
        <div className="container">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              Transparent Freemium Model
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight">Free vs Premium Programs</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Start with free project-based internships. Certificates earned from completing
              eligible internships never require an extra certificate fee.
            </p>
          </div>

          <div className="mx-auto mt-10 grid max-w-4xl gap-6 md:grid-cols-2">
            <Card>
              <CardHeader>
                <Badge variant="success" className="w-fit">
                  Free Plan
                </Badge>
                <CardTitle className="pt-2 text-xl">Student Standard</CardTitle>
                <CardDescription>
                  Everything you need to complete free internships and earn verified certificates.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <ul className="space-y-2.5 text-sm">
                  {(freemium?.free_features || []).map((feat) => (
                    <li key={feat} className="flex items-start gap-2.5">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
                <Button asChild variant="outline" className="w-full">
                  <Link to="/auth/register">Start Free</Link>
                </Button>
              </CardContent>
            </Card>

            <Card className="border-primary/40 shadow-elevated">
              <CardHeader>
                <Badge variant="premium" className="w-fit">
                  Premium Cohorts
                </Badge>
                <CardTitle className="pt-2 text-xl">Advanced Tracks &amp; Reviews</CardTitle>
                <CardDescription>
                  For students seeking advanced cohort projects, deeper reviews, and career support.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <ul className="space-y-2.5 text-sm">
                  {(freemium?.premium_features || []).map((feat) => (
                    <li key={feat} className="flex items-start gap-2.5">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
                <Button asChild className="w-full">
                  <Link to="/pricing">View Plan Details</Link>
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Public Certificate Verification Widget */}
      <section className="container py-16">
        <Card className="overflow-hidden border-primary/20 bg-gradient-to-br from-card via-card to-accent/40">
          <CardContent className="grid items-center gap-8 p-6 md:grid-cols-12 md:p-10">
            <div className="md:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
                <QrCode className="h-3.5 w-3.5" />
                Instant Public Verification
              </div>
              <h2 className="mt-3 text-2xl font-bold tracking-tight">
                Verify an {BRAND.name} Certificate
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Every certificate issued on {BRAND.name} carries a unique ID and scannable QR code.
                Enter a Certificate ID below to confirm authenticity, completion date, and current
                status without exposing private student data.
              </p>
            </div>
            <div className="md:col-span-5">
              <form onSubmit={handleVerifySubmit} className="space-y-3">
                <label htmlFor="landing-verify-id" className="block text-xs font-medium">
                  Certificate or Verification ID
                </label>
                <div className="flex gap-2">
                  <Input
                    id="landing-verify-id"
                    name="verificationId"
                    value={verifyInput}
                    onChange={(e) => setVerifyInput(e.target.value)}
                    placeholder="e.g. IB-2026-A1B2C3D4E5F6"
                    autoCorrect="off"
                    autoCapitalize="characters"
                    spellCheck={false}
                    className="font-mono text-sm"
                  />
                  <Button type="submit">Verify</Button>
                </div>
              </form>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Genuine Admin-Entered Testimonials (only rendered if real entries exist) */}
      {testimonials.length > 0 && (
        <section className="border-t border-border bg-card py-16">
          <div className="container">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                Verified Learners
              </p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight">Student Experiences</h2>
            </div>
            <div className="mt-8 grid gap-6 md:grid-cols-3">
              {testimonials.map((t) => (
                <Card key={t.id}>
                  <CardContent className="pt-6">
                    <p className="text-sm leading-relaxed text-foreground">&ldquo;{t.quote}&rdquo;</p>
                    <div className="mt-4 border-t border-border pt-3">
                      <div className="text-sm font-semibold">{t.author_name}</div>
                      <div className="text-xs text-muted-foreground">
                        {t.author_role}
                        {t.internship_title ? ` · ${t.internship_title}` : ''}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* FAQ */}
      <section className="border-t border-border bg-background py-16">
        <div className="container max-w-3xl">
          <div className="text-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">FAQ</p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight">Frequently Asked Questions</h2>
          </div>

          <Card className="mt-8">
            <CardContent className="px-6 py-2">
              <Accordion type="single" collapsible>
                {FAQ_ITEMS.map((item, idx) => (
                  <AccordionItem key={idx} value={`faq-${idx}`}>
                    <AccordionTrigger>{item.q}</AccordionTrigger>
                    <AccordionContent>{item.a}</AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </CardContent>
          </Card>
        </div>
      </section>
    </div>
  );
}

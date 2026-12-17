import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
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
  FadeInUp,
  MagneticWrap,
  ScrollProgressBar,
  SpotlightCard,
  StaggerContainer,
  StaggerItem,
} from '@/components/motion/MotionPrimitives';
import { HeroMeshCanvas } from '@/components/motion/HeroMeshCanvas';
import { HeroWorkspacePreview } from '@/components/motion/HeroWorkspacePreview';
import { InteractiveCertificateCard } from '@/components/motion/InteractiveCertificateCard';
import {
  fetchFreemiumConfig,
  fetchPublishedInternships,
  fetchPublishedTestimonials,
} from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { BRAND } from '@/config/brand';

const SKILL_TICKER = [
  'React & TypeScript',
  'PostgreSQL & SQL',
  'REST API Architecture',
  'Design Systems & UI/UX',
  'Automated Testing',
  'Data Analytics',
  'Python ETL Pipelines',
  'Git & Code Reviews',
  'Accessibility (WCAG)',
  'Full-Stack SaaS',
];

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
  const { user, profile, isLoading } = useAuth();

  const { data: featured = [] } = useQuery({
    queryKey: ['internships', 'featured'],
    queryFn: () => fetchPublishedInternships({ featuredOnly: true }),
    enabled: !user,
  });

  const { data: freemium } = useQuery({
    queryKey: ['platform_settings', 'freemium'],
    queryFn: fetchFreemiumConfig,
    enabled: !user,
  });

  const { data: testimonials = [] } = useQuery({
    queryKey: ['testimonials', 'published'],
    queryFn: fetchPublishedTestimonials,
    enabled: !user,
  });

  // Logged-in users go straight to their role dashboard instead of the public marketing page
  if (!isLoading && user && profile) {
    const target =
      profile.role === 'admin'
        ? '/admin'
        : profile.role === 'mentor'
          ? '/mentor'
          : '/student';
    return <Navigate to={target} replace />;
  }

  const handleVerifySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = verifyInput.trim();
    if (!cleaned) return;
    navigate(`/verify/${encodeURIComponent(cleaned)}`);
  };

  return (
    <div className="overflow-x-clip">
      <ScrollProgressBar />

      {/* Interactive Constellation + 3D Showcase Hero */}
      <section className="surface-grid relative overflow-hidden border-b border-border bg-card">
        <HeroMeshCanvas />

        <div className="container relative z-10 py-16 md:py-24">
          <div className="mx-auto max-w-3xl text-center">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            >
              <Badge
                variant="outline"
                className="mb-5 border-border bg-card/90 px-3.5 py-1 text-foreground shadow-subtle backdrop-blur"
              >
                <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-success" />
                Project-Based Virtual Internships
              </Badge>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
              className="text-3xl font-bold tracking-tight text-foreground sm:text-5xl sm:leading-[1.1]"
            >
              Build practical skills through{' '}
              <span className="bg-gradient-to-r from-primary via-indigo-500 to-teal-600 bg-clip-text text-transparent">
                mentor-evaluated
              </span>{' '}
              virtual internships
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
              className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg"
            >
              {BRAND.name} connects students with structured, milestone-driven virtual internships.
              Complete real deliverables, iterate with rubric feedback, and earn verifiable
              completion certificates.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.18, ease: [0.22, 1, 0.36, 1] }}
              className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row"
            >
              <MagneticWrap>
                <Button asChild size="lg" className="btn-shimmer group w-full shadow-elevated sm:w-auto">
                  <Link to="/internships">
                    Explore Internships
                    <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                  </Link>
                </Button>
              </MagneticWrap>
              <Button asChild variant="outline" size="lg" className="w-full bg-card/85 backdrop-blur sm:w-auto">
                <Link to="/become-mentor">Become a Mentor</Link>
              </Button>
            </motion.div>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.28 }}
              className="mt-5 text-xs text-muted-foreground"
            >
              Free tracks available &middot; Merit-based certificates only &middot; Public QR
              verification
            </motion.p>
          </div>

          {/* 3D Tilt Interactive Product Showcase (Student / Mentor / QR Tabs) */}
          <HeroWorkspacePreview />
        </div>
      </section>

      {/* Smooth Infinite Skills & Tracks Ticker */}
      <section
        aria-label="Core internship skills"
        className="overflow-hidden border-b border-border bg-muted/30 py-3.5"
      >
        <div className="animate-marquee flex items-center gap-3">
          {[...SKILL_TICKER, ...SKILL_TICKER].map((item, idx) => (
            <span
              key={idx}
              className="inline-flex shrink-0 items-center gap-2 rounded-full border border-border bg-card px-3.5 py-1 text-xs font-medium text-muted-foreground shadow-subtle"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-primary/70" />
              {item}
            </span>
          ))}
        </div>
      </section>

      {/* Featured Internships */}
      <section className="container py-16 md:py-20">
        <FadeInUp>
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                Structured Programs
              </p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                Featured Virtual Internships
              </h2>
              <p className="mt-1.5 text-sm text-muted-foreground">
                Hands-on curricula with weekly modules, graded rubrics, and capstone deliverables.
              </p>
            </div>
            <Button asChild variant="outline" size="sm" className="group">
              <Link to="/internships">
                View All Programs
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </Button>
          </div>
        </FadeInUp>

        {featured.length > 0 ? (
          <StaggerContainer className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {featured.slice(0, 6).map((internship) => (
              <StaggerItem key={internship.id} className="h-full">
                <InternshipCard internship={internship} />
              </StaggerItem>
            ))}
          </StaggerContainer>
        ) : (
          <Card className="mt-8 border-dashed">
            <CardContent className="flex flex-col items-center justify-center py-12 text-center">
              <p className="text-sm font-medium text-foreground">
                Published internships will appear here once your Supabase database is connected and
                seeded.
              </p>
              <Button asChild variant="outline" size="sm" className="mt-4">
                <Link to="/internships">Open Internship Explorer</Link>
              </Button>
            </CardContent>
          </Card>
        )}
      </section>

      {/* How It Works — With Animated Connecting Beam */}
      <section className="border-y border-border bg-card py-16 md:py-20">
        <div className="container">
          <FadeInUp>
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                End-to-End Lifecycle
              </p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
                How {BRAND.name} Works
              </h2>
              <p className="mt-1.5 text-sm text-muted-foreground">
                A clear, accountable workflow from application to verified credential.
              </p>
            </div>
          </FadeInUp>

          <div className="relative mt-12">
            {/* Animated horizontal SVG beam connecting the 4 steps on desktop */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-[12%] right-[12%] top-11 hidden h-0.5 overflow-hidden bg-border lg:block"
            >
              <motion.div
                initial={{ scaleX: 0 }}
                whileInView={{ scaleX: 1 }}
                viewport={{ once: true, amount: 0.4 }}
                transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
                className="h-full origin-left bg-gradient-to-r from-indigo-500 via-primary to-teal-500"
              />
            </div>

            <StaggerContainer className="relative z-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {HOW_IT_WORKS.map((item) => {
                const Icon = item.icon;
                return (
                  <StaggerItem key={item.step}>
                    <SpotlightCard className="h-full bg-background/70">
                      <CardHeader>
                        <div className="flex items-center justify-between">
                          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary ring-4 ring-card">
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
                    </SpotlightCard>
                  </StaggerItem>
                );
              })}
            </StaggerContainer>
          </div>
        </div>
      </section>

      {/* Benefits for Students */}
      <section className="container py-16 md:py-20">
        <StaggerContainer className="grid gap-6 lg:grid-cols-3">
          {BENEFITS.map((benefit) => {
            const Icon = benefit.icon;
            return (
              <StaggerItem key={benefit.title}>
                <SpotlightCard className="h-full p-6">
                  <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-border bg-primary/5 text-primary">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-foreground">{benefit.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {benefit.description}
                  </p>
                </SpotlightCard>
              </StaggerItem>
            );
          })}
        </StaggerContainer>
      </section>

      {/* Free vs Premium Comparison (with Rotating Beam Border on Premium) */}
      <section className="border-y border-border bg-card py-16 md:py-20">
        <div className="container">
          <FadeInUp>
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                Transparent Freemium Model
              </p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
                Free vs Premium Programs
              </h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Start with free project-based internships. Certificates earned from completing
                eligible internships never require an extra certificate fee.
              </p>
            </div>
          </FadeInUp>

          <StaggerContainer className="mx-auto mt-10 grid max-w-4xl gap-6 md:grid-cols-2">
            <StaggerItem>
              <SpotlightCard className="h-full">
                <CardHeader>
                  <Badge variant="success" className="w-fit">
                    Free Plan
                  </Badge>
                  <CardTitle className="pt-2 text-xl">Student Standard</CardTitle>
                  <CardDescription>
                    Everything you need to complete free internships and earn verified certificates.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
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
              </SpotlightCard>
            </StaggerItem>

            <StaggerItem>
              <div className="premium-beam-wrap h-full shadow-elevated">
                <div className="relative z-10 flex h-full flex-col rounded-[0.75rem] bg-card">
                  <CardHeader>
                    <Badge variant="premium" className="w-fit">
                      Premium Cohorts
                    </Badge>
                    <CardTitle className="pt-2 text-xl">Advanced Tracks &amp; Reviews</CardTitle>
                    <CardDescription>
                      For students seeking advanced cohort projects, deeper reviews, and career
                      support.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="flex flex-1 flex-col justify-between space-y-5">
                    <ul className="space-y-2.5 text-sm">
                      {(freemium?.premium_features || []).map((feat) => (
                        <li key={feat} className="flex items-start gap-2.5">
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                    <Button asChild className="btn-shimmer w-full">
                      <Link to="/pricing">View Plan Details</Link>
                    </Button>
                  </CardContent>
                </div>
              </div>
            </StaggerItem>
          </StaggerContainer>
        </div>
      </section>

      {/* Public Certificate Verification Showcase + 3D Holographic Card */}
      <section className="container py-16 md:py-24">
        <FadeInUp>
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="space-y-5 lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
                <QrCode className="h-3.5 w-3.5" />
                Instant Public Verification
              </div>
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                Verify an {BRAND.name} Certificate
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Move your cursor over the credential preview to see how every {BRAND.name}{' '}
                certificate pairs tamper-evident verification IDs with a scannable QR code. Enter
                any Certificate ID below to check authenticity without exposing private student
                data.
              </p>

              <form onSubmit={handleVerifySubmit} className="space-y-2.5 pt-1">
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
                    className="bg-card font-mono text-sm"
                  />
                  <Button type="submit" className="btn-shimmer">
                    Verify
                  </Button>
                </div>
              </form>
            </div>

            <div className="lg:col-span-6">
              <InteractiveCertificateCard />
            </div>
          </div>
        </FadeInUp>
      </section>

      {/* Genuine Admin-Entered Testimonials (only rendered if real entries exist) */}
      {testimonials.length > 0 && (
        <section className="border-t border-border bg-card py-16">
          <div className="container">
            <FadeInUp>
              <div className="max-w-2xl">
                <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                  Verified Learners
                </p>
                <h2 className="mt-1 text-2xl font-bold tracking-tight">Student Experiences</h2>
              </div>
            </FadeInUp>
            <StaggerContainer className="mt-8 grid gap-6 md:grid-cols-3">
              {testimonials.map((t) => (
                <StaggerItem key={t.id}>
                  <SpotlightCard className="h-full">
                    <CardContent className="pt-6">
                      <p className="text-sm leading-relaxed text-foreground">
                        &ldquo;{t.quote}&rdquo;
                      </p>
                      <div className="mt-4 border-t border-border pt-3">
                        <div className="text-sm font-semibold">{t.author_name}</div>
                        <div className="text-xs text-muted-foreground">
                          {t.author_role}
                          {t.internship_title ? ` · ${t.internship_title}` : ''}
                        </div>
                      </div>
                    </CardContent>
                  </SpotlightCard>
                </StaggerItem>
              ))}
            </StaggerContainer>
          </div>
        </section>
      )}

      {/* FAQ */}
      <section className="border-t border-border bg-background py-16 md:py-20">
        <div className="container max-w-3xl">
          <FadeInUp>
            <div className="text-center">
              <p className="text-xs font-semibold uppercase tracking-wider text-primary">FAQ</p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
                Frequently Asked Questions
              </h2>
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
          </FadeInUp>
        </div>
      </section>
    </div>
  );
}

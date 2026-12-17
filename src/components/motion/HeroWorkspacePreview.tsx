import React, { useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useSpring,
  useTransform,
} from 'framer-motion';
import {
  Award,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileCode2,
  GraduationCap,
  QrCode,
  ShieldCheck,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { BRAND } from '@/config/brand';

type PreviewTab = 'student' | 'mentor' | 'verify';

const TABS: Array<{ id: PreviewTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'student', label: 'Student Workspace', icon: GraduationCap },
  { id: 'mentor', label: 'Mentor Rubric', icon: ClipboardCheck },
  { id: 'verify', label: 'QR Verification', icon: QrCode },
];

const PREVIEW_TASKS = [
  {
    title: 'Task 1: Accessible Component Library',
    status: 'Approved',
    score: '94 / 100',
    badgeClass: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    done: true,
  },
  {
    title: 'Task 2: Validated Multi-Step Form & Table',
    status: 'Approved',
    score: '89 / 100',
    badgeClass: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    done: true,
  },
  {
    title: 'Final Project: Production Task Tracker',
    status: 'Under Mentor Review',
    score: 'Rubric Active',
    badgeClass: 'border-amber-200 bg-amber-50 text-amber-800',
    done: false,
  },
];

const RUBRIC_ROWS = [
  { label: 'Correctness & Functionality', score: 38, max: 40, pct: 95 },
  { label: 'Code Quality & TypeScript Safety', score: 28, max: 30, pct: 93 },
  { label: 'Accessibility & Documentation', score: 28, max: 30, pct: 93 },
];

export function HeroWorkspacePreview() {
  const [activeTab, setActiveTab] = useState<PreviewTab>('student');
  const frameRef = useRef<HTMLDivElement>(null);

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const rotateX = useSpring(useTransform(mouseY, [-0.5, 0.5], [4.5, -4.5]), {
    stiffness: 180,
    damping: 22,
  });
  const rotateY = useSpring(useTransform(mouseX, [-0.5, 0.5], [-5.5, 5.5]), {
    stiffness: 180,
    damping: 22,
  });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!frameRef.current) return;
    const rect = frameRef.current.getBoundingClientRect();
    mouseX.set((e.clientX - rect.left) / rect.width - 0.5);
    mouseY.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const handleMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 32, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.75, delay: 0.24, ease: [0.22, 1, 0.36, 1] }}
      style={{ perspective: 1300 }}
      className="relative mx-auto mt-12 max-w-4xl"
    >
      {/* Ambient indigo-teal halo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-5 rounded-3xl bg-gradient-to-tr from-indigo-500/18 via-sky-400/10 to-teal-400/18 blur-2xl"
      />

      {/* Interactive 3D Tilting SaaS Window */}
      <motion.div
        ref={frameRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={{ rotateX, rotateY, transformStyle: 'preserve-3d' }}
        className="relative overflow-hidden rounded-2xl border border-indigo-200/70 bg-card/95 shadow-2xl backdrop-blur"
      >
        {/* Browser Chrome + Interactive Role Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-muted/50 px-4 py-2.5">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-400/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
          </div>

          {/* Animated Shared-Element Pill Tabs */}
          <div
            role="tablist"
            aria-label="Interactive platform preview"
            className="flex items-center gap-1 rounded-lg border border-border bg-card p-1 shadow-subtle"
          >
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const selected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                    selected ? 'text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {selected && (
                    <motion.span
                      layoutId="hero-preview-pill"
                      transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                      className="absolute inset-0 rounded-md bg-primary shadow-subtle"
                    />
                  )}
                  <Icon className="relative z-10 h-3.5 w-3.5" />
                  <span className="relative z-10 hidden sm:inline">{tab.label}</span>
                </button>
              );
            })}
          </div>

          <Badge variant="success" className="hidden text-[10px] sm:inline-flex">
            Interactive Demo
          </Badge>
        </div>

        {/* Dynamic Tab Content */}
        <div className="min-h-[290px] p-5 text-left md:p-6">
          <AnimatePresence mode="wait">
            {activeTab === 'student' && (
              <motion.div
                key="student"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.25 }}
                className="grid gap-5 md:grid-cols-12"
              >
                <div className="space-y-4 md:col-span-7">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-medium text-primary">Active Virtual Internship</p>
                      <h3 className="text-sm font-semibold text-foreground sm:text-base">
                        Frontend Web Engineering Track
                      </h3>
                    </div>
                    <span className="font-mono text-xs font-semibold text-foreground">67%</span>
                  </div>

                  <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
                    <motion.div
                      initial={{ width: '0%' }}
                      animate={{ width: '67%' }}
                      transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                      className="h-full rounded-full bg-gradient-to-r from-primary via-indigo-500 to-teal-500"
                    />
                  </div>

                  <div className="space-y-2.5">
                    {PREVIEW_TASKS.map((task, idx) => (
                      <motion.div
                        key={task.title}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.35, delay: idx * 0.08 }}
                        className="flex items-center justify-between gap-3 rounded-lg border border-border bg-background/70 px-3.5 py-2.5"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          {task.done ? (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />
                          ) : (
                            <Clock className="h-4 w-4 shrink-0 text-amber-600" />
                          )}
                          <div className="min-w-0">
                            <p className="truncate text-xs font-medium text-foreground">
                              {task.title}
                            </p>
                            <p className="text-[11px] text-muted-foreground">{task.score}</p>
                          </div>
                        </div>
                        <span
                          className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-medium ${task.badgeClass}`}
                        >
                          {task.status}
                        </span>
                      </motion.div>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-muted/25 p-4 md:col-span-5">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
                        <FileCode2 className="h-3.5 w-3.5 text-primary" />
                        Latest Mentor Feedback
                      </span>
                      <span className="font-mono text-[11px] font-semibold text-success">
                        94/100
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      &ldquo;Clean TypeScript interfaces and strong keyboard accessibility on form
                      validation. Ready for final capstone review.&rdquo;
                    </p>
                  </div>

                  <div className="rounded-lg border border-indigo-200/80 bg-card p-3.5 shadow-subtle">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="flex h-8 w-8 items-center justify-center rounded-md bg-primary/10 text-primary">
                          <Award className="h-4 w-4" />
                        </span>
                        <div>
                          <div className="text-xs font-semibold text-foreground">
                            Completion Gate
                          </div>
                          <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
                            <ShieldCheck className="h-3 w-3 text-success" />
                            1 final task remaining
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab('verify')}
                        className="rounded-md bg-accent px-2 py-1 text-[10px] font-semibold text-primary hover:bg-primary/15"
                      >
                        Preview QR &rarr;
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'mentor' && (
              <motion.div
                key="mentor"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.25 }}
                className="grid gap-5 md:grid-cols-12"
              >
                <div className="space-y-4 md:col-span-7">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-medium text-primary">Structured Rubric Grading</p>
                      <h3 className="text-sm font-semibold sm:text-base">
                        Task 1: Accessible Component Library
                      </h3>
                    </div>
                    <Badge variant="success">94 / 100</Badge>
                  </div>

                  <div className="space-y-3">
                    {RUBRIC_ROWS.map((row, idx) => (
                      <div key={row.label} className="space-y-1.5">
                        <div className="flex justify-between text-xs">
                          <span className="font-medium text-foreground">{row.label}</span>
                          <span className="font-mono text-muted-foreground">
                            {row.score} / {row.max}
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
                          <motion.div
                            initial={{ width: '0%' }}
                            animate={{ width: `${row.pct}%` }}
                            transition={{ duration: 0.7, delay: idx * 0.1, ease: [0.22, 1, 0.36, 1] }}
                            className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-teal-500"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col justify-between rounded-xl border border-border bg-muted/25 p-4 md:col-span-5">
                  <div className="space-y-2">
                    <span className="text-xs font-semibold text-foreground">
                      Scoped Mentor Permissions
                    </span>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      Mentors only access students explicitly assigned to them via PostgreSQL Row
                      Level Security. Mentors score rubrics, request changes, and recommend
                      completion—while Admins give final certificate sign-off.
                    </p>
                  </div>
                  <div className="mt-4 flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-xs font-medium text-emerald-800">
                    <span>Mentor Recommendation</span>
                    <CheckCircle2 className="h-4 w-4 text-success" />
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'verify' && (
              <motion.div
                key="verify"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.25 }}
                className="grid items-center gap-5 md:grid-cols-12"
              >
                <div className="space-y-3 md:col-span-7">
                  <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Public Registry Verification
                  </div>
                  <h3 className="text-base font-bold text-foreground">
                    Tamper-Evident PDF + QR Credentials
                  </h3>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    Every approved student receives a downloadable PDF certificate signed by{' '}
                    {BRAND.issuerName} with a unique QR code pointing to{' '}
                    <code className="rounded bg-muted px-1 py-0.5 font-mono text-[11px]">
                      /verify/:id
                    </code>
                    . If an admin ever revokes a certificate, the public verification page updates
                    instantly.
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1 text-[11px] text-muted-foreground">
                    <span className="rounded-md border border-border bg-muted/40 px-2.5 py-1">
                      Holder Name
                    </span>
                    <span className="rounded-md border border-border bg-muted/40 px-2.5 py-1">
                      Program Title
                    </span>
                    <span className="rounded-md border border-border bg-muted/40 px-2.5 py-1">
                      Valid / Revoked
                    </span>
                    <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-emerald-700">
                      Zero PII Exposed
                    </span>
                  </div>
                </div>

                <div className="flex flex-col items-center justify-center rounded-xl border border-border bg-muted/25 p-5 text-center text-foreground md:col-span-5">
                  <div className="rounded-xl border border-border bg-white p-3 text-foreground shadow-subtle">
                    <QrCode className="h-16 w-16" />
                  </div>
                  <div className="mt-3 font-mono text-xs font-semibold text-primary">
                    IB-2026-9F4A2C8E1B
                  </div>
                  <div className="mt-1 inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                    Verified Valid &middot; {BRAND.issuerName}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </motion.div>
  );
}

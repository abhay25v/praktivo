import { motion } from 'framer-motion';
import { Award, CheckCircle2, Clock, FileCode2, QrCode, ShieldCheck } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { BRAND } from '@/config/brand';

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

export function HeroWorkspacePreview() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 28, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.7, delay: 0.22, ease: [0.22, 1, 0.36, 1] }}
      className="relative mx-auto mt-12 max-w-4xl"
    >
      {/* Ambient soft glow behind browser window */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-4 rounded-2xl bg-gradient-to-tr from-indigo-500/10 via-sky-400/5 to-teal-400/10 blur-2xl"
      />

      {/* SaaS Browser Frame */}
      <div className="relative overflow-hidden rounded-xl border border-border/90 bg-card shadow-elevated">
        {/* Window top bar */}
        <div className="flex items-center justify-between border-b border-border bg-muted/40 px-4 py-2.5">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
            <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
            <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
          </div>
          <div className="rounded-md border border-border bg-card px-3 py-0.5 font-mono text-[11px] text-muted-foreground">
            {BRAND.name.toLowerCase()}.app/student/workspace
          </div>
          <Badge variant="success" className="text-[10px]">
            Live Workspace
          </Badge>
        </div>

        {/* Workspace body */}
        <div className="grid gap-5 p-5 text-left md:grid-cols-12 md:p-6">
          {/* Left: Tasks & Progress */}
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

            {/* Animated Progress Bar */}
            <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
              <motion.div
                initial={{ width: '0%' }}
                animate={{ width: '67%' }}
                transition={{ duration: 1.1, delay: 0.45, ease: [0.22, 1, 0.36, 1] }}
                className="h-full rounded-full bg-gradient-to-r from-primary to-indigo-400"
              />
            </div>

            <div className="space-y-2.5">
              {PREVIEW_TASKS.map((task, idx) => (
                <motion.div
                  key={task.title}
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.45, delay: 0.4 + idx * 0.12 }}
                  className="flex items-center justify-between gap-3 rounded-lg border border-border bg-background/70 px-3.5 py-2.5"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    {task.done ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />
                    ) : (
                      <Clock className="h-4 w-4 shrink-0 text-amber-600" />
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium text-foreground">{task.title}</p>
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

          {/* Right: Mentor Rubric & Certificate Gate */}
          <div className="flex flex-col justify-between gap-4 rounded-lg border border-border bg-muted/25 p-4 md:col-span-5">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
                  <FileCode2 className="h-3.5 w-3.5 text-primary" />
                  Mentor Rubric Evaluation
                </span>
                <span className="font-mono text-[11px] text-success">Passed</span>
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                &ldquo;Clean TypeScript interfaces and strong keyboard accessibility on form
                validation. Ready for final capstone review.&rdquo;
              </p>
            </div>

            {/* Subtle floating verifiable credential card */}
            <motion.div
              animate={{ y: [0, -3, 0] }}
              transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
              className="rounded-lg border border-indigo-200/80 bg-card p-3.5 shadow-subtle"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-md bg-primary/10 text-primary">
                    <Award className="h-4 w-4" />
                  </span>
                  <div>
                    <div className="text-xs font-semibold text-foreground">
                      Verifiable Certificate
                    </div>
                    <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
                      <ShieldCheck className="h-3 w-3 text-success" />
                      Issued only on approval
                    </div>
                  </div>
                </div>
                <span className="flex h-8 w-8 items-center justify-center rounded-md border border-border bg-muted/40 text-foreground">
                  <QrCode className="h-4 w-4" />
                </span>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

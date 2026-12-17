import React, { useRef, useState } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { Award, CheckCircle2, QrCode, ShieldCheck } from 'lucide-react';
import { BRAND } from '@/config/brand';

/**
 * Interactive 3D tilt-reactive light editorial InternBridge Certificate preview.
 * Designed like a crisp physical credential on fine paper with subtle pearlescent light sheen.
 */
export function InteractiveCertificateCard() {
  const cardRef = useRef<HTMLDivElement>(null);
  const [glare, setGlare] = useState({ x: 50, y: 50, opacity: 0 });

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const rotateX = useSpring(useTransform(mouseY, [-0.5, 0.5], [9, -9]), {
    stiffness: 220,
    damping: 22,
  });
  const rotateY = useSpring(useTransform(mouseX, [-0.5, 0.5], [-11, 11]), {
    stiffness: 220,
    damping: 22,
  });

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    mouseX.set(px - 0.5);
    mouseY.set(py - 0.5);
    setGlare({ x: px * 100, y: py * 100, opacity: 1 });
  };

  const handleLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
    setGlare((prev) => ({ ...prev, opacity: 0 }));
  };

  return (
    <div style={{ perspective: 1100 }} className="w-full">
      <motion.div
        ref={cardRef}
        onMouseMove={handleMove}
        onMouseLeave={handleLeave}
        style={{ rotateX, rotateY, transformStyle: 'preserve-3d' }}
        className="relative overflow-hidden rounded-2xl border border-border bg-white p-6 text-foreground shadow-elevated"
      >
        {/* Top fine accent rule */}
        <div
          aria-hidden="true"
          className="absolute left-0 right-0 top-0 h-1.5 bg-gradient-to-r from-primary via-indigo-400 to-teal-500"
        />

        {/* Subtle cursor-following pearlescent light sheen */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          style={{
            opacity: glare.opacity,
            background: `radial-gradient(340px circle at ${glare.x}% ${glare.y}%, rgba(79, 70, 229, 0.08), rgba(13, 148, 136, 0.05) 45%, transparent 72%)`,
          }}
        />

        {/* Crisp double-line certificate inner frame */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-3 rounded-xl border border-border/80"
        />

        <div className="relative z-10 space-y-5 p-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-primary/20 bg-primary/5 text-primary">
                <Award className="h-4 w-4" />
              </span>
              <div>
                <div className="text-xs font-bold uppercase tracking-widest text-foreground">
                  {BRAND.issuerName}
                </div>
                <div className="text-[11px] text-muted-foreground">
                  Official Completion Credential
                </div>
              </div>
            </div>

            {/* Crisp emerald status indicator */}
            <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold text-emerald-700">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-60" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-600" />
              </span>
              VALID
            </div>
          </div>

          <div className="space-y-1 border-y border-border py-4">
            <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
              Certificate of Completion
            </p>
            <h3 className="text-lg font-bold tracking-tight text-foreground">
              Frontend Web Engineering Track
            </h3>
            <p className="text-xs text-muted-foreground">
              Verified project milestones &middot; Mentor rubric passed &middot; Admin approved
            </p>
          </div>

          <div className="flex items-end justify-between gap-4">
            <div className="space-y-1.5">
              <div className="font-mono text-xs font-semibold text-primary">
                IB-2026-9F4A2C8E1B
              </div>
              <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                <ShieldCheck className="h-3.5 w-3.5 text-success" />
                Zero private PII exposed publicly
              </div>
              <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                Instant revocation status sync
              </div>
            </div>

            <div className="flex flex-col items-center rounded-xl border border-border bg-muted/30 p-2.5 text-foreground shadow-subtle">
              <QrCode className="h-11 w-11" />
              <span className="mt-1 font-mono text-[8px] font-semibold uppercase tracking-wider text-muted-foreground">
                Scan QR
              </span>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

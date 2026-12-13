import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, Info, ShieldCheck } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { fetchFreemiumConfig } from '@/services/api';
import { BRAND } from '@/config/brand';

export function PricingPage() {
  const { data: config } = useQuery({
    queryKey: ['platform_settings', 'freemium'],
    queryFn: fetchFreemiumConfig,
  });

  const formatPrice = (amount: number | null | undefined, currency: string) => {
    if (amount == null) return 'Configurable';
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: currency || 'INR',
      maximumFractionDigits: 0,
    }).format(amount);
  };

  return (
    <div className="container max-w-5xl py-12">
      <div className="mx-auto max-w-2xl text-center">
        <Badge variant="default" className="mb-3">
          Freemium Architecture
        </Badge>
        <h1 className="text-3xl font-bold tracking-tight">Simple, Honest Plans</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Learn and earn completion certificates on free programs at zero cost. Upgrade to Premium
          cohorts when you want advanced tracks and deeper portfolio mentorship.
        </p>
      </div>

      {!config?.payments_enabled && (
        <div className="mx-auto mt-8 flex max-w-3xl items-start gap-3 rounded-lg border border-sky-200 bg-sky-50/70 p-4 text-sm text-sky-900">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-sky-700" />
          <div>
            <p className="font-semibold">Online checkout is currently disabled (v1 release)</p>
            <p className="mt-1 text-xs leading-relaxed">
              {config?.pricing_note ||
                'Premium access is currently granted by administrators while verified Razorpay webhook billing is being finalized. We never display fake checkout screens or sell certificates.'}
            </p>
          </div>
        </div>
      )}

      <div className="mt-10 grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <Badge variant="success" className="w-fit">
              Free Plan
            </Badge>
            <CardTitle className="pt-2 text-2xl">Free</CardTitle>
            <CardDescription>
              Full access to public free virtual internships and merit-based certificates.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <ul className="space-y-3 text-sm">
              {(config?.free_features || []).map((f) => (
                <li key={f} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                  <span>{f}</span>
                </li>
              ))}
            </ul>
            <Button asChild variant="outline" className="w-full">
              <Link to="/auth/register">Create Free Student Account</Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="border-primary/40 shadow-elevated">
          <CardHeader>
            <Badge variant="premium" className="w-fit">
              Premium Plan
            </Badge>
            <CardTitle className="pt-2 text-2xl">
              {config?.premium_cohort_price != null
                ? `${formatPrice(config.premium_cohort_price, config.currency)} / cohort`
                : 'Invitation / Cohort Pricing'}
            </CardTitle>
            <CardDescription>
              Advanced project tracks, enhanced mentor evaluations, and career review resources.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <ul className="space-y-3 text-sm">
              {(config?.premium_features || []).map((f) => (
                <li key={f} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <span>{f}</span>
                </li>
              ))}
            </ul>
            <Button asChild className="w-full">
              <Link to="/contact">Request Premium Cohort Access</Link>
            </Button>
          </CardContent>
        </Card>
      </div>

      <Card className="mt-10 bg-muted/30">
        <CardContent className="flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold">Our Certificate Integrity Guarantee</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              On {BRAND.name}, payment or registration alone never unlocks a certificate, and
              completing an eligible free internship never requires an additional certificate
              purchase fee. Every certificate is issued strictly after verified project completion
              and approval.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

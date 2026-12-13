import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  CheckCircle2,
  XCircle,
  ShieldAlert,
  Search,
  Award,
  Calendar,
  Building2,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/ui/status-badge';
import { LoadingState } from '@/components/ui/loading-state';
import { verifyCertificatePublic } from '@/services/api';
import { BRAND } from '@/config/brand';
import { formatDate } from '@/lib/utils';

export function VerifyCertificatePage() {
  const { verificationId } = useParams<{ verificationId?: string }>();
  const navigate = useNavigate();
  const [inputValue, setInputValue] = useState(verificationId || '');

  useEffect(() => {
    setInputValue(verificationId || '');
  }, [verificationId]);

  const { data: result, isLoading, isError, error } = useQuery({
    queryKey: ['verify-certificate', verificationId],
    queryFn: () => verifyCertificatePublic(verificationId!),
    enabled: Boolean(verificationId?.trim()),
    retry: false,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputValue.trim();
    if (!trimmed) return;
    navigate(`/verify/${encodeURIComponent(trimmed)}`);
  };

  return (
    <div className="container max-w-2xl py-12">
      <div className="text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Award className="h-6 w-6" />
        </div>
        <h1 className="text-3xl font-bold tracking-tight">Certificate Verification</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Verify the authenticity of any {BRAND.name} completion certificate using its unique
          verification ID or QR code link.
        </p>
      </div>

      <Card className="mt-8">
        <CardContent className="pt-6">
          <form onSubmit={handleSubmit} className="space-y-2">
            <label htmlFor="verify-cert-input" className="text-sm font-medium">
              Certificate / Verification ID
            </label>
            <div className="flex gap-2">
              <Input
                id="verify-cert-input"
                name="verificationId"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="Enter ID (e.g., IB-2026-A1B2C3D4E5F6)"
                className="font-mono"
                autoCorrect="off"
                autoCapitalize="characters"
                spellCheck={false}
              />
              <Button type="submit">
                <Search className="h-4 w-4" />
                Verify
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {verificationId && (
        <div className="mt-6">
          {isLoading ? (
            <LoadingState label="Checking certificate registry..." />
          ) : isError ? (
            <Card className="border-amber-200 bg-amber-50/50">
              <CardContent className="flex items-start gap-3 pt-6 text-sm text-amber-900">
                <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" />
                <div>
                  <p className="font-semibold">Verification service unavailable</p>
                  <p className="mt-1 text-xs">
                    {error instanceof Error
                      ? error.message
                      : 'Unable to query the certificate registry right now.'}
                  </p>
                </div>
              </CardContent>
            </Card>
          ) : !result ? (
            <Card className="border-red-200 bg-red-50/40">
              <CardContent className="flex items-start gap-3 pt-6">
                <XCircle className="mt-0.5 h-6 w-6 shrink-0 text-destructive" />
                <div>
                  <h2 className="text-base font-semibold text-foreground">
                    Certificate Not Found
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    No certificate matching{' '}
                    <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">
                      {verificationId}
                    </code>{' '}
                    exists in the {BRAND.name} registry. Please check the ID and try again.
                  </p>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card
              className={
                result.status === 'valid'
                  ? 'border-emerald-200 shadow-elevated'
                  : 'border-red-300 shadow-elevated'
              }
            >
              <CardHeader className="border-b border-border bg-muted/20">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    {result.status === 'valid' ? (
                      <CheckCircle2 className="h-6 w-6 text-success" />
                    ) : (
                      <XCircle className="h-6 w-6 text-destructive" />
                    )}
                    <div>
                      <CardTitle>
                        {result.status === 'valid'
                          ? 'Verified Valid Certificate'
                          : 'Certificate Revoked'}
                      </CardTitle>
                      <CardDescription className="font-mono text-xs">
                        ID: {result.certificate_number}
                      </CardDescription>
                    </div>
                  </div>
                  <StatusBadge status={result.status} />
                </div>
              </CardHeader>

              <CardContent className="space-y-4 pt-6">
                {result.status === 'revoked' && (
                  <div className="rounded-md border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                    This certificate was revoked on {formatDate(result.revoked_at)} and is no longer
                    valid.
                  </div>
                )}

                <dl className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                      Certificate Holder
                    </dt>
                    <dd className="mt-1 text-base font-semibold text-foreground">
                      {result.holder_name}
                    </dd>
                  </div>

                  <div>
                    <dt className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                      Issuing Organization
                    </dt>
                    <dd className="mt-1 flex items-center gap-1.5 text-sm font-medium text-foreground">
                      <Building2 className="h-4 w-4 text-primary" />
                      {result.issuer_name}
                    </dd>
                  </div>

                  <div className="sm:col-span-2">
                    <dt className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                      Internship Program
                    </dt>
                    <dd className="mt-1 text-base font-semibold text-primary">
                      {result.internship_title}
                    </dd>
                  </div>

                  <div>
                    <dt className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                      Completion Date
                    </dt>
                    <dd className="mt-1 flex items-center gap-1.5 text-sm">
                      <Calendar className="h-4 w-4 text-muted-foreground" />
                      {formatDate(result.completed_at)}
                    </dd>
                  </div>

                  <div>
                    <dt className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                      Issue Date
                    </dt>
                    <dd className="mt-1 flex items-center gap-1.5 text-sm">
                      <Calendar className="h-4 w-4 text-muted-foreground" />
                      {formatDate(result.issued_at)}
                    </dd>
                  </div>
                </dl>

                <p className="border-t border-border pt-4 text-xs text-muted-foreground">
                  For privacy protection, only minimal credential verification metadata is displayed
                  on this public registry page.
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}

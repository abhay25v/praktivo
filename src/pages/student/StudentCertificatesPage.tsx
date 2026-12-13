import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Award, Download, ExternalLink, QrCode } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/ui/status-badge';
import { EmptyState } from '@/components/ui/empty-state';
import { LoadingState } from '@/components/ui/loading-state';
import { useAuth } from '@/context/AuthContext';
import { fetchStudentCertificates } from '@/services/api';
import { downloadCertificatePdf } from '@/lib/certificate-pdf';
import { formatDate } from '@/lib/utils';
import type { Certificate } from '@/types/database';

export function StudentCertificatesPage() {
  const { user } = useAuth();
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const { data: certificates = [], isLoading } = useQuery({
    queryKey: ['student-certificates', user?.id],
    queryFn: () => fetchStudentCertificates(user!.id),
    enabled: Boolean(user?.id),
  });

  const handleDownload = async (cert: Certificate) => {
    setDownloadingId(cert.id);
    try {
      await downloadCertificatePdf(cert);
      toast.success('PDF certificate downloaded.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'PDF generation failed');
    } finally {
      setDownloadingId(null);
    }
  };

  if (isLoading) return <LoadingState label="Loading your certificates..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Certificates</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Download PDF certificates with embedded QR verification codes for your completed
          internships.
        </p>
      </div>

      {certificates.length === 0 ? (
        <EmptyState
          icon={<Award className="h-5 w-5" />}
          title="No certificates earned yet"
          description="Complete all mandatory tasks, receive a mentor recommendation, and pass admin approval to earn your verifiable certificate."
          action={
            <Button asChild variant="outline">
              <Link to="/student/internships">Go to My Internships</Link>
            </Button>
          }
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {certificates.map((cert) => (
            <Card key={cert.id}>
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <StatusBadge status={cert.status} />
                  <span className="font-mono text-xs text-muted-foreground">
                    {cert.certificate_number}
                  </span>
                </div>
                <CardTitle className="pt-2">{cert.internship_title}</CardTitle>
                <CardDescription>
                  Issued by {cert.issuer_name} on {formatDate(cert.issued_at)} &middot; Period:{' '}
                  {cert.completion_period}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {cert.status === 'revoked' && cert.revocation_reason && (
                  <div className="rounded-md border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                    Revoked: {cert.revocation_reason}
                  </div>
                )}

                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    disabled={cert.status !== 'valid' || downloadingId === cert.id}
                    onClick={() => handleDownload(cert)}
                  >
                    <Download className="h-4 w-4" />
                    {downloadingId === cert.id ? 'Generating PDF...' : 'Download PDF'}
                  </Button>
                  <Button asChild variant="outline" size="sm">
                    <Link to={`/verify/${cert.verification_id}`}>
                      <QrCode className="h-4 w-4" />
                      Public Verification
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

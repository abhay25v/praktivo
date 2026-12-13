import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Award, Ban, CheckCircle2, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { StatusBadge } from '@/components/ui/status-badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { LoadingState } from '@/components/ui/loading-state';
import {
  fetchCompletionQueueAdmin,
  issueCertificateAdmin,
  revokeCertificateAdmin,
} from '@/services/api';
import { formatDate } from '@/lib/utils';
import type { Certificate } from '@/types/database';

export function AdminCompletionsPage() {
  const queryClient = useQueryClient();
  const [revokeTarget, setRevokeTarget] = useState<Certificate | null>(null);
  const [revokeReason, setRevokeReason] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['admin-completions'],
    queryFn: fetchCompletionQueueAdmin,
  });

  const issueMutation = useMutation({
    mutationFn: (enrollmentId: string) => issueCertificateAdmin(enrollmentId),
    onSuccess: (cert) => {
      toast.success(`Certificate ${cert.certificate_number} issued successfully.`);
      queryClient.invalidateQueries({ queryKey: ['admin-completions'] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const revokeMutation = useMutation({
    mutationFn: () => revokeCertificateAdmin(revokeTarget!.id, revokeReason),
    onSuccess: () => {
      toast.success('Certificate revoked. Public verification now reflects Revoked status.');
      setRevokeTarget(null);
      setRevokeReason('');
      queryClient.invalidateQueries({ queryKey: ['admin-completions'] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  if (isLoading || !data) return <LoadingState label="Loading completions and certificates..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Completions &amp; Certificates</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Review mentor completion recommendations, issue verified certificates, or revoke issued
          credentials.
        </p>
      </div>

      <Tabs defaultValue="approvals">
        <TabsList>
          <TabsTrigger value="approvals">
            Completion Queue ({data.enrollments.filter((e) => !e.admin_approved_completion).length})
          </TabsTrigger>
          <TabsTrigger value="certificates">
            Issued Certificates ({data.certificates.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="approvals">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Student</TableHead>
                <TableHead>Internship</TableHead>
                <TableHead>Progress</TableHead>
                <TableHead>Mentor Rec.</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.enrollments.map((e) => (
                <TableRow key={e.id}>
                  <TableCell>
                    <div className="font-medium">{e.student?.full_name || e.student?.email}</div>
                    <div className="text-xs text-muted-foreground">{e.student?.email}</div>
                  </TableCell>
                  <TableCell className="text-sm">{e.internship?.title}</TableCell>
                  <TableCell className="w-36">
                    <div className="text-xs font-medium">{e.progress_percentage}%</div>
                    <Progress value={e.progress_percentage} />
                  </TableCell>
                  <TableCell>
                    {e.mentor_recommended_completion ? (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-success">
                        <CheckCircle2 className="h-4 w-4" /> Recommended
                      </span>
                    ) : (
                      <span className="text-xs text-muted-foreground">Pending</span>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    {e.admin_approved_completion ? (
                      <StatusBadge status="completed" />
                    ) : (
                      <Button
                        size="sm"
                        disabled={issueMutation.isPending}
                        onClick={() => issueMutation.mutate(e.id)}
                      >
                        <Award className="h-3.5 w-3.5" />
                        Approve &amp; Issue
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TabsContent>

        <TabsContent value="certificates">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Certificate ID</TableHead>
                <TableHead>Holder</TableHead>
                <TableHead>Internship</TableHead>
                <TableHead>Issued</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.certificates.map((cert) => (
                <TableRow key={cert.id}>
                  <TableCell className="font-mono text-xs">{cert.certificate_number}</TableCell>
                  <TableCell className="font-medium">{cert.holder_name}</TableCell>
                  <TableCell className="text-sm">{cert.internship_title}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {formatDate(cert.issued_at)}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={cert.status} />
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1.5">
                      <Button asChild size="sm" variant="outline">
                        <Link to={`/verify/${cert.verification_id}`} target="_blank">
                          Verify <ExternalLink className="h-3 w-3" />
                        </Link>
                      </Button>
                      {cert.status === 'valid' && (
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => setRevokeTarget(cert)}
                        >
                          <Ban className="h-3.5 w-3.5" />
                          Revoke
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TabsContent>
      </Tabs>

      {/* Revoke Certificate Dialog */}
      <Dialog open={Boolean(revokeTarget)} onOpenChange={(o) => !o && setRevokeTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Revoke Certificate</DialogTitle>
            <DialogDescription>
              Certificate <code>{revokeTarget?.certificate_number}</code> for{' '}
              {revokeTarget?.holder_name}. This immediately updates the public verification status
              to Revoked and writes an audit log entry.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="revoke-reason">Revocation Reason (required)</Label>
            <Textarea
              id="revoke-reason"
              rows={3}
              value={revokeReason}
              onChange={(e) => setRevokeReason(e.target.value)}
              placeholder="Explain why this certificate is being revoked..."
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRevokeTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={revokeReason.trim().length < 5 || revokeMutation.isPending}
              onClick={() => revokeMutation.mutate()}
            >
              {revokeMutation.isPending ? 'Revoking...' : 'Confirm Revocation'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

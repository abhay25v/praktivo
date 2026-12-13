import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/ui/status-badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { EmptyState } from '@/components/ui/empty-state';
import { LoadingState } from '@/components/ui/loading-state';
import { useAuth } from '@/context/AuthContext';
import { fetchStudentApplications, withdrawApplication } from '@/services/api';
import { formatDate } from '@/lib/utils';

export function StudentApplicationsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data: applications = [], isLoading } = useQuery({
    queryKey: ['student-applications', user?.id],
    queryFn: () => fetchStudentApplications(user!.id),
    enabled: Boolean(user?.id),
  });

  const withdrawMutation = useMutation({
    mutationFn: withdrawApplication,
    onSuccess: () => {
      toast.success('Application withdrawn.');
      queryClient.invalidateQueries({ queryKey: ['student-applications', user?.id] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  if (isLoading) return <LoadingState label="Loading your applications..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">My Applications</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Monitor review decisions for every internship you have applied to.
          </p>
        </div>
        <Button asChild size="sm">
          <Link to="/internships">Explore More Programs</Link>
        </Button>
      </div>

      {applications.length === 0 ? (
        <EmptyState
          icon={<FileText className="h-5 w-5" />}
          title="No applications submitted"
          description="Browse open virtual internships and submit your first application."
          action={
            <Button asChild>
              <Link to="/internships">Explore Internships</Link>
            </Button>
          }
        />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Internship</TableHead>
              <TableHead>Tier</TableHead>
              <TableHead>Applied On</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {applications.map((app) => (
              <TableRow key={app.id}>
                <TableCell>
                  <Link
                    to={`/internships/${app.internship?.slug}`}
                    className="font-medium text-foreground hover:text-primary"
                  >
                    {app.internship?.title || 'Internship'}
                  </Link>
                  {app.admin_notes && (
                    <p className="mt-0.5 text-xs text-muted-foreground">Note: {app.admin_notes}</p>
                  )}
                </TableCell>
                <TableCell>
                  <StatusBadge status={app.internship?.access_tier || 'free'} />
                </TableCell>
                <TableCell className="text-xs text-muted-foreground">
                  {formatDate(app.created_at)}
                </TableCell>
                <TableCell>
                  <StatusBadge status={app.status} />
                </TableCell>
                <TableCell className="text-right">
                  {['submitted', 'under_review', 'waitlisted'].includes(app.status) ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={withdrawMutation.isPending}
                      onClick={() => withdrawMutation.mutate(app.id)}
                    >
                      Withdraw
                    </Button>
                  ) : app.status === 'accepted' ? (
                    <Button asChild variant="outline" size="sm">
                      <Link to="/student/internships">Open Program</Link>
                    </Button>
                  ) : (
                    <span className="text-xs text-muted-foreground">—</span>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}

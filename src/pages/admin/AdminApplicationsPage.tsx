import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { StatusBadge } from '@/components/ui/status-badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { LoadingState } from '@/components/ui/loading-state';
import { useAuth } from '@/context/AuthContext';
import { fetchAllApplicationsAdmin, updateApplicationDecisionAdmin } from '@/services/api';
import { formatDate } from '@/lib/utils';
import type { ApplicationStatus, InternshipApplication } from '@/types/database';

const PAGE_SIZE = 12;

export function AdminApplicationsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);

  const { data: applications = [], isLoading } = useQuery({
    queryKey: ['admin-applications'],
    queryFn: fetchAllApplicationsAdmin,
  });

  const decisionMutation = useMutation({
    mutationFn: ({ app, status }: { app: InternshipApplication; status: ApplicationStatus }) =>
      updateApplicationDecisionAdmin({
        application: app,
        status,
        adminId: user!.id,
      }),
    onSuccess: () => {
      toast.success('Application decision saved.');
      queryClient.invalidateQueries({ queryKey: ['admin-applications'] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const filtered = useMemo(() => {
    return applications.filter((a) => {
      const matchesStatus = statusFilter === 'all' || a.status === statusFilter;
      const q = search.toLowerCase().trim();
      const matchesSearch =
        !q ||
        (a.student?.full_name || '').toLowerCase().includes(q) ||
        (a.student?.email || '').toLowerCase().includes(q) ||
        (a.internship?.title || '').toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [applications, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  if (isLoading) return <LoadingState label="Loading applications..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Student Applications</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Accepting an application automatically enrolls the student into the internship workspace.
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        <Input
          type="search"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="Search student or internship..."
          className="max-w-xs"
        />
        <Select
          value={statusFilter}
          onValueChange={(v) => {
            setStatusFilter(v);
            setPage(1);
          }}
        >
          <SelectTrigger className="w-44">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="submitted">Submitted</SelectItem>
            <SelectItem value="under_review">Under Review</SelectItem>
            <SelectItem value="accepted">Accepted</SelectItem>
            <SelectItem value="waitlisted">Waitlisted</SelectItem>
            <SelectItem value="rejected">Rejected</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Student</TableHead>
            <TableHead>Program</TableHead>
            <TableHead>Motivation</TableHead>
            <TableHead>Date</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Decision</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {paginated.map((app) => (
            <TableRow key={app.id}>
              <TableCell>
                <div className="font-medium">{app.student?.full_name || app.student?.email}</div>
                <div className="text-xs text-muted-foreground">{app.student?.email}</div>
              </TableCell>
              <TableCell className="text-sm">{app.internship?.title}</TableCell>
              <TableCell className="max-w-xs">
                <p className="line-clamp-2 text-xs text-muted-foreground">{app.motivation}</p>
              </TableCell>
              <TableCell className="text-xs text-muted-foreground">
                {formatDate(app.created_at)}
              </TableCell>
              <TableCell>
                <StatusBadge status={app.status} />
              </TableCell>
              <TableCell className="text-right">
                <div className="flex justify-end gap-1.5">
                  {app.status !== 'accepted' && (
                    <Button
                      size="sm"
                      variant="success"
                      disabled={decisionMutation.isPending}
                      onClick={() => decisionMutation.mutate({ app, status: 'accepted' })}
                    >
                      Accept
                    </Button>
                  )}
                  {app.status !== 'waitlisted' && app.status !== 'accepted' && (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={decisionMutation.isPending}
                      onClick={() => decisionMutation.mutate({ app, status: 'waitlisted' })}
                    >
                      Waitlist
                    </Button>
                  )}
                  {app.status !== 'rejected' && app.status !== 'accepted' && (
                    <Button
                      size="sm"
                      variant="destructive"
                      disabled={decisionMutation.isPending}
                      onClick={() => decisionMutation.mutate({ app, status: 'rejected' })}
                    >
                      Reject
                    </Button>
                  )}
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      {totalPages > 1 && (
        <div className="flex items-center justify-end gap-2">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            Previous
          </Button>
          <span className="text-xs text-muted-foreground">
            Page {page} of {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
}

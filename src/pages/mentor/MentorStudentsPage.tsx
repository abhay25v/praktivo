import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Award, CheckCircle2, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { StatusBadge } from '@/components/ui/status-badge';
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
import { EmptyState } from '@/components/ui/empty-state';
import { LoadingState } from '@/components/ui/loading-state';
import { useAuth } from '@/context/AuthContext';
import { fetchMentorDashboardData, recommendEnrollmentCompletion } from '@/services/api';
import type { Enrollment } from '@/types/database';

export function MentorStudentsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [recommendTarget, setRecommendTarget] = useState<Enrollment | null>(null);
  const [notes, setNotes] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['mentor-dashboard', user?.id],
    queryFn: () => fetchMentorDashboardData(user!.id),
    enabled: Boolean(user?.id),
  });

  const recommendMutation = useMutation({
    mutationFn: () => recommendEnrollmentCompletion(recommendTarget!.id, user!.id, notes),
    onSuccess: () => {
      toast.success('Student recommended for completion approval.');
      setRecommendTarget(null);
      setNotes('');
      queryClient.invalidateQueries({ queryKey: ['mentor-dashboard', user?.id] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  if (isLoading || !data) return <LoadingState label="Loading assigned students..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Assigned Students</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Monitor progress for students assigned to you and recommend eligible students for
          certificate approval.
        </p>
      </div>

      {data.enrollments.length === 0 ? (
        <EmptyState
          icon={<Users className="h-5 w-5" />}
          title="No students assigned yet"
          description="Administrators assign students to mentors after accepting applications."
        />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Student</TableHead>
              <TableHead>Internship</TableHead>
              <TableHead>Progress</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Completion</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.enrollments.map((enrollment) => (
              <TableRow key={enrollment.id}>
                <TableCell>
                  <div className="font-medium">
                    {enrollment.student?.full_name || enrollment.student?.email}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {enrollment.student?.college || enrollment.student?.email}
                  </div>
                </TableCell>
                <TableCell className="text-sm">{enrollment.internship?.title}</TableCell>
                <TableCell className="w-44">
                  <div className="space-y-1">
                    <div className="text-xs font-medium">{enrollment.progress_percentage}%</div>
                    <Progress value={enrollment.progress_percentage} />
                  </div>
                </TableCell>
                <TableCell>
                  <StatusBadge status={enrollment.status} />
                </TableCell>
                <TableCell className="text-right">
                  {enrollment.mentor_recommended_completion ? (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-success">
                      <CheckCircle2 className="h-4 w-4" /> Recommended
                    </span>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={enrollment.progress_percentage < 100}
                      onClick={() => setRecommendTarget(enrollment)}
                    >
                      <Award className="h-3.5 w-3.5" />
                      Recommend Completion
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <Dialog open={Boolean(recommendTarget)} onOpenChange={(o) => !o && setRecommendTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Recommend for Completion Approval</DialogTitle>
            <DialogDescription>
              {recommendTarget?.student?.full_name} &middot; {recommendTarget?.internship?.title}.
              An administrator will review your recommendation before issuing the certificate.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="rec-notes">Mentor Evaluation Summary</Label>
            <Textarea
              id="rec-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Summarize the student's performance and capstone quality..."
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRecommendTarget(null)}>
              Cancel
            </Button>
            <Button disabled={recommendMutation.isPending} onClick={() => recommendMutation.mutate()}>
              {recommendMutation.isPending ? 'Submitting...' : 'Confirm Recommendation'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

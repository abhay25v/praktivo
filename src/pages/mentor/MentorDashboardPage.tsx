import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AlertCircle, ArrowRight, ClipboardCheck, Users, Briefcase } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { StatusBadge } from '@/components/ui/status-badge';
import { LoadingState } from '@/components/ui/loading-state';
import { useAuth } from '@/context/AuthContext';
import { fetchMentorDashboardData } from '@/services/api';
import { formatDate } from '@/lib/utils';

export function MentorDashboardPage() {
  const { user } = useAuth();

  const { data, isLoading } = useQuery({
    queryKey: ['mentor-dashboard', user?.id],
    queryFn: () => fetchMentorDashboardData(user!.id),
    enabled: Boolean(user?.id),
  });

  if (isLoading || !data) return <LoadingState label="Loading mentor workspace..." />;

  const { assignments, enrollments, submissions } = data;
  const pendingSubs = submissions.filter((s) => ['submitted', 'under_review'].includes(s.status));
  const reviewedSubs = submissions.filter((s) =>
    ['approved', 'changes_requested'].includes(s.status)
  );
  const needsAttention = enrollments.filter(
    (e) => e.status === 'active' && e.progress_percentage < 50
  );
  const uniqueInternshipIds = new Set(assignments.map((a) => a.internship_id));

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Mentor Dashboard</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Review submissions, score rubrics, and guide your assigned students.
          </p>
        </div>
        <Button asChild size="sm">
          <Link to="/mentor/reviews">
            <ClipboardCheck className="h-4 w-4" />
            Review Queue ({pendingSubs.length})
          </Link>
        </Button>
      </div>

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Assigned Internships</CardDescription>
            <CardTitle className="text-2xl">{uniqueInternshipIds.size}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            <Briefcase className="mr-1 inline h-3.5 w-3.5" /> Active cohorts
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Allocated Students</CardDescription>
            <CardTitle className="text-2xl">{enrollments.length}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            <Users className="mr-1 inline h-3.5 w-3.5" /> Scoped to your assignments
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Pending Submissions</CardDescription>
            <CardTitle className="text-2xl text-primary">{pendingSubs.length}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Awaiting rubric evaluation
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Evaluations Completed</CardDescription>
            <CardTitle className="text-2xl">{reviewedSubs.length}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Approved or changes requested
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Pending Queue Preview */}
        <Card className="lg:col-span-7">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Pending Submissions</CardTitle>
              <CardDescription>Latest assignments waiting for your feedback</CardDescription>
            </div>
            <Button asChild variant="ghost" size="sm">
              <Link to="/mentor/reviews">
                Open Queue <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {pendingSubs.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                All caught up! No submissions waiting for review.
              </p>
            ) : (
              pendingSubs.slice(0, 5).map((sub) => (
                <div
                  key={sub.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border p-3"
                >
                  <div>
                    <div className="text-sm font-semibold">{sub.task?.title || 'Assignment'}</div>
                    <div className="text-xs text-muted-foreground">
                      {sub.student?.full_name || sub.student?.email} &middot; Submitted{' '}
                      {formatDate(sub.submitted_at)}
                    </div>
                  </div>
                  <StatusBadge status={sub.status} />
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Students Needing Attention */}
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-amber-600" />
              Students Needing Attention
            </CardTitle>
            <CardDescription>Active enrollments below 50% progress</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {needsAttention.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                All assigned students are progressing steadily.
              </p>
            ) : (
              needsAttention.slice(0, 5).map((e) => (
                <div key={e.id} className="space-y-1.5 rounded-lg border border-border p-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium">{e.student?.full_name || e.student?.email}</span>
                    <span className="text-xs font-semibold">{e.progress_percentage}%</span>
                  </div>
                  <Progress value={e.progress_percentage} />
                  <p className="text-xs text-muted-foreground">{e.internship?.title}</p>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

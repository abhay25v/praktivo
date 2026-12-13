import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, BookOpen, CheckCircle2 } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { StatusBadge } from '@/components/ui/status-badge';
import { EmptyState } from '@/components/ui/empty-state';
import { LoadingState } from '@/components/ui/loading-state';
import { useAuth } from '@/context/AuthContext';
import { fetchStudentEnrollments } from '@/services/api';
import { formatDate } from '@/lib/utils';

export function StudentInternshipsPage() {
  const { user } = useAuth();

  const { data: enrollments = [], isLoading } = useQuery({
    queryKey: ['student-enrollments', user?.id],
    queryFn: () => fetchStudentEnrollments(user!.id),
    enabled: Boolean(user?.id),
  });

  if (isLoading) return <LoadingState label="Loading enrolled internships..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">My Internships</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Access your active internship workspaces and review completed programs.
        </p>
      </div>

      {enrollments.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-5 w-5" />}
          title="No enrolled internships yet"
          description="Once an administrator accepts your application, your internship workspace will unlock here."
          action={
            <Button asChild>
              <Link to="/internships">Explore Internships</Link>
            </Button>
          }
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {enrollments.map((enrollment) => (
            <Card key={enrollment.id} className="flex flex-col">
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <StatusBadge status={enrollment.status} />
                  <StatusBadge status={enrollment.internship?.access_tier || 'free'} />
                </div>
                <CardTitle className="pt-2">{enrollment.internship?.title}</CardTitle>
                <CardDescription>
                  Enrolled {formatDate(enrollment.started_at)}
                  {enrollment.completed_at ? ` · Completed ${formatDate(enrollment.completed_at)}` : ''}
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-1 flex-col justify-between space-y-4">
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">Task Completion</span>
                    <span className="font-semibold">{enrollment.progress_percentage}%</span>
                  </div>
                  <Progress value={enrollment.progress_percentage} />
                </div>

                {enrollment.mentor_recommended_completion && (
                  <div className="flex items-center gap-1.5 text-xs font-medium text-success">
                    <CheckCircle2 className="h-4 w-4" />
                    Mentor recommended for completion approval
                  </div>
                )}

                <Button asChild className="w-full justify-between">
                  <Link to={`/student/workspace/${enrollment.id}`}>
                    <span>
                      {enrollment.status === 'completed' ? 'Review Workspace' : 'Open Workspace'}
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

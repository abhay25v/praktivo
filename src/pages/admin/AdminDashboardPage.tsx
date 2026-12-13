import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Award,
  Briefcase,
  CheckCircle2,
  ClipboardList,
  FolderKanban,
  TrendingUp,
  Users,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { LoadingState } from '@/components/ui/loading-state';
import { fetchAdminAnalytics } from '@/services/api';

export function AdminDashboardPage() {
  const { data: stats, isLoading } = useQuery({
    queryKey: ['admin-analytics'],
    queryFn: fetchAdminAnalytics,
  });

  if (isLoading || !stats) return <LoadingState label="Loading platform analytics..." />;

  const cards = [
    { label: 'Registered Students', value: stats.totalStudents, icon: Users },
    { label: 'Active Internships', value: stats.activeInternships, icon: Briefcase },
    { label: 'Total Applications', value: stats.totalApplications, icon: FolderKanban },
    { label: 'Enrolled Students', value: stats.enrolledStudents, icon: CheckCircle2 },
    { label: 'Completed Internships', value: stats.completedInternships, icon: Award },
    { label: 'Certificates Issued', value: stats.certificatesIssued, icon: Award },
    { label: 'Pending Mentor Reviews', value: stats.pendingEvaluations, icon: ClipboardList },
    { label: 'Application Conversion', value: `${stats.conversionRate}%`, icon: TrendingUp },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Admin Analytics Dashboard</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Real-time operational overview across programs, applications, evaluations, and
            credentials.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" size="sm">
            <Link to="/admin/applications">Review Applications</Link>
          </Button>
          <Button asChild size="sm">
            <Link to="/admin/internships">Manage Internships</Link>
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <Card key={c.label}>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardDescription>{c.label}</CardDescription>
                <Icon className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{c.value}</div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Application &amp; Completion Funnel</CardTitle>
          <CardDescription>
            Conversion from student applications to active enrollments and verified certificates
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-medium">
              <span>Applications Accepted ({stats.acceptedApplications} / {stats.totalApplications})</span>
              <span>{stats.conversionRate}%</span>
            </div>
            <Progress value={stats.conversionRate} />
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-medium">
              <span>
                Completion Rate ({stats.completedInternships} completed of{' '}
                {stats.enrolledStudents + stats.completedInternships} total enrollments)
              </span>
              <span>
                {stats.enrolledStudents + stats.completedInternships > 0
                  ? Math.round(
                      (stats.completedInternships /
                        (stats.enrolledStudents + stats.completedInternships)) *
                        100
                    )
                  : 0}
                %
              </span>
            </div>
            <Progress
              value={
                stats.enrolledStudents + stats.completedInternships > 0
                  ? Math.round(
                      (stats.completedInternships /
                        (stats.enrolledStudents + stats.completedInternships)) *
                        100
                    )
                  : 0
              }
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

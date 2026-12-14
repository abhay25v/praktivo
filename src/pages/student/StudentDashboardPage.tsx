import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  Award,
  BookOpen,
  Compass,
  FileText,
  Megaphone,
  MessageSquare,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { StatusBadge } from '@/components/ui/status-badge';
import { InternshipCard } from '@/components/internships/InternshipCard';
import { EmptyState } from '@/components/ui/empty-state';
import { LoadingState } from '@/components/ui/loading-state';
import { useAuth } from '@/context/AuthContext';
import {
  fetchAnnouncements,
  fetchMyMentorApplications,
  fetchPublishedInternships,
  fetchStudentApplications,
  fetchStudentCertificates,
  fetchStudentEnrollments,
  fetchStudentRecentFeedback,
} from '@/services/api';
import { calculateProfileCompletion } from '@/lib/workflow-rules';
import { getRecommendedInternships } from '@/lib/recommendations';
import { formatDate } from '@/lib/utils';

export function StudentDashboardPage() {
  const { user, profile } = useAuth();

  const { data: enrollments = [], isLoading: loadingEnrollments } = useQuery({
    queryKey: ['student-enrollments', user?.id],
    queryFn: () => fetchStudentEnrollments(user!.id),
    enabled: Boolean(user?.id),
  });

  const { data: applications = [] } = useQuery({
    queryKey: ['student-applications', user?.id],
    queryFn: () => fetchStudentApplications(user!.id),
    enabled: Boolean(user?.id),
  });

  const { data: certificates = [] } = useQuery({
    queryKey: ['student-certificates', user?.id],
    queryFn: () => fetchStudentCertificates(user!.id),
    enabled: Boolean(user?.id),
  });

  const { data: recentFeedback = [] } = useQuery({
    queryKey: ['student-feedback', user?.id],
    queryFn: () => fetchStudentRecentFeedback(user!.id),
    enabled: Boolean(user?.id),
  });

  const { data: allInternships = [] } = useQuery({
    queryKey: ['internships', 'published-all'],
    queryFn: () => fetchPublishedInternships(),
  });

  const { data: announcements = [] } = useQuery({
    queryKey: ['announcements', 'students'],
    queryFn: () => fetchAnnouncements('students'),
  });

  const { data: myMentorApps = [] } = useQuery({
    queryKey: ['my-mentor-applications', profile?.email],
    queryFn: () => fetchMyMentorApplications(profile!.email),
    enabled: Boolean(profile?.email),
  });

  if (loadingEnrollments) return <LoadingState label="Loading your student dashboard..." />;

  const profileStats = calculateProfileCompletion(profile);
  const activeEnrollments = enrollments.filter((e) => e.status === 'active');
  const pendingApps = applications.filter((a) =>
    ['submitted', 'under_review', 'waitlisted'].includes(a.status)
  );
  const avgProgress =
    activeEnrollments.length > 0
      ? Math.round(
          activeEnrollments.reduce((acc, e) => acc + e.progress_percentage, 0) /
            activeEnrollments.length
        )
      : 0;

  const excludedIds = new Set([
    ...enrollments.map((e) => e.internship_id),
    ...applications.map((a) => a.internship_id),
  ]);
  const recommendations = getRecommendedInternships(profile, allInternships, excludedIds, 3);

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Welcome back, {profile?.full_name || 'Student'}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Track your active internships, mentor feedback, and earned credentials.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" size="sm">
            <Link to="/student/profile">
              <UserCheck className="h-4 w-4" />
              Edit Profile
            </Link>
          </Button>
          <Button asChild size="sm">
            <Link to="/internships">
              <Compass className="h-4 w-4" />
              Explore Internships
            </Link>
          </Button>
        </div>
      </div>

      {/* Mentor Application Status Tracker (visible only if this user applied to be a mentor) */}
      {myMentorApps.length > 0 && (
        <Card className="border-indigo-200 bg-accent/40">
          <CardContent className="flex flex-col justify-between gap-3 pt-5 sm:flex-row sm:items-center">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-foreground">
                  Mentor Application Status
                </span>
                <StatusBadge
                  status={
                    myMentorApps[0].status === 'reviewed'
                      ? 'approved'
                      : myMentorApps[0].status === 'archived'
                        ? 'rejected'
                        : 'under_review'
                  }
                />
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {myMentorApps[0].status === 'new' &&
                  `Submitted on ${formatDate(myMentorApps[0].created_at)}. An administrator is reviewing your mentor application. Once approved, sign out and back in to open your Mentor Dashboard.`}
                {myMentorApps[0].status === 'reviewed' &&
                  'Your mentor application was approved! Sign out and sign back in to access your Mentor Dashboard.'}
                {myMentorApps[0].status === 'archived' &&
                  'Your mentor application was not approved at this time. You can continue using InternBridge as a student.'}
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Announcements */}
      {announcements.length > 0 && (
        <div className="rounded-lg border border-indigo-200 bg-accent/60 px-4 py-3 text-sm">
          <div className="flex items-start gap-2.5">
            <Megaphone className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <div>
              <span className="font-semibold text-foreground">{announcements[0].title}: </span>
              <span className="text-muted-foreground">{announcements[0].body}</span>
            </div>
          </div>
        </div>
      )}

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Active Internships</CardDescription>
            <CardTitle className="text-2xl">{activeEnrollments.length}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Avg. completion: {avgProgress}%
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Pending Applications</CardDescription>
            <CardTitle className="text-2xl">{pendingApps.length}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            <Link to="/student/applications" className="text-primary hover:underline">
              View all applications &rarr;
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Earned Certificates</CardDescription>
            <CardTitle className="text-2xl">
              {certificates.filter((c) => c.status === 'valid').length}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            <Link to="/student/certificates" className="text-primary hover:underline">
              Download &amp; verify &rarr;
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Profile Completion</CardDescription>
            <CardTitle className="text-2xl">{profileStats.percentage}%</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1.5">
            <Progress value={profileStats.percentage} />
            {profileStats.missingFields.length > 0 && (
              <p className="truncate text-xs text-muted-foreground">
                Next: {profileStats.missingFields[0]}
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Active Internships & Recent Feedback */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-primary" />
                Active Internships
              </CardTitle>
              <CardDescription>Jump straight into your enrolled workspaces</CardDescription>
            </div>
            <Button asChild variant="ghost" size="sm">
              <Link to="/student/internships">View all</Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            {activeEnrollments.length === 0 ? (
              <EmptyState
                icon={<BookOpen className="h-5 w-5" />}
                title="No active internships yet"
                description="Apply to an open program and once accepted, your workspace will appear here."
                action={
                  <Button asChild size="sm">
                    <Link to="/internships">Browse Internships</Link>
                  </Button>
                }
              />
            ) : (
              activeEnrollments.map((enrollment) => (
                <div
                  key={enrollment.id}
                  className="rounded-lg border border-border p-4 transition-colors hover:bg-muted/30"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold">
                        {enrollment.internship?.title || 'Internship'}
                      </h3>
                      <p className="text-xs text-muted-foreground">
                        Started {formatDate(enrollment.started_at)}
                      </p>
                    </div>
                    <StatusBadge status={enrollment.status} />
                  </div>
                  <div className="mt-3 space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground">Overall Progress</span>
                      <span className="font-medium">{enrollment.progress_percentage}%</span>
                    </div>
                    <Progress value={enrollment.progress_percentage} />
                  </div>
                  <div className="mt-3 flex justify-end">
                    <Button asChild size="sm" variant="outline">
                      <Link to={`/student/workspace/${enrollment.id}`}>
                        Open Workspace
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </Button>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-primary" />
              Recent Mentor Feedback
            </CardTitle>
            <CardDescription>Latest evaluations on your submitted tasks</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {recentFeedback.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                No mentor evaluations yet. Submit your assigned tasks to receive rubric feedback.
              </p>
            ) : (
              recentFeedback.slice(0, 4).map((sub) => {
                const latest = sub.reviews?.[sub.reviews.length - 1];
                return (
                  <div key={sub.id} className="rounded-lg border border-border p-3 text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-medium">{sub.task?.title || 'Task'}</span>
                      <StatusBadge status={sub.status} />
                    </div>
                    {latest && (
                      <>
                        <p className="mt-1.5 line-clamp-2 text-xs text-muted-foreground">
                          {latest.feedback}
                        </p>
                        <div className="mt-2 flex items-center justify-between text-[11px] text-muted-foreground">
                          <span>
                            Score: <strong>{latest.total_score}</strong>/{latest.max_score}
                          </span>
                          <span>{formatDate(latest.reviewed_at)}</span>
                        </div>
                      </>
                    )}
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      </div>

      {/* Rule-Based Recommended Internships */}
      {recommendations.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-semibold">
                <Sparkles className="h-4 w-4 text-primary" />
                Recommended For You
              </h2>
              <p className="text-xs text-muted-foreground">
                Matched using your listed skills, interests, and available tracks
              </p>
            </div>
            <Button asChild variant="ghost" size="sm">
              <Link to="/internships">See all &rarr;</Link>
            </Button>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {recommendations.map((rec) => (
              <InternshipCard
                key={rec.internship.id}
                internship={rec.internship}
                matchReason={rec.reason}
              />
            ))}
          </div>
        </div>
      )}

      {/* Quick Actions */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Link
          to="/student/applications"
          className="flex items-center gap-3 rounded-lg border border-border bg-card p-4 transition-colors hover:bg-muted/40"
        >
          <FileText className="h-5 w-5 text-primary" />
          <div>
            <div className="text-sm font-semibold">Track Applications</div>
            <div className="text-xs text-muted-foreground">Check review status &amp; updates</div>
          </div>
        </Link>
        <Link
          to="/student/certificates"
          className="flex items-center gap-3 rounded-lg border border-border bg-card p-4 transition-colors hover:bg-muted/40"
        >
          <Award className="h-5 w-5 text-primary" />
          <div>
            <div className="text-sm font-semibold">Certificates</div>
            <div className="text-xs text-muted-foreground">Download PDFs &amp; QR links</div>
          </div>
        </Link>
        <Link
          to="/student/profile"
          className="flex items-center gap-3 rounded-lg border border-border bg-card p-4 transition-colors hover:bg-muted/40"
        >
          <UserCheck className="h-5 w-5 text-primary" />
          <div>
            <div className="text-sm font-semibold">Profile &amp; Resume</div>
            <div className="text-xs text-muted-foreground">Keep your skills up to date</div>
          </div>
        </Link>
      </div>
    </div>
  );
}

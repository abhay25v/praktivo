import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import {
  ArrowLeft,
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Lock,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { StatusBadge } from '@/components/ui/status-badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { LoadingState } from '@/components/ui/loading-state';
import { EmptyState } from '@/components/ui/empty-state';
import { useAuth } from '@/context/AuthContext';
import {
  applyToInternship,
  fetchInternshipBySlug,
  fetchStudentApplications,
  fetchStudentEnrollments,
} from '@/services/api';
import { applicationSchema } from '@/lib/validators';
import { formatDate } from '@/lib/utils';
import type { z } from 'zod';

type ApplicationFormValues = z.infer<typeof applicationSchema>;

export function InternshipDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, profile, planTier } = useAuth();
  const [applyOpen, setApplyOpen] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['internship', slug],
    queryFn: () => fetchInternshipBySlug(slug!),
    enabled: Boolean(slug),
  });

  const { data: myApps = [] } = useQuery({
    queryKey: ['student-applications', user?.id],
    queryFn: () => fetchStudentApplications(user!.id),
    enabled: Boolean(user?.id && profile?.role === 'student'),
  });

  const { data: myEnrollments = [] } = useQuery({
    queryKey: ['student-enrollments', user?.id],
    queryFn: () => fetchStudentEnrollments(user!.id),
    enabled: Boolean(user?.id && profile?.role === 'student'),
  });

  const form = useForm<ApplicationFormValues>({
    resolver: zodResolver(applicationSchema),
    mode: 'onBlur',
    defaultValues: { motivation: '', portfolio_url: profile?.github_url || '' },
  });

  const applyMutation = useMutation({
    mutationFn: (values: ApplicationFormValues) =>
      applyToInternship({
        internship_id: data!.internship.id,
        student_id: user!.id,
        motivation: values.motivation,
        portfolio_url: values.portfolio_url,
      }),
    onSuccess: () => {
      toast.success('Application submitted successfully.');
      setApplyOpen(false);
      form.reset();
      queryClient.invalidateQueries({ queryKey: ['student-applications', user?.id] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  if (isLoading) return <LoadingState label="Loading internship details..." />;
  if (!data) {
    return (
      <div className="container py-16">
        <EmptyState
          title="Internship not found"
          description="This program may have been archived or the URL is incorrect."
          action={
            <Button asChild variant="outline">
              <Link to="/internships">Back to Internships</Link>
            </Button>
          }
        />
      </div>
    );
  }

  const { internship, modules, tasks } = data;
  const existingApp = myApps.find((a) => a.internship_id === internship.id);
  const existingEnrollment = myEnrollments.find((e) => e.internship_id === internship.id);
  const requiresPremiumUpgrade = internship.access_tier === 'premium' && planTier !== 'premium';
  const seatsLeft =
    internship.capacity != null
      ? Math.max(0, internship.capacity - (internship.enrolled_count || 0))
      : null;

  return (
    <div className="container py-10">
      <Link
        to="/internships"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Internships
      </Link>

      <div className="mt-6 grid gap-8 lg:grid-cols-12">
        {/* Left Main Content */}
        <div className="space-y-8 lg:col-span-8">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={internship.access_tier} />
              <StatusBadge status={internship.level} />
              {internship.category?.name && (
                <Badge variant="outline">{internship.category.name}</Badge>
              )}
              {internship.is_sample_data && (
                <Badge variant="outline" className="text-muted-foreground">
                  Sample Program
                </Badge>
              )}
            </div>
            <h1 className="mt-3 text-3xl font-bold tracking-tight">{internship.title}</h1>
            <p className="mt-3 text-base leading-relaxed text-muted-foreground">
              {internship.description}
            </p>
          </div>

          {/* Learning Objectives */}
          {internship.learning_objectives?.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Learning Objectives</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="grid gap-2.5 sm:grid-cols-2">
                  {internship.learning_objectives.map((obj, i) => (
                    <li key={i} className="flex items-start gap-2.5 text-sm">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                      <span>{obj}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          {/* Weekly Curriculum */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-primary" />
                Weekly Curriculum ({modules.length} modules)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {modules.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Curriculum modules will be visible once published by the program administrator.
                </p>
              ) : (
                modules.map((mod) => (
                  <div
                    key={mod.id}
                    className="rounded-lg border border-border bg-muted/20 p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold">{mod.title}</h3>
                      <Badge variant="secondary">Week {mod.week_number}</Badge>
                    </div>
                    {mod.description && (
                      <p className="mt-1.5 text-sm text-muted-foreground">{mod.description}</p>
                    )}
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          {/* Tasks & Deliverables */}
          <Card>
            <CardHeader>
              <CardTitle>Tasks &amp; Deliverables ({tasks.length})</CardTitle>
              <CardDescription>
                Each task is reviewed by an assigned mentor using structured grading rubrics.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {tasks.length === 0 ? (
                <p className="text-sm text-muted-foreground">No tasks published yet.</p>
              ) : (
                tasks.map((task, idx) => (
                  <div key={task.id} className="rounded-lg border border-border p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-sm font-semibold">
                        {idx + 1}. {task.title}
                      </div>
                      <div className="flex items-center gap-1.5">
                        {task.is_mandatory && <Badge variant="secondary">Mandatory</Badge>}
                        {task.is_final_project && <Badge variant="premium">Final Project</Badge>}
                      </div>
                    </div>
                    <p className="mt-1.5 text-sm text-muted-foreground">{task.description}</p>
                    {task.deliverables?.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {task.deliverables.map((d, di) => (
                          <Badge key={di} variant="outline" className="text-xs font-normal">
                            {d}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          {/* Evaluation & Certificate Criteria */}
          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Evaluation Criteria</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  {(internship.evaluation_criteria || []).map((c, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                      <span>{c}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Award className="h-4 w-4 text-primary" />
                  Certificate Eligibility
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  {internship.completion_criteria?.require_all_mandatory_tasks && (
                    <li className="flex items-center gap-2">
                      <ShieldCheck className="h-4 w-4 text-success" />
                      All mandatory tasks approved
                    </li>
                  )}
                  {internship.completion_criteria?.require_final_project && (
                    <li className="flex items-center gap-2">
                      <ShieldCheck className="h-4 w-4 text-success" />
                      Final project submitted &amp; passed
                    </li>
                  )}
                  {internship.completion_criteria?.min_average_score_pct > 0 && (
                    <li className="flex items-center gap-2">
                      <ShieldCheck className="h-4 w-4 text-success" />
                      Minimum {internship.completion_criteria.min_average_score_pct}% average score
                    </li>
                  )}
                  {internship.completion_criteria?.require_mentor_recommendation && (
                    <li className="flex items-center gap-2">
                      <ShieldCheck className="h-4 w-4 text-success" />
                      Mentor completion recommendation
                    </li>
                  )}
                  <li className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-success" />
                    Final administrator approval
                  </li>
                </ul>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Right Sticky Action Card */}
        <div className="lg:col-span-4">
          <Card className="sticky top-24">
            <CardHeader>
              <CardTitle>Program Overview</CardTitle>
              <CardDescription>{internship.eligibility}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="space-y-2.5 text-sm">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-muted-foreground">
                    <Clock className="h-4 w-4" /> Duration
                  </span>
                  <span className="font-medium">{internship.duration_weeks} weeks</span>
                </div>
                {seatsLeft !== null && (
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-muted-foreground">
                      <Users className="h-4 w-4" /> Available Seats
                    </span>
                    <span className="font-medium">
                      {seatsLeft} / {internship.capacity}
                    </span>
                  </div>
                )}
                {internship.application_deadline && (
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-muted-foreground">
                      <Calendar className="h-4 w-4" /> Deadline
                    </span>
                    <span className="font-medium">
                      {formatDate(internship.application_deadline)}
                    </span>
                  </div>
                )}
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Required Skills
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {(internship.required_skills || []).map((s) => (
                    <Badge key={s} variant="secondary">
                      {s}
                    </Badge>
                  ))}
                </div>
              </div>

              <div className="border-t border-border pt-4">
                {existingEnrollment ? (
                  <Button asChild className="w-full">
                    <Link to={`/student/workspace/${existingEnrollment.id}`}>
                      Open Internship Workspace
                    </Link>
                  </Button>
                ) : existingApp ? (
                  <div className="space-y-2 text-center">
                    <div className="flex items-center justify-center gap-2 text-sm">
                      <span className="text-muted-foreground">Application Status:</span>
                      <StatusBadge status={existingApp.status} />
                    </div>
                    <Button asChild variant="outline" className="w-full">
                      <Link to="/student/applications">Track Application</Link>
                    </Button>
                  </div>
                ) : !user ? (
                  <Button
                    className="w-full"
                    onClick={() =>
                      navigate('/auth/register', { state: { from: `/internships/${internship.slug}` } })
                    }
                  >
                    Sign Up to Apply
                  </Button>
                ) : profile?.role !== 'student' ? (
                  <p className="text-center text-xs text-muted-foreground">
                    Signed in as {profile?.role}. Applications are submitted by student accounts.
                  </p>
                ) : requiresPremiumUpgrade ? (
                  <div className="space-y-3">
                    <div className="rounded-md border border-indigo-200 bg-indigo-50 p-3 text-xs text-indigo-900">
                      <div className="flex items-center gap-1.5 font-semibold">
                        <Lock className="h-3.5 w-3.5" />
                        Premium Cohort Access Required
                      </div>
                      <p className="mt-1">
                        Online checkout is currently disabled. Contact an administrator or view our
                        plan details to learn how Premium access is granted.
                      </p>
                    </div>
                    <Button asChild variant="outline" className="w-full">
                      <Link to="/pricing">View Premium Plan Info</Link>
                    </Button>
                  </div>
                ) : (
                  <Button className="w-full" onClick={() => setApplyOpen(true)}>
                    Apply to This Internship
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Application Dialog */}
      <Dialog open={applyOpen} onOpenChange={setApplyOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Apply to {internship.title}</DialogTitle>
            <DialogDescription>
              Tell the review team why you want to join this track and share relevant work.
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={form.handleSubmit((vals) => applyMutation.mutate(vals))}
            className="space-y-4"
            noValidate
          >
            <div className="space-y-1.5">
              <Label htmlFor="apply-motivation">
                Why are you interested in this internship? <span aria-hidden="true">*</span>
              </Label>
              <Textarea
                id="apply-motivation"
                rows={4}
                placeholder="Share your background, relevant coursework or projects, and what you aim to build..."
                aria-invalid={Boolean(form.formState.errors.motivation)}
                {...form.register('motivation')}
              />
              {form.formState.errors.motivation && (
                <p role="alert" className="text-xs text-destructive">
                  {form.formState.errors.motivation.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="apply-portfolio">GitHub / Portfolio URL (optional)</Label>
              <Input
                id="apply-portfolio"
                type="url"
                placeholder="https://github.com/yourusername"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                aria-invalid={Boolean(form.formState.errors.portfolio_url)}
                {...form.register('portfolio_url')}
              />
              {form.formState.errors.portfolio_url && (
                <p role="alert" className="text-xs text-destructive">
                  {form.formState.errors.portfolio_url.message}
                </p>
              )}
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setApplyOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={applyMutation.isPending}>
                {applyMutation.isPending ? 'Submitting...' : 'Submit Application'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import {
  ArrowLeft,
  Award,
  BookOpen,
  CheckCircle2,
  Circle,
  Download,
  ExternalLink,
  FileUp,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { StatusBadge } from '@/components/ui/status-badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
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
import { useAuth } from '@/context/AuthContext';
import { fetchStudentWorkspace, submitTaskAssignment } from '@/services/api';
import { submissionSchema } from '@/lib/validators';
import { evaluateCompletionEligibility } from '@/lib/workflow-rules';
import { downloadCertificatePdf } from '@/lib/certificate-pdf';
import { getPrivateSignedUrl } from '@/lib/supabase';
import { formatDate, formatDateTime } from '@/lib/utils';
import type { InternshipTask, TaskSubmission } from '@/types/database';
import type { z } from 'zod';

type SubmissionFormValues = z.infer<typeof submissionSchema>;

export function InternshipWorkspacePage() {
  const { enrollmentId } = useParams<{ enrollmentId: string }>();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [activeTask, setActiveTask] = useState<InternshipTask | null>(null);
  const [resubmitTarget, setResubmitTarget] = useState<TaskSubmission | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['student-workspace', enrollmentId],
    queryFn: () => fetchStudentWorkspace(enrollmentId!),
    enabled: Boolean(enrollmentId),
  });

  const form = useForm<SubmissionFormValues>({
    resolver: zodResolver(submissionSchema),
    mode: 'onBlur',
    defaultValues: { submission_url: '', repository_url: '', notes: '', hasFile: false },
  });

  const submitMutation = useMutation({
    mutationFn: (values: SubmissionFormValues) =>
      submitTaskAssignment({
        task_id: activeTask!.id,
        enrollment_id: enrollmentId!,
        student_id: user!.id,
        submission_url: values.submission_url,
        repository_url: values.repository_url,
        notes: values.notes,
        file: selectedFile,
        existingSubmissionId: resubmitTarget?.id,
        existingVersion: resubmitTarget?.version,
      }),
    onSuccess: () => {
      toast.success(resubmitTarget ? 'Assignment resubmitted for review.' : 'Assignment submitted.');
      setActiveTask(null);
      setResubmitTarget(null);
      setSelectedFile(null);
      form.reset();
      queryClient.invalidateQueries({ queryKey: ['student-workspace', enrollmentId] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  if (isLoading || !data) return <LoadingState label="Opening internship workspace..." />;

  const { enrollment, modules, tasks, submissions, certificate } = data;
  const internship = enrollment.internship!;

  const latestSubmissionByTask = new Map<string, TaskSubmission>();
  for (const sub of submissions) {
    if (!latestSubmissionByTask.has(sub.task_id)) {
      latestSubmissionByTask.set(sub.task_id, sub);
    }
  }

  const eligibility = evaluateCompletionEligibility({
    tasks,
    submissions,
    criteria: internship.completion_criteria,
    mentorRecommended: enrollment.mentor_recommended_completion,
  });

  const openSubmitDialog = (task: InternshipTask, existing?: TaskSubmission) => {
    setActiveTask(task);
    setResubmitTarget(existing || null);
    setSelectedFile(null);
    form.reset({
      submission_url: existing?.submission_url || '',
      repository_url: existing?.repository_url || '',
      notes: existing?.notes || '',
      hasFile: false,
    });
  };

  const handleOpenFile = async (path: string) => {
    try {
      const url = await getPrivateSignedUrl('submissions', path);
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to open file');
    }
  };

  return (
    <div className="space-y-6">
      <Link
        to="/student/internships"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to My Internships
      </Link>

      {/* Workspace Header */}
      <Card>
        <CardContent className="flex flex-col justify-between gap-4 pt-6 md:flex-row md:items-center">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={enrollment.status} />
              <StatusBadge status={internship.access_tier} />
              <Badge variant="outline">{internship.duration_weeks} weeks</Badge>
            </div>
            <h1 className="text-2xl font-bold tracking-tight">{internship.title}</h1>
            <p className="text-sm text-muted-foreground">
              Started {formatDate(enrollment.started_at)}
              {enrollment.completed_at ? ` · Completed ${formatDate(enrollment.completed_at)}` : ''}
            </p>
          </div>

          <div className="w-full space-y-2 md:w-64">
            <div className="flex justify-between text-xs font-medium">
              <span className="text-muted-foreground">Overall Completion</span>
              <span>{enrollment.progress_percentage}%</span>
            </div>
            <Progress value={enrollment.progress_percentage} />
            <p className="text-xs text-muted-foreground">
              {eligibility.mandatoryApproved} / {eligibility.mandatoryTotal} mandatory tasks
              approved
            </p>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="tasks">
        <TabsList>
          <TabsTrigger value="tasks">Tasks &amp; Submissions ({tasks.length})</TabsTrigger>
          <TabsTrigger value="modules">Learning Modules ({modules.length})</TabsTrigger>
          <TabsTrigger value="completion">Completion &amp; Certificate</TabsTrigger>
        </TabsList>

        {/* TASKS TAB */}
        <TabsContent value="tasks" className="space-y-4">
          {tasks.map((task, idx) => {
            const sub = latestSubmissionByTask.get(task.id);
            const status = sub?.status || 'assigned';
            const latestReview = sub?.reviews?.[sub.reviews.length - 1];
            const canSubmit = status === 'assigned' && enrollment.status === 'active';
            const canResubmit = status === 'changes_requested' && enrollment.status === 'active';

            return (
              <Card key={task.id} className={task.is_final_project ? 'border-primary/40' : ''}>
                <CardHeader>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <CardTitle>
                          {idx + 1}. {task.title}
                        </CardTitle>
                        {task.is_mandatory && <Badge variant="secondary">Mandatory</Badge>}
                        {task.is_final_project && <Badge variant="premium">Final Project</Badge>}
                      </div>
                      <CardDescription className="mt-1">{task.description}</CardDescription>
                    </div>
                    <StatusBadge status={status} />
                  </div>
                </CardHeader>

                <CardContent className="space-y-4">
                  {task.instructions && (
                    <div className="rounded-md bg-muted/40 p-3 text-sm text-foreground">
                      <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Instructions
                      </div>
                      <p className="mt-1 whitespace-pre-line">{task.instructions}</p>
                    </div>
                  )}

                  {task.deliverables?.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 text-xs">
                      <span className="font-medium text-muted-foreground">Deliverables:</span>
                      {task.deliverables.map((d, i) => (
                        <Badge key={i} variant="outline" className="font-normal">
                          {d}
                        </Badge>
                      ))}
                    </div>
                  )}

                  {sub && (
                    <div className="space-y-2 rounded-md border border-border p-3 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-foreground">
                          Submission v{sub.version} &middot; {formatDateTime(sub.submitted_at)}
                        </span>
                        <div className="flex flex-wrap gap-2">
                          {sub.submission_url && (
                            <a
                              href={sub.submission_url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-primary hover:underline"
                            >
                              Live / Doc Link <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                          {sub.repository_url && (
                            <a
                              href={sub.repository_url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-primary hover:underline"
                            >
                              Repository <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                          {sub.file_path && (
                            <button
                              type="button"
                              onClick={() => handleOpenFile(sub.file_path!)}
                              className="inline-flex items-center gap-1 text-primary hover:underline"
                            >
                              {sub.file_name || 'Attached File'}{' '}
                              <ExternalLink className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                      </div>

                      {latestReview && (
                        <div className="mt-2 rounded-md bg-accent/50 p-3">
                          <div className="flex items-center justify-between font-semibold text-foreground">
                            <span>
                              Mentor Feedback ({latestReview.reviewer?.full_name || 'Mentor'})
                            </span>
                            <span>
                              Score: {latestReview.total_score} / {latestReview.max_score}
                            </span>
                          </div>
                          <p className="mt-1 text-muted-foreground">{latestReview.feedback}</p>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="flex justify-end">
                    {canSubmit && (
                      <Button size="sm" onClick={() => openSubmitDialog(task)}>
                        <Send className="h-3.5 w-3.5" />
                        Submit Assignment
                      </Button>
                    )}
                    {canResubmit && (
                      <Button size="sm" onClick={() => openSubmitDialog(task, sub)}>
                        <Send className="h-3.5 w-3.5" />
                        Resubmit Updated Work
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </TabsContent>

        {/* LEARNING MODULES TAB */}
        <TabsContent value="modules" className="space-y-4">
          {modules.length === 0 ? (
            <Card>
              <CardContent className="py-10 text-center text-sm text-muted-foreground">
                No learning modules listed for this program yet.
              </CardContent>
            </Card>
          ) : (
            modules.map((mod) => (
              <Card key={mod.id}>
                <CardHeader>
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle className="flex items-center gap-2">
                      <BookOpen className="h-4 w-4 text-primary" />
                      {mod.title}
                    </CardTitle>
                    <Badge variant="secondary">Week {mod.week_number}</Badge>
                  </div>
                  {mod.description && <CardDescription>{mod.description}</CardDescription>}
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                  {mod.content_markdown && (
                    <p className="whitespace-pre-line leading-relaxed text-muted-foreground">
                      {mod.content_markdown}
                    </p>
                  )}
                  {mod.resource_links?.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-2">
                      {mod.resource_links.map((r, i) => (
                        <a
                          key={i}
                          href={r.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-md border border-border bg-muted/30 px-3 py-1.5 text-xs font-medium text-primary hover:bg-muted"
                        >
                          {r.label}
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>

        {/* COMPLETION & CERTIFICATE TAB */}
        <TabsContent value="completion" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-primary" />
                Completion Requirements Checklist
              </CardTitle>
              <CardDescription>
                Certificates are issued only after every configured criterion below is satisfied and
                approved.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex items-center gap-2.5">
                {eligibility.mandatoryApproved >= eligibility.mandatoryTotal &&
                eligibility.mandatoryTotal > 0 ? (
                  <CheckCircle2 className="h-4 w-4 text-success" />
                ) : (
                  <Circle className="h-4 w-4 text-muted-foreground" />
                )}
                <span>
                  Mandatory tasks approved ({eligibility.mandatoryApproved}/
                  {eligibility.mandatoryTotal})
                </span>
              </div>

              <div className="flex items-center gap-2.5">
                {eligibility.finalProjectApproved ? (
                  <CheckCircle2 className="h-4 w-4 text-success" />
                ) : (
                  <Circle className="h-4 w-4 text-muted-foreground" />
                )}
                <span>Final project submitted and approved</span>
              </div>

              <div className="flex items-center gap-2.5">
                {eligibility.averageScorePct !== null &&
                eligibility.averageScorePct >=
                  (internship.completion_criteria?.min_average_score_pct || 0) ? (
                  <CheckCircle2 className="h-4 w-4 text-success" />
                ) : (
                  <Circle className="h-4 w-4 text-muted-foreground" />
                )}
                <span>
                  Minimum evaluation score ({internship.completion_criteria?.min_average_score_pct}
                  %) &mdash; Current:{' '}
                  {eligibility.averageScorePct !== null ? `${eligibility.averageScorePct}%` : 'N/A'}
                </span>
              </div>

              <div className="flex items-center gap-2.5">
                {enrollment.mentor_recommended_completion ? (
                  <CheckCircle2 className="h-4 w-4 text-success" />
                ) : (
                  <Circle className="h-4 w-4 text-muted-foreground" />
                )}
                <span>Assigned mentor completion recommendation</span>
              </div>

              <div className="flex items-center gap-2.5">
                {enrollment.admin_approved_completion ? (
                  <CheckCircle2 className="h-4 w-4 text-success" />
                ) : (
                  <Circle className="h-4 w-4 text-muted-foreground" />
                )}
                <span>Administrator approval &amp; certificate issuance</span>
              </div>
            </CardContent>
          </Card>

          {certificate && (
            <Card className="border-emerald-200 bg-emerald-50/30">
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CardTitle className="flex items-center gap-2">
                    <Award className="h-5 w-5 text-success" />
                    Your Completion Certificate is Ready
                  </CardTitle>
                  <StatusBadge status={certificate.status} />
                </div>
                <CardDescription className="font-mono text-xs">
                  Certificate ID: {certificate.certificate_number}
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-3">
                <Button onClick={() => downloadCertificatePdf(certificate)}>
                  <Download className="h-4 w-4" />
                  Download PDF Certificate
                </Button>
                <Button asChild variant="outline">
                  <Link to={`/verify/${certificate.verification_id}`}>
                    Open Public Verification Page
                  </Link>
                </Button>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      {/* Assignment Submission Dialog */}
      <Dialog open={Boolean(activeTask)} onOpenChange={(open) => !open && setActiveTask(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {resubmitTarget ? 'Resubmit Assignment' : 'Submit Assignment'}
            </DialogTitle>
            <DialogDescription>{activeTask?.title}</DialogDescription>
          </DialogHeader>

          <form
            onSubmit={form.handleSubmit((vals) => submitMutation.mutate(vals))}
            className="space-y-4"
            noValidate
          >
            <div className="space-y-1.5">
              <Label htmlFor="sub-repo">GitHub / Git Repository URL</Label>
              <Input
                id="sub-repo"
                type="url"
                placeholder="https://github.com/username/project"
                autoCorrect="off"
                autoCapitalize="none"
                {...form.register('repository_url')}
              />
              {form.formState.errors.repository_url && (
                <p role="alert" className="text-xs text-destructive">
                  {form.formState.errors.repository_url.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="sub-url">Deployed App / Document URL</Label>
              <Input
                id="sub-url"
                type="url"
                placeholder="https://my-project.pages.dev"
                autoCorrect="off"
                autoCapitalize="none"
                {...form.register('submission_url')}
              />
              {form.formState.errors.submission_url && (
                <p role="alert" className="text-xs text-destructive">
                  {form.formState.errors.submission_url.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="sub-file">Upload Supporting File (PDF, ZIP, PNG, MD — max 10 MB)</Label>
              <label
                htmlFor="sub-file"
                className="flex cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed border-input bg-muted/20 px-4 py-3 text-xs font-medium hover:bg-muted/40"
              >
                <FileUp className="h-4 w-4 text-primary" />
                <span>{selectedFile ? selectedFile.name : 'Choose a file (optional)'}</span>
              </label>
              <input
                id="sub-file"
                type="file"
                className="sr-only"
                onChange={(e) => {
                  const f = e.target.files?.[0] || null;
                  setSelectedFile(f);
                  form.setValue('hasFile', Boolean(f));
                }}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="sub-notes">Submission Notes for Mentor</Label>
              <Textarea
                id="sub-notes"
                rows={3}
                placeholder="Summarize what you built, test instructions, or changes made..."
                {...form.register('notes')}
              />
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setActiveTask(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={submitMutation.isPending}>
                {submitMutation.isPending ? 'Uploading...' : 'Submit for Review'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

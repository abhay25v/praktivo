import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ClipboardCheck, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/ui/status-badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { EmptyState } from '@/components/ui/empty-state';
import { LoadingState } from '@/components/ui/loading-state';
import { useAuth } from '@/context/AuthContext';
import { fetchMentorDashboardData, reviewSubmission } from '@/services/api';
import { getPrivateSignedUrl } from '@/lib/supabase';
import { formatDateTime } from '@/lib/utils';
import type { ReviewDecision, RubricScoreEntry, TaskSubmission } from '@/types/database';

export function MentorReviewsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [selectedSub, setSelectedSub] = useState<TaskSubmission | null>(null);
  const [decision, setDecision] = useState<ReviewDecision>('approved');
  const [feedback, setFeedback] = useState('');
  const [rubricScores, setRubricScores] = useState<RubricScoreEntry[]>([]);

  const { data, isLoading } = useQuery({
    queryKey: ['mentor-dashboard', user?.id],
    queryFn: () => fetchMentorDashboardData(user!.id),
    enabled: Boolean(user?.id),
  });

  const reviewMutation = useMutation({
    mutationFn: () =>
      reviewSubmission({
        submission: selectedSub!,
        reviewerId: user!.id,
        decision,
        rubricScores,
        feedback,
      }),
    onSuccess: () => {
      toast.success('Evaluation saved and student notified.');
      setSelectedSub(null);
      setFeedback('');
      queryClient.invalidateQueries({ queryKey: ['mentor-dashboard', user?.id] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const openReviewModal = (sub: TaskSubmission) => {
    setSelectedSub(sub);
    setDecision('approved');
    setFeedback('');
    const taskRubric = sub.task?.rubric?.length
      ? sub.task.rubric
      : [
          { criterion: 'Correctness & Functionality', max_points: 40 },
          { criterion: 'Code / Work Quality', max_points: 30 },
          { criterion: 'Documentation & Clarity', max_points: 30 },
        ];
    setRubricScores(
      taskRubric.map((r) => ({
        criterion: r.criterion,
        score: Math.round(r.max_points * 0.8),
        max_points: r.max_points,
      }))
    );
  };

  const handleOpenFile = async (path: string) => {
    try {
      const url = await getPrivateSignedUrl('submissions', path);
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to open file');
    }
  };

  if (isLoading || !data) return <LoadingState label="Loading submission queue..." />;

  const pending = data.submissions.filter((s) => ['submitted', 'under_review'].includes(s.status));
  const evaluated = data.submissions.filter((s) =>
    ['approved', 'changes_requested'].includes(s.status)
  );

  const renderTable = (items: TaskSubmission[], isPendingTab: boolean) =>
    items.length === 0 ? (
      <EmptyState
        icon={<ClipboardCheck className="h-5 w-5" />}
        title={isPendingTab ? 'No pending submissions' : 'No evaluation history yet'}
        description={
          isPendingTab
            ? 'Assigned student submissions will appear here when ready for review.'
            : 'Completed evaluations will be logged here.'
        }
      />
    ) : (
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Student</TableHead>
            <TableHead>Task</TableHead>
            <TableHead>Submitted</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((sub) => (
            <TableRow key={sub.id}>
              <TableCell>
                <div className="font-medium">{sub.student?.full_name || sub.student?.email}</div>
                <div className="text-xs text-muted-foreground">v{sub.version}</div>
              </TableCell>
              <TableCell>
                <div className="font-medium">{sub.task?.title || 'Task'}</div>
                <div className="text-xs text-muted-foreground">
                  {sub.enrollment?.internship?.title}
                </div>
              </TableCell>
              <TableCell className="text-xs text-muted-foreground">
                {formatDateTime(sub.submitted_at)}
              </TableCell>
              <TableCell>
                <StatusBadge status={sub.status} />
              </TableCell>
              <TableCell className="text-right">
                <Button size="sm" variant={isPendingTab ? 'default' : 'outline'} onClick={() => openReviewModal(sub)}>
                  {isPendingTab ? 'Evaluate' : 'View / Re-review'}
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    );

  const totalScore = rubricScores.reduce((acc, r) => acc + Number(r.score || 0), 0);
  const maxScore = rubricScores.reduce((acc, r) => acc + Number(r.max_points || 0), 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Submission Reviews</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Evaluate assigned student work against rubrics and provide actionable feedback.
        </p>
      </div>

      <Tabs defaultValue="pending">
        <TabsList>
          <TabsTrigger value="pending">Pending ({pending.length})</TabsTrigger>
          <TabsTrigger value="history">Evaluation History ({evaluated.length})</TabsTrigger>
        </TabsList>
        <TabsContent value="pending">{renderTable(pending, true)}</TabsContent>
        <TabsContent value="history">{renderTable(evaluated, false)}</TabsContent>
      </Tabs>

      {/* Evaluation Dialog */}
      <Dialog open={Boolean(selectedSub)} onOpenChange={(o) => !o && setSelectedSub(null)}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Evaluate Submission</DialogTitle>
            <DialogDescription>
              {selectedSub?.student?.full_name} &middot; {selectedSub?.task?.title} (v
              {selectedSub?.version})
            </DialogDescription>
          </DialogHeader>

          {selectedSub && (
            <div className="space-y-4">
              {/* Student Artifacts */}
              <div className="space-y-2 rounded-md border border-border bg-muted/30 p-3 text-xs">
                <div className="font-semibold text-foreground">Submitted Deliverables</div>
                <div className="flex flex-wrap gap-3">
                  {selectedSub.repository_url && (
                    <a
                      href={selectedSub.repository_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-primary hover:underline"
                    >
                      Repository <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                  {selectedSub.submission_url && (
                    <a
                      href={selectedSub.submission_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-primary hover:underline"
                    >
                      Live / Doc URL <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                  {selectedSub.file_path && (
                    <button
                      type="button"
                      onClick={() => handleOpenFile(selectedSub.file_path!)}
                      className="inline-flex items-center gap-1 text-primary hover:underline"
                    >
                      {selectedSub.file_name || 'Attached File'} <ExternalLink className="h-3 w-3" />
                    </button>
                  )}
                </div>
                {selectedSub.notes && (
                  <p className="text-muted-foreground">Student notes: {selectedSub.notes}</p>
                )}
              </div>

              {/* Rubric Scoring */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span>Evaluation Rubric</span>
                  <span>
                    Total: {totalScore} / {maxScore}
                  </span>
                </div>
                {rubricScores.map((r, idx) => (
                  <div key={idx} className="grid grid-cols-12 items-center gap-2 text-xs">
                    <span className="col-span-8 text-foreground">{r.criterion}</span>
                    <div className="col-span-4 flex items-center gap-1.5">
                      <Input
                        type="number"
                        min={0}
                        max={r.max_points}
                        value={r.score}
                        onChange={(e) => {
                          const val = Math.min(r.max_points, Math.max(0, Number(e.target.value)));
                          setRubricScores((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, score: val } : item))
                          );
                        }}
                        className="h-8 text-xs"
                      />
                      <span className="text-muted-foreground">/ {r.max_points}</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Decision */}
              <div className="space-y-1.5">
                <Label>Review Decision</Label>
                <Select value={decision} onValueChange={(v) => setDecision(v as ReviewDecision)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="approved">Approve Submission</SelectItem>
                    <SelectItem value="changes_requested">Request Changes</SelectItem>
                    <SelectItem value="rejected">Reject (Requires Resubmission)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Feedback */}
              <div className="space-y-1.5">
                <Label htmlFor="mentor-feedback">Individual Feedback</Label>
                <Textarea
                  id="mentor-feedback"
                  rows={4}
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                  placeholder="Highlight strengths, specific improvements, and next steps..."
                />
              </div>

              <DialogFooter>
                <Button variant="outline" onClick={() => setSelectedSub(null)}>
                  Cancel
                </Button>
                <Button
                  disabled={reviewMutation.isPending || feedback.trim().length < 10}
                  onClick={() => reviewMutation.mutate()}
                >
                  {reviewMutation.isPending ? 'Saving...' : 'Submit Evaluation'}
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { CheckCircle2, ExternalLink, UserPlus, XCircle } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { EmptyState } from '@/components/ui/empty-state';
import { LoadingState } from '@/components/ui/loading-state';
import { useAuth } from '@/context/AuthContext';
import {
  approveMentorApplicationAdmin,
  assignMentorAdmin,
  fetchAllInternshipsAdmin,
  fetchMentorsAndAssignmentsAdmin,
  updateInquiryStatusAdmin,
} from '@/services/api';
import { formatDate } from '@/lib/utils';
import type { MentorInquiry } from '@/types/database';

export function AdminMentorsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [mentorId, setMentorId] = useState('');
  const [internshipId, setInternshipId] = useState('');
  const [enrollmentId, setEnrollmentId] = useState('all_cohort');

  const { data, isLoading } = useQuery({
    queryKey: ['admin-mentors'],
    queryFn: fetchMentorsAndAssignmentsAdmin,
  });

  const { data: internships = [] } = useQuery({
    queryKey: ['admin-internships'],
    queryFn: fetchAllInternshipsAdmin,
  });

  const assignMutation = useMutation({
    mutationFn: () =>
      assignMentorAdmin({
        mentor_id: mentorId,
        internship_id: internshipId,
        enrollment_id: enrollmentId === 'all_cohort' ? null : enrollmentId,
        admin_id: user!.id,
      }),
    onSuccess: () => {
      toast.success('Mentor assigned successfully.');
      setEnrollmentId('all_cohort');
      queryClient.invalidateQueries({ queryKey: ['admin-mentors'] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const approveAppMutation = useMutation({
    mutationFn: (inquiry: MentorInquiry) => approveMentorApplicationAdmin(inquiry, user!.id),
    onSuccess: () => {
      toast.success('Applicant approved and promoted to Mentor!');
      queryClient.invalidateQueries({ queryKey: ['admin-mentors'] });
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const archiveAppMutation = useMutation({
    mutationFn: (inquiryId: string) => updateInquiryStatusAdmin(inquiryId, 'archived'),
    onSuccess: () => {
      toast.success('Mentor application archived.');
      queryClient.invalidateQueries({ queryKey: ['admin-mentors'] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  if (isLoading || !data) return <LoadingState label="Loading mentor roster..." />;

  const matchingEnrollments = data.enrollments.filter(
    (e) => !internshipId || e.internship_id === internshipId
  );

  const pendingApplications = data.mentorApplications.filter((a) => a.status === 'new');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Mentors &amp; Applications</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Review incoming mentor applications, promote approved mentors, and assign them to
          internships or individual students.
        </p>
      </div>

      <Tabs defaultValue={pendingApplications.length > 0 ? 'applications' : 'assignments'}>
        <TabsList>
          <TabsTrigger value="applications">
            Mentor Applications ({pendingApplications.length} new)
          </TabsTrigger>
          <TabsTrigger value="assignments">
            Mentor Assignments ({data.assignments.length})
          </TabsTrigger>
        </TabsList>

        {/* MENTOR APPLICATIONS TAB */}
        <TabsContent value="applications" className="space-y-4">
          {data.mentorApplications.length === 0 ? (
            <EmptyState
              icon={<UserPlus className="h-5 w-5" />}
              title="No mentor applications yet"
              description="Applications submitted through the public Become a Mentor page will appear here for approval."
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Applicant</TableHead>
                  <TableHead>Expertise</TableHead>
                  <TableHead>Experience &amp; Goals</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.mentorApplications.map((app) => (
                  <TableRow key={app.id}>
                    <TableCell>
                      <div className="font-medium">{app.full_name}</div>
                      <div className="text-xs text-muted-foreground">{app.email}</div>
                      {app.linkedin_url && (
                        <a
                          href={app.linkedin_url}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-0.5 inline-flex items-center gap-1 text-xs text-primary hover:underline"
                        >
                          LinkedIn <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {app.expertise || '—'}
                    </TableCell>
                    <TableCell className="max-w-xs">
                      <p className="line-clamp-3 text-xs text-muted-foreground">{app.message}</p>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                      {formatDate(app.created_at)}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          app.status === 'reviewed'
                            ? 'success'
                            : app.status === 'archived'
                              ? 'outline'
                              : 'info'
                        }
                        className="capitalize"
                      >
                        {app.status === 'reviewed'
                          ? 'Approved'
                          : app.status === 'new'
                            ? 'Pending'
                            : 'Archived'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      {app.status === 'new' ? (
                        <div className="flex justify-end gap-1.5">
                          <Button
                            size="sm"
                            variant="success"
                            disabled={approveAppMutation.isPending}
                            onClick={() => approveAppMutation.mutate(app)}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={archiveAppMutation.isPending}
                            onClick={() => archiveAppMutation.mutate(app.id)}
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            Reject
                          </Button>
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </TabsContent>

        {/* MENTOR ASSIGNMENTS TAB */}
        <TabsContent value="assignments" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <UserPlus className="h-4 w-4 text-primary" />
                Assign Mentor
              </CardTitle>
              <CardDescription>
                Mentors only gain RLS access to enrollments explicitly assigned to them.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-4">
                <div className="space-y-1.5">
                  <Label>Mentor</Label>
                  <Select value={mentorId} onValueChange={setMentorId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select mentor" />
                    </SelectTrigger>
                    <SelectContent>
                      {data.mentors.map((m) => (
                        <SelectItem key={m.id} value={m.id}>
                          {m.profile?.full_name || m.profile?.email}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label>Internship</Label>
                  <Select value={internshipId} onValueChange={setInternshipId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select internship" />
                    </SelectTrigger>
                    <SelectContent>
                      {internships.map((i) => (
                        <SelectItem key={i.id} value={i.id}>
                          {i.title}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label>Scope (Student / Entire Cohort)</Label>
                  <Select value={enrollmentId} onValueChange={setEnrollmentId}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all_cohort">Entire Internship Cohort</SelectItem>
                      {matchingEnrollments.map((e) => (
                        <SelectItem key={e.id} value={e.id}>
                          {e.student?.full_name || e.student?.email}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex items-end">
                  <Button
                    className="w-full"
                    disabled={!mentorId || !internshipId || assignMutation.isPending}
                    onClick={() => assignMutation.mutate()}
                  >
                    {assignMutation.isPending ? 'Assigning...' : 'Assign Mentor'}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Mentor</TableHead>
                <TableHead>Internship</TableHead>
                <TableHead>Scope</TableHead>
                <TableHead>Assigned Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.assignments.map((a) => (
                <TableRow key={a.id}>
                  <TableCell className="font-medium">
                    {a.mentor?.profile?.full_name || a.mentor?.profile?.email}
                  </TableCell>
                  <TableCell>{a.internship?.title}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {a.enrollment_id
                      ? `Student: ${a.enrollment?.student?.full_name || a.enrollment?.student?.email}`
                      : 'Entire Internship Cohort'}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {formatDate(a.created_at)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TabsContent>
      </Tabs>
    </div>
  );
}

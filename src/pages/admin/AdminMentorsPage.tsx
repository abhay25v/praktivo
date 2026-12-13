import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { UserPlus } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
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
import {
  assignMentorAdmin,
  fetchAllInternshipsAdmin,
  fetchMentorsAndAssignmentsAdmin,
} from '@/services/api';
import { formatDate } from '@/lib/utils';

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

  if (isLoading || !data) return <LoadingState label="Loading mentor roster..." />;

  const matchingEnrollments = data.enrollments.filter(
    (e) => !internshipId || e.internship_id === internshipId
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Mentors &amp; Assignments</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Promote users to Mentor in the Users tab, then assign them to an internship cohort or
          individual student enrollment.
        </p>
      </div>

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
    </div>
  );
}

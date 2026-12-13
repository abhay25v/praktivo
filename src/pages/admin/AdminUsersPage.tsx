import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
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
  fetchAllUsersAdmin,
  grantUserEntitlementAdmin,
  updateUserRoleAdmin,
} from '@/services/api';
import { formatDate } from '@/lib/utils';
import type { UserRole } from '@/types/database';

export function AdminUsersPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');

  const { data: users = [], isLoading } = useQuery({
    queryKey: ['admin-users'],
    queryFn: fetchAllUsersAdmin,
  });

  const roleMutation = useMutation({
    mutationFn: ({ targetId, role }: { targetId: string; role: UserRole }) =>
      updateUserRoleAdmin(targetId, role),
    onSuccess: () => {
      toast.success('User role updated.');
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const entitlementMutation = useMutation({
    mutationFn: ({ targetId, tier }: { targetId: string; tier: 'free' | 'premium' }) =>
      grantUserEntitlementAdmin(targetId, tier, user!.id),
    onSuccess: () => {
      toast.success('Plan entitlement updated.');
    },
    onError: (err: Error) => toast.error(err.message),
  });

  if (isLoading) return <LoadingState label="Loading user directory..." />;

  const filtered = users.filter((u) => {
    const matchesRole = roleFilter === 'all' || u.role === roleFilter;
    const q = search.toLowerCase().trim();
    const matchesSearch =
      !q ||
      (u.full_name || '').toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      (u.college || '').toLowerCase().includes(q);
    return matchesRole && matchesSearch;
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Users &amp; Entitlements</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage student, mentor, and administrator roles and grant Free or Premium cohort access.
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        <Input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name, email, or college..."
          className="max-w-xs"
        />
        <Select value={roleFilter} onValueChange={setRoleFilter}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Role" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Roles</SelectItem>
            <SelectItem value="student">Students</SelectItem>
            <SelectItem value="mentor">Mentors</SelectItem>
            <SelectItem value="admin">Admins</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>User</TableHead>
            <TableHead>College</TableHead>
            <TableHead>Joined</TableHead>
            <TableHead>Role</TableHead>
            <TableHead className="text-right">Plan Access</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filtered.map((u) => (
            <TableRow key={u.id}>
              <TableCell>
                <div className="font-medium">{u.full_name || '—'}</div>
                <div className="text-xs text-muted-foreground">{u.email}</div>
              </TableCell>
              <TableCell className="text-xs text-muted-foreground">{u.college || '—'}</TableCell>
              <TableCell className="text-xs text-muted-foreground">
                {formatDate(u.created_at)}
              </TableCell>
              <TableCell>
                {u.id === user?.id ? (
                  <Badge variant="premium">Admin (You)</Badge>
                ) : (
                  <Select
                    value={u.role}
                    onValueChange={(newRole) =>
                      roleMutation.mutate({ targetId: u.id, role: newRole as UserRole })
                    }
                  >
                    <SelectTrigger className="h-8 w-32 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="student">Student</SelectItem>
                      <SelectItem value="mentor">Mentor</SelectItem>
                      <SelectItem value="admin">Admin</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              </TableCell>
              <TableCell className="text-right">
                <div className="flex justify-end gap-1.5">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => entitlementMutation.mutate({ targetId: u.id, tier: 'free' })}
                  >
                    Set Free
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => entitlementMutation.mutate({ targetId: u.id, tier: 'premium' })}
                  >
                    Grant Premium
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

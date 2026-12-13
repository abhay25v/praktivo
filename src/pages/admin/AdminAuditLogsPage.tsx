import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { LoadingState } from '@/components/ui/loading-state';
import { fetchAuditLogsAdmin } from '@/services/api';
import { formatDateTime } from '@/lib/utils';

export function AdminAuditLogsPage() {
  const [search, setSearch] = useState('');

  const { data: logs = [], isLoading } = useQuery({
    queryKey: ['admin-audit-logs'],
    queryFn: () => fetchAuditLogsAdmin(150),
  });

  if (isLoading) return <LoadingState label="Loading audit trail..." />;

  const filtered = logs.filter((l) => {
    const q = search.toLowerCase().trim();
    return (
      !q ||
      l.action.toLowerCase().includes(q) ||
      l.entity_type.toLowerCase().includes(q) ||
      (l.actor?.email || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Audit Logs</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Immutable trail of administrative approvals, role updates, and certificate issuances or
          revocations.
        </p>
      </div>

      <Input
        type="search"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Filter by action, entity, or actor email..."
        className="max-w-sm"
      />

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Timestamp</TableHead>
            <TableHead>Actor</TableHead>
            <TableHead>Action</TableHead>
            <TableHead>Entity</TableHead>
            <TableHead>Details</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filtered.map((log) => (
            <TableRow key={log.id}>
              <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                {formatDateTime(log.created_at)}
              </TableCell>
              <TableCell className="text-xs">
                <div className="font-medium">{log.actor?.full_name || 'System'}</div>
                <div className="text-muted-foreground">{log.actor_role || 'system'}</div>
              </TableCell>
              <TableCell>
                <Badge variant="outline" className="font-mono text-[11px]">
                  {log.action}
                </Badge>
              </TableCell>
              <TableCell className="text-xs text-muted-foreground">
                {log.entity_type}
              </TableCell>
              <TableCell className="max-w-xs truncate font-mono text-[11px] text-muted-foreground">
                {JSON.stringify(log.metadata || {})}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

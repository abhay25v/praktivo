import { Badge, type BadgeProps } from '@/components/ui/badge';

const STATUS_MAP: Record<string, { label: string; variant: BadgeProps['variant'] }> = {
  // Application statuses
  submitted: { label: 'Submitted', variant: 'info' },
  under_review: { label: 'Under Review', variant: 'warning' },
  accepted: { label: 'Accepted', variant: 'success' },
  waitlisted: { label: 'Waitlisted', variant: 'secondary' },
  rejected: { label: 'Rejected', variant: 'destructive' },
  withdrawn: { label: 'Withdrawn', variant: 'outline' },

  // Task submission statuses
  assigned: { label: 'Assigned', variant: 'secondary' },
  changes_requested: { label: 'Changes Requested', variant: 'warning' },
  approved: { label: 'Approved', variant: 'success' },

  // Enrollment statuses
  active: { label: 'Active', variant: 'info' },
  completed: { label: 'Completed', variant: 'success' },
  dropped: { label: 'Dropped', variant: 'outline' },
  suspended: { label: 'Suspended', variant: 'destructive' },

  // Internship statuses
  draft: { label: 'Draft', variant: 'secondary' },
  published: { label: 'Published', variant: 'success' },
  archived: { label: 'Archived', variant: 'outline' },

  // Certificate statuses
  valid: { label: 'Valid', variant: 'success' },
  revoked: { label: 'Revoked', variant: 'destructive' },

  // Tier
  free: { label: 'Free', variant: 'success' },
  premium: { label: 'Premium', variant: 'premium' },

  // Difficulty
  beginner: { label: 'Beginner', variant: 'secondary' },
  intermediate: { label: 'Intermediate', variant: 'info' },
  advanced: { label: 'Advanced', variant: 'premium' },
};

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const entry = STATUS_MAP[status] || {
    label: status.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase()),
    variant: 'outline' as const,
  };
  return (
    <Badge variant={entry.variant} className={className}>
      {entry.label}
    </Badge>
  );
}

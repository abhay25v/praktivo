import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export function LoadingState({
  label = 'Loading...',
  className,
}: {
  label?: string;
  className?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn('flex flex-col items-center justify-center py-14 text-muted-foreground', className)}
    >
      <Loader2 className="h-6 w-6 animate-spin text-primary" />
      <span className="mt-2.5 text-sm">{label}</span>
    </div>
  );
}

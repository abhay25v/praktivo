import { Link } from 'react-router-dom';
import { GraduationCap } from 'lucide-react';
import { BRAND } from '@/config/brand';
import { cn } from '@/lib/utils';

export function BrandLogo({ className, to = '/' }: { className?: string; to?: string }) {
  return (
    <Link
      to={to}
      className={cn(
        'inline-flex items-center gap-2.5 text-base font-bold tracking-tight text-foreground transition-opacity hover:opacity-90',
        className
      )}
    >
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-subtle">
        <GraduationCap className="h-4 w-4" />
      </span>
      <span>{BRAND.name}</span>
    </Link>
  );
}

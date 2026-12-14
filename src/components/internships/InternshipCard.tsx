import { Link } from 'react-router-dom';
import { Calendar, Clock, Users, ArrowRight } from 'lucide-react';
import { CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { StatusBadge } from '@/components/ui/status-badge';
import { Button } from '@/components/ui/button';
import { SpotlightCard } from '@/components/motion/MotionPrimitives';
import { formatDate } from '@/lib/utils';
import type { Internship } from '@/types/database';

export function InternshipCard({
  internship,
  matchReason,
}: {
  internship: Internship;
  matchReason?: string;
}) {
  const seatsLeft =
    internship.capacity != null
      ? Math.max(0, internship.capacity - (internship.enrolled_count || 0))
      : null;

  return (
    <SpotlightCard className="group flex h-full flex-col">
      <div className="flex h-full flex-col">
        <CardHeader className="space-y-3 pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <StatusBadge status={internship.access_tier} />
              <StatusBadge status={internship.level} />
              {internship.is_sample_data && (
                <Badge variant="outline" className="text-[11px] text-muted-foreground">
                  Sample Program
                </Badge>
              )}
            </div>
            {internship.category?.name && (
              <span className="text-xs font-medium text-muted-foreground">
                {internship.category.name}
              </span>
            )}
          </div>

          <div>
            <Link
              to={`/internships/${internship.slug}`}
              className="text-base font-semibold leading-snug text-foreground transition-colors group-hover:text-primary"
            >
              {internship.title}
            </Link>
            <p className="mt-1.5 line-clamp-2 text-sm text-muted-foreground">
              {internship.short_description}
            </p>
          </div>

          {matchReason && (
            <div className="rounded-md bg-accent px-2.5 py-1.5 text-xs font-medium text-accent-foreground">
              {matchReason}
            </div>
          )}
        </CardHeader>

        <CardContent className="flex-1 space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {(internship.required_skills || []).slice(0, 4).map((skill) => (
              <Badge key={skill} variant="secondary" className="font-normal">
                {skill}
              </Badge>
            ))}
            {(internship.required_skills?.length || 0) > 4 && (
              <Badge variant="outline" className="font-normal text-muted-foreground">
                +{internship.required_skills.length - 4} more
              </Badge>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2 border-t border-border pt-3 text-xs text-muted-foreground">
            <div className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 shrink-0" />
              <span>{internship.duration_weeks} weeks</span>
            </div>
            {seatsLeft !== null && (
              <div className="flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 shrink-0" />
                <span>{seatsLeft} seats left</span>
              </div>
            )}
            {internship.application_deadline && (
              <div className="col-span-2 flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 shrink-0" />
                <span>Apply by {formatDate(internship.application_deadline)}</span>
              </div>
            )}
          </div>
        </CardContent>

        <CardFooter className="pt-0">
          <Button asChild variant="outline" className="w-full justify-between group-hover:border-primary/40">
            <Link to={`/internships/${internship.slug}`}>
              <span>View Program Details</span>
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
            </Link>
          </Button>
        </CardFooter>
      </div>
    </SpotlightCard>
  );
}

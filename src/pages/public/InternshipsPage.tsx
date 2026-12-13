import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, SlidersHorizontal, Compass } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { InternshipCard } from '@/components/internships/InternshipCard';
import { EmptyState } from '@/components/ui/empty-state';
import { LoadingState } from '@/components/ui/loading-state';
import { fetchCategories, fetchPublishedInternships, fetchSkills } from '@/services/api';

const PAGE_SIZE = 9;

export function InternshipsPage() {
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('all');
  const [level, setLevel] = useState('all');
  const [tier, setTier] = useState('all');
  const [skill, setSkill] = useState('all');
  const [maxWeeks, setMaxWeeks] = useState('all');
  const [page, setPage] = useState(1);

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: fetchCategories,
  });

  const { data: skills = [] } = useQuery({
    queryKey: ['skills'],
    queryFn: fetchSkills,
  });

  const { data: internships = [], isLoading } = useQuery({
    queryKey: ['internships', { search, categoryId, level, tier, skill, maxWeeks }],
    queryFn: () =>
      fetchPublishedInternships({
        search,
        categoryId,
        level,
        tier,
        skill,
        maxWeeks: maxWeeks === 'all' ? undefined : Number(maxWeeks),
      }),
  });

  const totalPages = Math.max(1, Math.ceil(internships.length / PAGE_SIZE));
  const paginated = useMemo(
    () => internships.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    [internships, page]
  );

  const resetFilters = () => {
    setSearch('');
    setCategoryId('all');
    setLevel('all');
    setTier('all');
    setSkill('all');
    setMaxWeeks('all');
    setPage(1);
  };

  return (
    <div className="container py-10">
      <div className="max-w-2xl">
        <h1 className="text-3xl font-bold tracking-tight">Explore Internships</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Filter structured virtual internships by domain, skills, duration, difficulty, and access
          tier.
        </p>
      </div>

      {/* Semantic <search> landmark for filtering */}
      <search className="mt-6 block rounded-lg border border-border bg-card p-4 shadow-subtle">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-4">
            <label htmlFor="internship-search" className="sr-only">
              Search internships
            </label>
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              id="internship-search"
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search by title or topic..."
              className="pl-9"
              autoCorrect="off"
            />
          </div>

          <div className="md:col-span-2">
            <Select
              value={categoryId}
              onValueChange={(v) => {
                setCategoryId(v);
                setPage(1);
              }}
            >
              <SelectTrigger aria-label="Filter by domain">
                <SelectValue placeholder="Domain" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Domains</SelectItem>
                {categories.map((cat) => (
                  <SelectItem key={cat.id} value={cat.id}>
                    {cat.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="md:col-span-2">
            <Select
              value={skill}
              onValueChange={(v) => {
                setSkill(v);
                setPage(1);
              }}
            >
              <SelectTrigger aria-label="Filter by skill">
                <SelectValue placeholder="Skill" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Skills</SelectItem>
                {skills.map((s) => (
                  <SelectItem key={s.id} value={s.name}>
                    {s.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="md:col-span-2">
            <Select
              value={level}
              onValueChange={(v) => {
                setLevel(v);
                setPage(1);
              }}
            >
              <SelectTrigger aria-label="Filter by difficulty">
                <SelectValue placeholder="Level" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Levels</SelectItem>
                <SelectItem value="beginner">Beginner</SelectItem>
                <SelectItem value="intermediate">Intermediate</SelectItem>
                <SelectItem value="advanced">Advanced</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="md:col-span-2">
            <Select
              value={tier}
              onValueChange={(v) => {
                setTier(v);
                setPage(1);
              }}
            >
              <SelectTrigger aria-label="Filter by plan tier">
                <SelectValue placeholder="Plan" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Free &amp; Premium</SelectItem>
                <SelectItem value="free">Free Only</SelectItem>
                <SelectItem value="premium">Premium Only</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs text-muted-foreground">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5">
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Duration:
            </span>
            {['all', '4', '6', '8'].map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => {
                  setMaxWeeks(w);
                  setPage(1);
                }}
                className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                  maxWeeks === w
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted text-muted-foreground hover:text-foreground'
                }`}
              >
                {w === 'all' ? 'Any' : `≤ ${w} wks`}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <span>{internships.length} program(s) found</span>
            <Button variant="ghost" size="sm" onClick={resetFilters}>
              Reset filters
            </Button>
          </div>
        </div>
      </search>

      {isLoading ? (
        <LoadingState label="Loading internship programs..." />
      ) : paginated.length === 0 ? (
        <EmptyState
          className="mt-8"
          icon={<Compass className="h-5 w-5" />}
          title="No matching internships found"
          description="Try broadening your search filters or check back as new cohorts are published."
          action={
            <Button variant="outline" onClick={resetFilters}>
              Clear all filters
            </Button>
          }
        />
      ) : (
        <>
          <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {paginated.map((item) => (
              <InternshipCard key={item.id} internship={item} />
            ))}
          </div>

          {totalPages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                Previous
              </Button>
              <span className="px-3 text-sm text-muted-foreground">
                Page {page} of {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

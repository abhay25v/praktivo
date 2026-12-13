import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Plus, Pencil, Trash2, BookOpen, Layers } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { StatusBadge } from '@/components/ui/status-badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { LoadingState } from '@/components/ui/loading-state';
import { useAuth } from '@/context/AuthContext';
import {
  createCategoryAdmin,
  createModuleAdmin,
  createTaskAdmin,
  deleteInternshipAdmin,
  fetchAllInternshipsAdmin,
  fetchCategories,
  upsertInternshipAdmin,
} from '@/services/api';
import { slugify } from '@/lib/utils';
import type { AccessTier, DifficultyLevel, Internship, InternshipStatus } from '@/types/database';

export function AdminInternshipsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<Internship | null>(null);
  const [curriculumTarget, setCurriculumTarget] = useState<Internship | null>(null);
  const [categoryOpen, setCategoryOpen] = useState(false);

  // Internship Form State
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [shortDesc, setShortDesc] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [level, setLevel] = useState<DifficultyLevel>('beginner');
  const [durationWeeks, setDurationWeeks] = useState(4);
  const [accessTier, setAccessTier] = useState<AccessTier>('free');
  const [status, setStatus] = useState<InternshipStatus>('draft');
  const [capacity, setCapacity] = useState('50');
  const [skillsText, setSkillsText] = useState('');
  const [objectivesText, setObjectivesText] = useState('');
  const [evalText, setEvalText] = useState('');
  const [eligibility, setEligibility] = useState(
    'Open to university students and early-career learners.'
  );
  const [isFeatured, setIsFeatured] = useState(false);
  const [minScore, setMinScore] = useState(70);

  // Module & Task quick builder state
  const [modTitle, setModTitle] = useState('');
  const [modWeek, setModWeek] = useState(1);
  const [modContent, setModContent] = useState('');
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [taskFinal, setTaskFinal] = useState(false);

  // Category state
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');

  const { data: internships = [], isLoading } = useQuery({
    queryKey: ['admin-internships'],
    queryFn: fetchAllInternshipsAdmin,
  });

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: fetchCategories,
  });

  const openEditor = (item?: Internship) => {
    if (item) {
      setEditing(item);
      setTitle(item.title);
      setSlug(item.slug);
      setShortDesc(item.short_description);
      setDescription(item.description);
      setCategoryId(item.category_id || categories[0]?.id || '');
      setLevel(item.level);
      setDurationWeeks(item.duration_weeks);
      setAccessTier(item.access_tier);
      setStatus(item.status);
      setCapacity(item.capacity ? String(item.capacity) : '');
      setSkillsText((item.required_skills || []).join(', '));
      setObjectivesText((item.learning_objectives || []).join('\n'));
      setEvalText((item.evaluation_criteria || []).join('\n'));
      setEligibility(item.eligibility);
      setIsFeatured(item.is_featured);
      setMinScore(item.completion_criteria?.min_average_score_pct ?? 70);
    } else {
      setEditing(null);
      setTitle('');
      setSlug('');
      setShortDesc('');
      setDescription('');
      setCategoryId(categories[0]?.id || '');
      setLevel('beginner');
      setDurationWeeks(4);
      setAccessTier('free');
      setStatus('draft');
      setCapacity('50');
      setSkillsText('React, TypeScript');
      setObjectivesText('Build a structured practical project\nPass mentor rubric reviews');
      setEvalText('Correctness & Functionality (40%)\nCode Quality (30%)\nDocumentation (30%)');
      setEligibility('Open to university students and early-career learners.');
      setIsFeatured(false);
      setMinScore(70);
    }
    setEditorOpen(true);
  };

  const saveMutation = useMutation({
    mutationFn: () =>
      upsertInternshipAdmin(
        {
          id: editing?.id,
          title: title.trim(),
          slug: slug.trim() || slugify(title),
          short_description: shortDesc.trim(),
          description: description.trim(),
          category_id: categoryId || null,
          level,
          duration_weeks: Number(durationWeeks),
          access_tier: accessTier,
          status,
          capacity: capacity ? Number(capacity) : null,
          required_skills: skillsText
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          learning_objectives: objectivesText
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean),
          evaluation_criteria: evalText
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean),
          eligibility: eligibility.trim(),
          is_featured: isFeatured,
          completion_criteria: {
            require_all_mandatory_tasks: true,
            require_final_project: true,
            min_average_score_pct: Number(minScore),
            require_mentor_recommendation: true,
            require_admin_approval: true,
          },
        },
        user!.id
      ),
    onSuccess: () => {
      toast.success(editing ? 'Internship updated.' : 'Internship created.');
      setEditorOpen(false);
      queryClient.invalidateQueries({ queryKey: ['admin-internships'] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteInternshipAdmin(id, user!.id),
    onSuccess: () => {
      toast.success('Internship deleted.');
      queryClient.invalidateQueries({ queryKey: ['admin-internships'] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const addModuleMutation = useMutation({
    mutationFn: () =>
      createModuleAdmin({
        internship_id: curriculumTarget!.id,
        title: modTitle.trim(),
        description: null,
        week_number: Number(modWeek),
        sort_order: Number(modWeek),
        content_markdown: modContent.trim(),
        resource_links: [],
      }),
    onSuccess: () => {
      toast.success('Module added.');
      setModTitle('');
      setModContent('');
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const addTaskMutation = useMutation({
    mutationFn: () =>
      createTaskAdmin({
        internship_id: curriculumTarget!.id,
        module_id: null,
        title: taskTitle.trim(),
        description: taskDesc.trim(),
        instructions: taskDesc.trim(),
        deliverables: ['GitHub Repository URL', 'Live Demo or Report'],
        rubric: [
          { criterion: 'Correctness & Functionality', max_points: 40 },
          { criterion: 'Code / Work Quality', max_points: 30 },
          { criterion: 'Documentation & Clarity', max_points: 30 },
        ],
        is_mandatory: true,
        is_final_project: taskFinal,
        max_score: 100,
        due_offset_days: taskFinal ? 28 : 7,
        sort_order: taskFinal ? 99 : 1,
      }),
    onSuccess: () => {
      toast.success('Task added.');
      setTaskTitle('');
      setTaskDesc('');
      setTaskFinal(false);
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const addCategoryMutation = useMutation({
    mutationFn: () => createCategoryAdmin(catName.trim(), slugify(catName), catDesc.trim()),
    onSuccess: () => {
      toast.success('Category created.');
      setCatName('');
      setCatDesc('');
      setCategoryOpen(false);
      queryClient.invalidateQueries({ queryKey: ['categories'] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  if (isLoading) return <LoadingState label="Loading internships..." />;

  const filtered = internships.filter((i) =>
    i.title.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Internships &amp; Curriculum</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Create, publish, archive programs, configure free/premium access, and define tasks.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => setCategoryOpen(true)}>
            <Layers className="h-4 w-4" />
            New Category
          </Button>
          <Button size="sm" onClick={() => openEditor()}>
            <Plus className="h-4 w-4" />
            Create Internship
          </Button>
        </div>
      </div>

      <Input
        type="search"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Filter internships by title..."
        className="max-w-sm"
      />

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Program</TableHead>
            <TableHead>Tier</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Enrolled / Cap</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filtered.map((item) => (
            <TableRow key={item.id}>
              <TableCell>
                <div className="font-medium">{item.title}</div>
                <div className="text-xs text-muted-foreground">
                  {item.category?.name || 'Uncategorized'} &middot; {item.duration_weeks} wks
                  &middot; {item.level}
                </div>
              </TableCell>
              <TableCell>
                <StatusBadge status={item.access_tier} />
              </TableCell>
              <TableCell>
                <StatusBadge status={item.status} />
              </TableCell>
              <TableCell className="text-sm">
                {item.enrolled_count} / {item.capacity ?? '∞'}
              </TableCell>
              <TableCell className="text-right">
                <div className="flex justify-end gap-1">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setCurriculumTarget(item)}
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    Tasks
                  </Button>
                  <Button size="icon" variant="ghost" onClick={() => openEditor(item)} aria-label="Edit internship">
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="text-destructive"
                    aria-label="Delete internship"
                    onClick={() => {
                      if (window.confirm(`Delete "${item.title}"?`)) {
                        deleteMutation.mutate(item.id);
                      }
                    }}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      {/* Internship Editor Dialog */}
      <Dialog open={editorOpen} onOpenChange={setEditorOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit Internship' : 'Create Internship'}</DialogTitle>
            <DialogDescription>
              Configure program metadata, access tier, and completion criteria.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Title</Label>
              <Input
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (!editing) setSlug(slugify(e.target.value));
                }}
              />
            </div>
            <div className="space-y-1.5">
              <Label>URL Slug</Label>
              <Input value={slug} onChange={(e) => setSlug(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Category</Label>
              <Select value={categoryId} onValueChange={setCategoryId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Access Tier</Label>
              <Select value={accessTier} onValueChange={(v) => setAccessTier(v as AccessTier)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="free">Free</SelectItem>
                  <SelectItem value="premium">Premium</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select value={status} onValueChange={(v) => setStatus(v as InternshipStatus)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="published">Published</SelectItem>
                  <SelectItem value="archived">Archived</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Difficulty</Label>
              <Select value={level} onValueChange={(v) => setLevel(v as DifficultyLevel)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="beginner">Beginner</SelectItem>
                  <SelectItem value="intermediate">Intermediate</SelectItem>
                  <SelectItem value="advanced">Advanced</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1.5">
                <Label>Duration (wks)</Label>
                <Input
                  type="number"
                  min={1}
                  value={durationWeeks}
                  onChange={(e) => setDurationWeeks(Number(e.target.value))}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Capacity</Label>
                <Input value={capacity} onChange={(e) => setCapacity(e.target.value)} />
              </div>
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Short Summary</Label>
              <Input value={shortDesc} onChange={(e) => setShortDesc(e.target.value)} />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Full Description</Label>
              <Textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Required Skills (comma-separated)</Label>
              <Input value={skillsText} onChange={(e) => setSkillsText(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Learning Objectives (one per line)</Label>
              <Textarea rows={3} value={objectivesText} onChange={(e) => setObjectivesText(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Evaluation Criteria (one per line)</Label>
              <Textarea rows={3} value={evalText} onChange={(e) => setEvalText(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Min Avg Score for Certificate (%)</Label>
              <Input
                type="number"
                min={0}
                max={100}
                value={minScore}
                onChange={(e) => setMinScore(Number(e.target.value))}
              />
            </div>
            <div className="flex items-center justify-between rounded-md border border-border px-3 py-2">
              <Label htmlFor="featured-switch">Feature on Landing Page</Label>
              <Switch id="featured-switch" checked={isFeatured} onCheckedChange={setIsFeatured} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditorOpen(false)}>Cancel</Button>
            <Button disabled={saveMutation.isPending} onClick={() => saveMutation.mutate()}>
              {saveMutation.isPending ? 'Saving...' : 'Save Internship'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Curriculum & Tasks Quick Builder */}
      <Dialog open={Boolean(curriculumTarget)} onOpenChange={(o) => !o && setCurriculumTarget(null)}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Add Modules &amp; Tasks</DialogTitle>
            <DialogDescription>{curriculumTarget?.title}</DialogDescription>
          </DialogHeader>
          <div className="space-y-6">
            <div className="space-y-3 rounded-lg border border-border p-4">
              <h3 className="text-sm font-semibold">Add Learning Module</h3>
              <div className="grid grid-cols-4 gap-2">
                <Input
                  className="col-span-3"
                  placeholder="Module title (e.g. Week 1: API Design)"
                  value={modTitle}
                  onChange={(e) => setModTitle(e.target.value)}
                />
                <Input
                  type="number"
                  min={1}
                  placeholder="Week"
                  value={modWeek}
                  onChange={(e) => setModWeek(Number(e.target.value))}
                />
              </div>
              <Textarea
                rows={2}
                placeholder="Module guidance / overview..."
                value={modContent}
                onChange={(e) => setModContent(e.target.value)}
              />
              <Button
                size="sm"
                variant="outline"
                disabled={!modTitle.trim() || addModuleMutation.isPending}
                onClick={() => addModuleMutation.mutate()}
              >
                Add Module
              </Button>
            </div>

            <div className="space-y-3 rounded-lg border border-border p-4">
              <h3 className="text-sm font-semibold">Add Internship Task</h3>
              <Input
                placeholder="Task title"
                value={taskTitle}
                onChange={(e) => setTaskTitle(e.target.value)}
              />
              <Textarea
                rows={2}
                placeholder="Task description & submission instructions..."
                value={taskDesc}
                onChange={(e) => setTaskDesc(e.target.value)}
              />
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 text-xs">
                  <Switch checked={taskFinal} onCheckedChange={setTaskFinal} />
                  Mark as Final Capstone Project
                </label>
                <Button
                  size="sm"
                  disabled={!taskTitle.trim() || !taskDesc.trim() || addTaskMutation.isPending}
                  onClick={() => addTaskMutation.mutate()}
                >
                  Add Task
                </Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Category Creation Dialog */}
      <Dialog open={categoryOpen} onOpenChange={setCategoryOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Internship Category</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>Category Name</Label>
              <Input value={catName} onChange={(e) => setCatName(e.target.value)} placeholder="e.g., Cloud Engineering" />
            </div>
            <div className="space-y-1.5">
              <Label>Description</Label>
              <Textarea rows={2} value={catDesc} onChange={(e) => setCatDesc(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCategoryOpen(false)}>Cancel</Button>
            <Button disabled={!catName.trim() || addCategoryMutation.isPending} onClick={() => addCategoryMutation.mutate()}>
              Create
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { ExternalLink, FileUp, Plus, X, FileText } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { useAuth } from '@/context/AuthContext';
import { profileSchema } from '@/lib/validators';
import { updateStudentProfile, uploadStudentResume } from '@/services/api';
import { getPrivateSignedUrl } from '@/lib/supabase';
import { calculateProfileCompletion } from '@/lib/workflow-rules';
import type { z } from 'zod';

type ProfileFormValues = z.infer<typeof profileSchema>;

export function StudentProfilePage() {
  const { user, profile, refreshProfile } = useAuth();
  const [skillInput, setSkillInput] = useState('');
  const [interestInput, setInterestInput] = useState('');
  const [uploadingResume, setUploadingResume] = useState(false);

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    mode: 'onBlur',
    values: {
      full_name: profile?.full_name || '',
      college: profile?.college || '',
      degree: profile?.degree || '',
      branch: profile?.branch || '',
      graduation_year: profile?.graduation_year ?? '',
      bio: profile?.bio || '',
      linkedin_url: profile?.linkedin_url || '',
      github_url: profile?.github_url || '',
      skills: profile?.skills || [],
      interests: profile?.interests || [],
    },
  });

  const skills = form.watch('skills');
  const interests = form.watch('interests');
  const completion = calculateProfileCompletion(profile);

  const addTag = (field: 'skills' | 'interests', raw: string, clear: () => void) => {
    const cleaned = raw.trim();
    if (!cleaned) return;
    const current = form.getValues(field);
    if (!current.some((s) => s.toLowerCase() === cleaned.toLowerCase())) {
      form.setValue(field, [...current, cleaned], { shouldDirty: true });
    }
    clear();
  };

  const removeTag = (field: 'skills' | 'interests', val: string) => {
    form.setValue(
      field,
      form.getValues(field).filter((item) => item !== val),
      { shouldDirty: true }
    );
  };

  const onSubmit = async (values: ProfileFormValues) => {
    if (!user) return;
    try {
      await updateStudentProfile(user.id, {
        full_name: values.full_name,
        college: values.college || null,
        degree: values.degree || null,
        branch: values.branch || null,
        graduation_year: values.graduation_year === '' ? null : Number(values.graduation_year),
        bio: values.bio || null,
        linkedin_url: values.linkedin_url || null,
        github_url: values.github_url || null,
        skills: values.skills,
        interests: values.interests,
      });
      await refreshProfile();
      toast.success('Profile updated successfully.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save profile');
    }
  };

  const handleResumeUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    setUploadingResume(true);
    try {
      await uploadStudentResume(user.id, file);
      await refreshProfile();
      toast.success('Resume uploaded privately.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Resume upload failed');
    } finally {
      setUploadingResume(false);
      e.target.value = '';
    }
  };

  const handleOpenResume = async () => {
    if (!profile?.resume_path) return;
    try {
      const url = await getPrivateSignedUrl('resumes', profile.resume_path);
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to generate signed resume link');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Student Profile &amp; Resume</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Complete your academic profile and skills to get better internship recommendations.
        </p>
      </div>

      <Card>
        <CardContent className="flex flex-col gap-3 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div className="text-sm font-semibold">Profile Completion: {completion.percentage}%</div>
            {completion.missingFields.length > 0 ? (
              <p className="text-xs text-muted-foreground">
                Remaining: {completion.missingFields.join(', ')}
              </p>
            ) : (
              <p className="text-xs text-success">Your profile is 100% complete!</p>
            )}
          </div>
          <div className="w-full sm:w-56">
            <Progress value={completion.percentage} />
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-12">
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 lg:col-span-8" noValidate>
          <Card>
            <CardHeader>
              <CardTitle>Academic &amp; Personal Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="prof-name">
                    Full Name <span aria-hidden="true">*</span>
                  </Label>
                  <Input
                    id="prof-name"
                    aria-invalid={Boolean(form.formState.errors.full_name)}
                    {...form.register('full_name')}
                  />
                  {form.formState.errors.full_name && (
                    <p role="alert" className="text-xs text-destructive">
                      {form.formState.errors.full_name.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="prof-college">College / University</Label>
                  <Input id="prof-college" placeholder="e.g., NIT Trichy" {...form.register('college')} />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="prof-degree">Degree</Label>
                  <Input id="prof-degree" placeholder="e.g., B.Tech, B.Sc, MCA" {...form.register('degree')} />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="prof-branch">Branch / Major</Label>
                  <Input
                    id="prof-branch"
                    placeholder="e.g., Computer Science"
                    {...form.register('branch')}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="prof-grad-year">Graduation Year</Label>
                  <Input
                    id="prof-grad-year"
                    type="text"
                    inputMode="numeric"
                    placeholder="e.g., 2027"
                    {...form.register('graduation_year')}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="prof-bio">Short Bio</Label>
                <Textarea
                  id="prof-bio"
                  rows={3}
                  placeholder="Briefly describe your technical focus and career interests..."
                  {...form.register('bio')}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="prof-linkedin">LinkedIn URL</Label>
                  <Input
                    id="prof-linkedin"
                    type="url"
                    placeholder="https://linkedin.com/in/..."
                    autoCorrect="off"
                    autoCapitalize="none"
                    {...form.register('linkedin_url')}
                  />
                  {form.formState.errors.linkedin_url && (
                    <p role="alert" className="text-xs text-destructive">
                      {form.formState.errors.linkedin_url.message}
                    </p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="prof-github">GitHub URL</Label>
                  <Input
                    id="prof-github"
                    type="url"
                    placeholder="https://github.com/..."
                    autoCorrect="off"
                    autoCapitalize="none"
                    {...form.register('github_url')}
                  />
                  {form.formState.errors.github_url && (
                    <p role="alert" className="text-xs text-destructive">
                      {form.formState.errors.github_url.message}
                    </p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Skills &amp; Interests</CardTitle>
              <CardDescription>
                Used by our rule-based recommendation engine to suggest relevant internships.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="add-skill">Skills</Label>
                <div className="flex gap-2">
                  <Input
                    id="add-skill"
                    value={skillInput}
                    onChange={(e) => setSkillInput(e.target.value)}
                    placeholder="e.g., React, SQL, Python"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addTag('skills', skillInput, () => setSkillInput(''));
                      }
                    }}
                  />
                  <Button
                    variant="outline"
                    onClick={() => addTag('skills', skillInput, () => setSkillInput(''))}
                  >
                    <Plus className="h-4 w-4" /> Add
                  </Button>
                </div>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {skills.map((s) => (
                    <Badge key={s} variant="secondary" className="gap-1 pr-1.5">
                      {s}
                      <button
                        type="button"
                        aria-label={`Remove ${s}`}
                        onClick={() => removeTag('skills', s)}
                        className="rounded-full p-0.5 hover:bg-muted-foreground/20"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="add-interest">Domain Interests</Label>
                <div className="flex gap-2">
                  <Input
                    id="add-interest"
                    value={interestInput}
                    onChange={(e) => setInterestInput(e.target.value)}
                    placeholder="e.g., Frontend, Data Analytics, Backend"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addTag('interests', interestInput, () => setInterestInput(''));
                      }
                    }}
                  />
                  <Button
                    variant="outline"
                    onClick={() => addTag('interests', interestInput, () => setInterestInput(''))}
                  >
                    <Plus className="h-4 w-4" /> Add
                  </Button>
                </div>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {interests.map((i) => (
                    <Badge key={i} variant="outline" className="gap-1 pr-1.5">
                      {i}
                      <button
                        type="button"
                        aria-label={`Remove ${i}`}
                        onClick={() => removeTag('interests', i)}
                        className="rounded-full p-0.5 hover:bg-muted"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          <Button type="submit" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting ? 'Saving...' : 'Save Profile Changes'}
          </Button>
        </form>

        {/* Resume Card */}
        <div className="lg:col-span-4">
          <Card>
            <CardHeader>
              <CardTitle>Private Resume</CardTitle>
              <CardDescription>
                PDF only (max 5 MB). Stored in a private bucket accessible only to you, your
                assigned mentor, and admins via signed URLs.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {profile?.resume_path ? (
                <div className="flex items-center justify-between rounded-md border border-border bg-muted/30 p-3">
                  <div className="flex min-w-0 items-center gap-2">
                    <FileText className="h-4 w-4 shrink-0 text-primary" />
                    <span className="truncate text-xs font-medium">
                      {profile.resume_file_name || 'resume.pdf'}
                    </span>
                  </div>
                  <Button variant="ghost" size="sm" onClick={handleOpenResume}>
                    <ExternalLink className="h-3.5 w-3.5" />
                    View
                  </Button>
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">No resume uploaded yet.</p>
              )}

              <div>
                <Label
                  htmlFor="resume-upload"
                  className="flex cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed border-input bg-muted/20 px-4 py-5 text-sm font-medium transition-colors hover:bg-muted/50"
                >
                  <FileUp className="h-4 w-4 text-primary" />
                  <span>{uploadingResume ? 'Uploading...' : 'Upload PDF Resume'}</span>
                </Label>
                <input
                  id="resume-upload"
                  type="file"
                  accept="application/pdf"
                  disabled={uploadingResume}
                  onChange={handleResumeUpload}
                  className="sr-only"
                />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

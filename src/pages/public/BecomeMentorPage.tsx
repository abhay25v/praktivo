import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { CheckCircle2, ClipboardCheck, Shield, Users } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { inquirySchema } from '@/lib/validators';
import { submitPublicInquiry } from '@/services/api';
import { BRAND } from '@/config/brand';
import type { z } from 'zod';

type MentorFormValues = z.infer<typeof inquirySchema>;

export function BecomeMentorPage() {
  const [submitted, setSubmitted] = useState(false);

  const form = useForm<MentorFormValues>({
    resolver: zodResolver(inquirySchema),
    mode: 'onBlur',
    defaultValues: {
      full_name: '',
      email: '',
      expertise: '',
      linkedin_url: '',
      message: '',
    },
  });

  const onSubmit = async (values: MentorFormValues) => {
    try {
      await submitPublicInquiry({
        inquiry_type: 'mentor_application',
        full_name: values.full_name,
        email: values.email,
        expertise: values.expertise,
        linkedin_url: values.linkedin_url,
        message: values.message,
      });
      setSubmitted(true);
      toast.success('Mentor application received. Our admin team will review it.');
      form.reset();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not submit inquiry');
    }
  };

  return (
    <div className="container max-w-5xl py-12">
      <div className="grid gap-10 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              Mentorship Program
            </p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight">
              Become a Mentor at {BRAND.name}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              Guide motivated students through structured practical projects, review real code and
              deliverables with rubrics, and recommend deserving learners for completion approval.
            </p>
          </div>

          <div className="space-y-4">
            <div className="flex gap-3">
              <ClipboardCheck className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
              <div>
                <h2 className="text-sm font-semibold">Rubric-Guided Reviews</h2>
                <p className="text-xs text-muted-foreground">
                  Structured evaluation criteria keep reviews fast, consistent, and actionable.
                </p>
              </div>
            </div>
            <div className="flex gap-3">
              <Users className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
              <div>
                <h2 className="text-sm font-semibold">Scoped Student Cohorts</h2>
                <p className="text-xs text-muted-foreground">
                  Manage only the students and internships assigned to you in a focused workspace.
                </p>
              </div>
            </div>
            <div className="flex gap-3">
              <Shield className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
              <div>
                <h2 className="text-sm font-semibold">Admin-Verified Onboarding</h2>
                <p className="text-xs text-muted-foreground">
                  Mentor roles are granted strictly by platform administrators after review.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          <Card>
            <CardHeader>
              <CardTitle>Mentor Interest Form</CardTitle>
              <CardDescription>
                Tell us about your domain expertise and mentorship experience.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {submitted ? (
                <div className="flex flex-col items-center py-8 text-center">
                  <CheckCircle2 className="h-10 w-10 text-success" />
                  <h3 className="mt-3 text-base font-semibold">Application Submitted</h3>
                  <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                    Thank you for applying. An administrator will review your details and reach out
                    via email.
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-4"
                    onClick={() => setSubmitted(false)}
                  >
                    Submit another inquiry
                  </Button>
                </div>
              ) : (
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="mentor-name">
                        Full Name <span aria-hidden="true">*</span>
                      </Label>
                      <Input
                        id="mentor-name"
                        autoComplete="name"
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
                      <Label htmlFor="mentor-email">
                        Email Address <span aria-hidden="true">*</span>
                      </Label>
                      <Input
                        id="mentor-email"
                        type="email"
                        autoComplete="email"
                        autoCorrect="off"
                        autoCapitalize="none"
                        aria-invalid={Boolean(form.formState.errors.email)}
                        {...form.register('email')}
                      />
                      {form.formState.errors.email && (
                        <p role="alert" className="text-xs text-destructive">
                          {form.formState.errors.email.message}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="mentor-expertise">Primary Domain / Skills</Label>
                      <Input
                        id="mentor-expertise"
                        placeholder="e.g., React, PostgreSQL, Data Analytics"
                        {...form.register('expertise')}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="mentor-linkedin">LinkedIn Profile URL</Label>
                      <Input
                        id="mentor-linkedin"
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
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="mentor-message">
                      Experience &amp; Mentorship Goals <span aria-hidden="true">*</span>
                    </Label>
                    <Textarea
                      id="mentor-message"
                      rows={4}
                      placeholder="Share your engineering/product background and weekly availability..."
                      aria-invalid={Boolean(form.formState.errors.message)}
                      {...form.register('message')}
                    />
                    {form.formState.errors.message && (
                      <p role="alert" className="text-xs text-destructive">
                        {form.formState.errors.message.message}
                      </p>
                    )}
                  </div>

                  <Button type="submit" disabled={form.formState.isSubmitting} className="w-full">
                    {form.formState.isSubmitting ? 'Submitting...' : 'Submit Mentor Application'}
                  </Button>
                </form>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

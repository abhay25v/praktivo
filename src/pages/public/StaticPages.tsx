import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { CheckCircle2, Mail } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { BRAND } from '@/config/brand';
import { inquirySchema } from '@/lib/validators';
import { submitPublicInquiry } from '@/services/api';
import type { z } from 'zod';

type ContactValues = z.infer<typeof inquirySchema>;

export function AboutPage() {
  return (
    <div className="container max-w-3xl space-y-6 py-12">
      <h1 className="text-3xl font-bold tracking-tight">About {BRAND.name}</h1>
      <p className="leading-relaxed text-muted-foreground">
        {BRAND.name} is a structured, project-based virtual internship platform built to bridge the
        gap between academic coursework and practical software, data, and design execution.
      </p>
      <Card>
        <CardHeader>
          <CardTitle>Our Core Principles</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm leading-relaxed text-muted-foreground">
          <p>
            <strong className="text-foreground">Merit-first credentials:</strong> Certificates are
            issued exclusively by {BRAND.issuerName} after students complete mandatory milestones,
            pass rubric evaluations, receive a mentor recommendation, and pass administrator
            approval.
          </p>
          <p>
            <strong className="text-foreground">Transparency:</strong> We do not fabricate employer
            endorsements, university affiliations, stipends, or accreditations. Every certificate
            can be independently verified via QR code.
          </p>
          <p>
            <strong className="text-foreground">Accessible learning:</strong> Free tracks remain
            genuinely usable from enrollment through verified certificate download.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

export function ContactPage() {
  const [sent, setSent] = useState(false);
  const form = useForm<ContactValues>({
    resolver: zodResolver(inquirySchema),
    mode: 'onBlur',
    defaultValues: { full_name: '', email: '', subject: '', message: '' },
  });

  const onSubmit = async (values: ContactValues) => {
    try {
      await submitPublicInquiry({
        inquiry_type: 'contact',
        full_name: values.full_name,
        email: values.email,
        subject: values.subject,
        message: values.message,
      });
      setSent(true);
      toast.success('Message sent successfully.');
      form.reset();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to send message');
    }
  };

  return (
    <div className="container max-w-2xl py-12">
      <h1 className="text-3xl font-bold tracking-tight">Contact Us</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Questions about programs, premium cohorts, or certificate verification? Send us a message or
        email{' '}
        <a href={`mailto:${BRAND.contactEmail}`} className="font-medium text-primary hover:underline">
          {BRAND.contactEmail}
        </a>
        .
      </p>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Mail className="h-4 w-4 text-primary" />
            Send a Message
          </CardTitle>
          <CardDescription>We typically respond within two business days.</CardDescription>
        </CardHeader>
        <CardContent>
          {sent ? (
            <div className="flex flex-col items-center py-8 text-center">
              <CheckCircle2 className="h-10 w-10 text-success" />
              <h2 className="mt-3 text-base font-semibold">Message Received</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Thank you for reaching out to {BRAND.name}.
              </p>
              <Button variant="outline" size="sm" className="mt-4" onClick={() => setSent(false)}>
                Send another message
              </Button>
            </div>
          ) : (
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="contact-name">
                    Full Name <span aria-hidden="true">*</span>
                  </Label>
                  <Input
                    id="contact-name"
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
                  <Label htmlFor="contact-email">
                    Email <span aria-hidden="true">*</span>
                  </Label>
                  <Input
                    id="contact-email"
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

              <div className="space-y-1.5">
                <Label htmlFor="contact-subject">Subject</Label>
                <Input id="contact-subject" {...form.register('subject')} />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="contact-message">
                  Message <span aria-hidden="true">*</span>
                </Label>
                <Textarea
                  id="contact-message"
                  rows={4}
                  aria-invalid={Boolean(form.formState.errors.message)}
                  {...form.register('message')}
                />
                {form.formState.errors.message && (
                  <p role="alert" className="text-xs text-destructive">
                    {form.formState.errors.message.message}
                  </p>
                )}
              </div>

              <Button type="submit" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting ? 'Sending...' : 'Send Message'}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export function PrivacyPolicyPage() {
  return (
    <div className="container max-w-3xl space-y-5 py-12 text-sm leading-relaxed text-muted-foreground">
      <h1 className="text-3xl font-bold tracking-tight text-foreground">Privacy Policy</h1>
      <p>Effective Date: {BRAND.copyrightYear}</p>
      <p>
        {BRAND.legalEntity} ({BRAND.name}) respects your privacy and minimizes data exposure across
        all platform workflows.
      </p>
      <h2 className="pt-2 text-lg font-semibold text-foreground">1. Data We Collect</h2>
      <p>
        We collect account details (name, email), optional academic profile details (college,
        degree, skills, portfolio URLs), private resume uploads, and internship task submissions.
      </p>
      <h2 className="pt-2 text-lg font-semibold text-foreground">2. Private File Protection</h2>
      <p>
        Resumes and private assignment uploads are stored in private buckets protected by Row Level
        Security and accessed only via short-lived signed URLs by the student, their assigned
        mentor, and authorized administrators.
      </p>
      <h2 className="pt-2 text-lg font-semibold text-foreground">
        3. Public Certificate Verification
      </h2>
      <p>
        Public certificate verification endpoints expose only the minimum information required to
        confirm authenticity: holder name, internship title, issuing organization, completion and
        issue dates, and validity status (Valid or Revoked). Student emails, resumes, and private
        submissions are never exposed publicly.
      </p>
    </div>
  );
}

export function TermsPage() {
  return (
    <div className="container max-w-3xl space-y-5 py-12 text-sm leading-relaxed text-muted-foreground">
      <h1 className="text-3xl font-bold tracking-tight text-foreground">Terms of Service</h1>
      <p>Effective Date: {BRAND.copyrightYear}</p>
      <h2 className="pt-2 text-lg font-semibold text-foreground">1. Program Participation</h2>
      <p>
        Students must submit original work for all internship assignments and capstone projects.
        Plagiarism or misrepresentation may result in submission rejection or certificate
        revocation.
      </p>
      <h2 className="pt-2 text-lg font-semibold text-foreground">
        2. Certificate Issuance &amp; Revocation
      </h2>
      <p>
        Completion certificates are issued solely by {BRAND.issuerName} after all configured
        completion criteria are verified and approved. {BRAND.name} reserves the right to revoke any
        certificate if academic dishonesty or policy violations are subsequently discovered.
      </p>
      <h2 className="pt-2 text-lg font-semibold text-foreground">3. No Implied Affiliation</h2>
      <p>
        Participation in a virtual internship on {BRAND.name} does not create an employment
        relationship or imply endorsement by any third-party employer or university.
      </p>
    </div>
  );
}

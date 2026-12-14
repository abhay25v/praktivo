import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { MailCheck, Lock, GraduationCap, Users } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { BrandLogo } from '@/components/layout/BrandLogo';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { submitPublicInquiry } from '@/services/api';
import { loginSchema, registerSchema } from '@/lib/validators';
import { BRAND } from '@/config/brand';
import type { z } from 'zod';

type LoginValues = z.infer<typeof loginSchema>;
type RegisterValues = z.infer<typeof registerSchema>;

export function LoginPage() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from || '/student';

  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    mode: 'onBlur',
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (values: LoginValues) => {
    try {
      await signIn(values.email, values.password);
      toast.success('Signed in successfully.');
      navigate(from === '/student' ? '/' : from, { replace: true });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Sign in failed');
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-12">
      <Card className="w-full max-w-md shadow-elevated">
        <CardHeader className="text-center">
          <div className="mb-3 flex justify-center">
            <BrandLogo />
          </div>
          <CardTitle className="text-xl">Sign in to {BRAND.name}</CardTitle>
          <CardDescription>Access your student, mentor, or admin dashboard</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <div className="space-y-1.5">
              <Label htmlFor="login-email">Email Address</Label>
              <Input
                id="login-email"
                type="email"
                autoComplete="email"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                aria-invalid={Boolean(form.formState.errors.email)}
                {...form.register('email')}
              />
              {form.formState.errors.email && (
                <p role="alert" className="text-xs text-destructive">
                  {form.formState.errors.email.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="login-password">Password</Label>
                <Link
                  to="/auth/forgot-password"
                  className="text-xs font-medium text-primary hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <Input
                id="login-password"
                type="password"
                autoComplete="current-password"
                aria-invalid={Boolean(form.formState.errors.password)}
                {...form.register('password')}
              />
              {form.formState.errors.password && (
                <p role="alert" className="text-xs text-destructive">
                  {form.formState.errors.password.message}
                </p>
              )}
            </div>

            <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>
              {form.formState.isSubmitting ? 'Signing in...' : 'Sign In'}
            </Button>
          </form>

          <p className="mt-5 text-center text-sm text-muted-foreground">
            New to {BRAND.name}?{' '}
            <Link to="/auth/register" className="font-medium text-primary hover:underline">
              Create a student account
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

export function RegisterPage() {
  const { signUp } = useAuth();
  const navigate = useNavigate();
  const [confirmationSent, setConfirmationSent] = useState(false);
  const [accountType, setAccountType] = useState<'student' | 'mentor'>('student');
  const [mentorExpertise, setMentorExpertise] = useState('');
  const [mentorLinkedin, setMentorLinkedin] = useState('');
  const [mentorExperience, setMentorExperience] = useState('');
  const [mentorFieldError, setMentorFieldError] = useState('');

  const form = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    mode: 'onBlur',
    defaultValues: { full_name: '', email: '', password: '', confirmPassword: '' },
  });

  const onSubmit = async (values: RegisterValues) => {
    setMentorFieldError('');
    if (accountType === 'mentor') {
      if (!mentorExpertise.trim()) {
        setMentorFieldError('Please enter your primary domain or skills.');
        return;
      }
      if (mentorExperience.trim().length < 20) {
        setMentorFieldError('Please share at least 20 characters about your mentoring experience.');
        return;
      }
    }

    try {
      const res = await signUp(values.full_name, values.email, values.password);

      // SECURITY: Account is always created as 'student' in PostgreSQL.
      // Mentor applicants submit a verified application for admin approval and can track its status.
      if (accountType === 'mentor') {
        await submitPublicInquiry({
          inquiry_type: 'mentor_application',
          full_name: values.full_name,
          email: values.email,
          expertise: mentorExpertise.trim(),
          linkedin_url: mentorLinkedin.trim() || undefined,
          message: mentorExperience.trim(),
        });
      }

      if (res.needsEmailConfirmation) {
        setConfirmationSent(true);
        toast.success(
          accountType === 'mentor'
            ? 'Account created & mentor application submitted! Check your email to verify.'
            : 'Account created! Check your email to verify your address.'
        );
      } else {
        toast.success(
          accountType === 'mentor'
            ? 'Account created & mentor application submitted for admin review!'
            : 'Welcome to InternBridge!'
        );
        navigate('/student', { replace: true });
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Registration failed');
    }
  };

  if (confirmationSent) {
    return (
      <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-12">
        <Card className="w-full max-w-md text-center shadow-elevated">
          <CardContent className="space-y-4 pt-8 pb-8">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
              <MailCheck className="h-6 w-6" />
            </div>
            <h1 className="text-xl font-bold">Verify your email</h1>
            <p className="text-sm text-muted-foreground">
              We sent a verification link to your email address. Click the link to activate your
              student account and sign in.
            </p>
            <Button asChild variant="outline" className="w-full">
              <Link to="/auth/login">Return to Sign In</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-12">
      <Card className="w-full max-w-md shadow-elevated">
        <CardHeader className="text-center">
          <div className="mb-3 flex justify-center">
            <BrandLogo />
          </div>
          <CardTitle className="text-xl">Create your account</CardTitle>
          <CardDescription>
            Choose whether you are joining as a student or applying to become a mentor
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="mb-5 grid grid-cols-2 gap-2.5" role="radiogroup" aria-label="Account type">
            <button
              type="button"
              role="radio"
              aria-checked={accountType === 'student'}
              onClick={() => {
                setAccountType('student');
                setMentorFieldError('');
              }}
              className={`flex flex-col items-start gap-1 rounded-lg border p-3 text-left transition-colors ${
                accountType === 'student'
                  ? 'border-primary bg-accent/60 ring-1 ring-primary'
                  : 'border-border bg-card hover:bg-muted/40'
              }`}
            >
              <GraduationCap
                className={`h-4 w-4 ${accountType === 'student' ? 'text-primary' : 'text-muted-foreground'}`}
              />
              <span className="text-sm font-semibold">Student</span>
              <span className="text-[11px] text-muted-foreground">
                Join internships &amp; earn certs
              </span>
            </button>

            <button
              type="button"
              role="radio"
              aria-checked={accountType === 'mentor'}
              onClick={() => setAccountType('mentor')}
              className={`flex flex-col items-start gap-1 rounded-lg border p-3 text-left transition-colors ${
                accountType === 'mentor'
                  ? 'border-primary bg-accent/60 ring-1 ring-primary'
                  : 'border-border bg-card hover:bg-muted/40'
              }`}
            >
              <Users
                className={`h-4 w-4 ${accountType === 'mentor' ? 'text-primary' : 'text-muted-foreground'}`}
              />
              <span className="text-sm font-semibold">Mentor</span>
              <span className="text-[11px] text-muted-foreground">
                Apply &amp; track approval
              </span>
            </button>
          </div>

          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <div className="space-y-1.5">
              <Label htmlFor="reg-name">Full Name</Label>
              <Input
                id="reg-name"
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
              <Label htmlFor="reg-email">Email Address</Label>
              <Input
                id="reg-email"
                type="email"
                autoComplete="email"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                aria-invalid={Boolean(form.formState.errors.email)}
                {...form.register('email')}
              />
              {form.formState.errors.email && (
                <p role="alert" className="text-xs text-destructive">
                  {form.formState.errors.email.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="reg-password">Password</Label>
              <Input
                id="reg-password"
                type="password"
                autoComplete="new-password"
                aria-describedby="reg-password-help"
                aria-invalid={Boolean(form.formState.errors.password)}
                {...form.register('password')}
              />
              <p id="reg-password-help" className="text-xs text-muted-foreground">
                At least 8 characters with one uppercase letter and one number.
              </p>
              {form.formState.errors.password && (
                <p role="alert" className="text-xs text-destructive">
                  {form.formState.errors.password.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="reg-confirm">Confirm Password</Label>
              <Input
                id="reg-confirm"
                type="password"
                autoComplete="new-password"
                aria-invalid={Boolean(form.formState.errors.confirmPassword)}
                {...form.register('confirmPassword')}
              />
              {form.formState.errors.confirmPassword && (
                <p role="alert" className="text-xs text-destructive">
                  {form.formState.errors.confirmPassword.message}
                </p>
              )}
            </div>

            {accountType === 'mentor' && (
              <div className="space-y-3 rounded-lg border border-indigo-200 bg-accent/30 p-3.5">
                <p className="text-xs font-medium text-foreground">
                  Mentor Application Details (reviewed by an administrator)
                </p>
                <div className="space-y-1.5">
                  <Label htmlFor="reg-expertise">Primary Domain / Skills *</Label>
                  <Input
                    id="reg-expertise"
                    value={mentorExpertise}
                    onChange={(e) => setMentorExpertise(e.target.value)}
                    placeholder="e.g., React, PostgreSQL, Data Analytics"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="reg-linkedin">LinkedIn URL (optional)</Label>
                  <Input
                    id="reg-linkedin"
                    type="url"
                    value={mentorLinkedin}
                    onChange={(e) => setMentorLinkedin(e.target.value)}
                    placeholder="https://linkedin.com/in/..."
                    autoCorrect="off"
                    autoCapitalize="none"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="reg-experience">Experience &amp; Mentorship Goals *</Label>
                  <Textarea
                    id="reg-experience"
                    rows={3}
                    value={mentorExperience}
                    onChange={(e) => setMentorExperience(e.target.value)}
                    placeholder="Briefly describe your industry experience and weekly availability..."
                  />
                </div>
                {mentorFieldError && (
                  <p role="alert" className="text-xs text-destructive">
                    {mentorFieldError}
                  </p>
                )}
              </div>
            )}

            <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>
              {form.formState.isSubmitting
                ? 'Creating account...'
                : accountType === 'mentor'
                  ? 'Create Account & Submit Mentor Application'
                  : 'Create Free Student Account'}
            </Button>
          </form>

          <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
            <Lock className="h-3.5 w-3.5" />
            {accountType === 'mentor'
              ? 'Mentor privileges unlock after administrator approval.'
              : 'Public registrations create student accounts only.'}
          </p>

          <p className="mt-4 text-center text-sm text-muted-foreground">
            Already have an account?{' '}
            <Link to="/auth/login" className="font-medium text-primary hover:underline">
              Sign in
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/auth/login`,
    });
    setLoading(false);
    if (error) {
      toast.error(error.message);
    } else {
      setSent(true);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-12">
      <Card className="w-full max-w-md shadow-elevated">
        <CardHeader>
          <CardTitle>Reset your password</CardTitle>
          <CardDescription>
            Enter your email address and we will send a password reset link.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {sent ? (
            <div className="space-y-4 text-sm text-muted-foreground">
              <p>If an account exists for {email}, a password reset link has been sent.</p>
              <Button asChild variant="outline" className="w-full">
                <Link to="/auth/login">Back to Sign In</Link>
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="reset-email">Email Address</Label>
                <Input
                  id="reset-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                />
              </div>
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? 'Sending...' : 'Send Reset Link'}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export function VerifyEmailPage() {
  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-12">
      <Card className="w-full max-w-md text-center shadow-elevated">
        <CardContent className="space-y-4 py-8">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
            <MailCheck className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-bold">Email Verification Confirmed</h1>
          <p className="text-sm text-muted-foreground">
            Your email address has been verified. You can now access your {BRAND.name} student
            dashboard.
          </p>
          <Button asChild className="w-full">
            <Link to="/student">Continue to Dashboard</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

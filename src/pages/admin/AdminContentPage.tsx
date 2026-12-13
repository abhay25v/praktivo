import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { LoadingState } from '@/components/ui/loading-state';
import { useAuth } from '@/context/AuthContext';
import {
  createAnnouncementAdmin,
  createTestimonialAdmin,
  fetchAllContentAdmin,
  saveFreemiumConfigAdmin,
} from '@/services/api';

export function AdminContentPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['admin-content'],
    queryFn: fetchAllContentAdmin,
  });

  // Freemium config state
  const [cohortPrice, setCohortPrice] = useState('');
  const [pricingNote, setPricingNote] = useState('');

  // Announcement state
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');

  // Genuine testimonial state
  const [tName, setTName] = useState('');
  const [tRole, setTRole] = useState('');
  const [tInternship, setTInternship] = useState('');
  const [tQuote, setTQuote] = useState('');
  const [tPublished, setTPublished] = useState(true);

  useEffect(() => {
    if (data?.freemiumConfig) {
      setCohortPrice(
        data.freemiumConfig.premium_cohort_price != null
          ? String(data.freemiumConfig.premium_cohort_price)
          : ''
      );
      setPricingNote(data.freemiumConfig.pricing_note || '');
    }
  }, [data?.freemiumConfig]);

  const savePricingMutation = useMutation({
    mutationFn: () =>
      saveFreemiumConfigAdmin(
        {
          ...data!.freemiumConfig,
          payments_enabled: false, // Payments remain disabled in v1
          premium_cohort_price: cohortPrice.trim() ? Number(cohortPrice) : null,
          pricing_note: pricingNote.trim(),
        },
        user!.id
      ),
    onSuccess: () => {
      toast.success('Freemium configuration saved.');
      queryClient.invalidateQueries({ queryKey: ['admin-content'] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const addAnnMutation = useMutation({
    mutationFn: () =>
      createAnnouncementAdmin({ title: annTitle.trim(), body: annBody.trim(), audience: 'all' }, user!.id),
    onSuccess: () => {
      toast.success('Announcement published.');
      setAnnTitle('');
      setAnnBody('');
      queryClient.invalidateQueries({ queryKey: ['admin-content'] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const addTestimonialMutation = useMutation({
    mutationFn: () =>
      createTestimonialAdmin(
        {
          author_name: tName.trim(),
          author_role: tRole.trim(),
          internship_title: tInternship.trim(),
          quote: tQuote.trim(),
          is_published: tPublished,
        },
        user!.id
      ),
    onSuccess: () => {
      toast.success('Testimonial saved.');
      setTName('');
      setTRole('');
      setTInternship('');
      setTQuote('');
      queryClient.invalidateQueries({ queryKey: ['admin-content'] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  if (isLoading || !data) return <LoadingState label="Loading settings and content..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Content, Announcements &amp; Pricing</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Configure freemium pricing metadata, publish platform announcements, and add genuine
          student testimonials.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Freemium &amp; Pricing Configuration</CardTitle>
            <CardDescription>
              Payment processing is intentionally disabled in v1. Prices are stored in PostgreSQL
              rather than hardcoded.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label>Premium Cohort Display Price (INR — leave blank for invitation-only)</Label>
              <Input
                type="number"
                value={cohortPrice}
                onChange={(e) => setCohortPrice(e.target.value)}
                placeholder="e.g., 1499"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Public Pricing Note</Label>
              <Textarea
                rows={3}
                value={pricingNote}
                onChange={(e) => setPricingNote(e.target.value)}
              />
            </div>
            <Button disabled={savePricingMutation.isPending} onClick={() => savePricingMutation.mutate()}>
              Save Freemium Settings
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Publish Announcement</CardTitle>
            <CardDescription>Displayed at the top of student and mentor dashboards.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-1.5">
              <Label>Title</Label>
              <Input value={annTitle} onChange={(e) => setAnnTitle(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Message</Label>
              <Textarea rows={3} value={annBody} onChange={(e) => setAnnBody(e.target.value)} />
            </div>
            <Button
              disabled={!annTitle.trim() || !annBody.trim() || addAnnMutation.isPending}
              onClick={() => addAnnMutation.mutate()}
            >
              Publish Announcement
            </Button>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Add Genuine Student Testimonial</CardTitle>
            <CardDescription>
              Only verified testimonials entered here by an administrator are displayed on the
              landing page.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label>Student Name</Label>
              <Input value={tName} onChange={(e) => setTName(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Role / College</Label>
              <Input value={tRole} onChange={(e) => setTRole(e.target.value)} placeholder="B.Tech CSE Student" />
            </div>
            <div className="space-y-1.5">
              <Label>Internship Completed</Label>
              <Input value={tInternship} onChange={(e) => setTInternship(e.target.value)} />
            </div>
            <div className="space-y-1.5 sm:col-span-3">
              <Label>Quote</Label>
              <Textarea rows={2} value={tQuote} onChange={(e) => setTQuote(e.target.value)} />
            </div>
            <div className="flex items-center justify-between sm:col-span-3">
              <label className="flex items-center gap-2 text-xs">
                <Switch checked={tPublished} onCheckedChange={setTPublished} />
                Publish immediately on landing page
              </label>
              <Button
                disabled={!tName.trim() || !tQuote.trim() || addTestimonialMutation.isPending}
                onClick={() => addTestimonialMutation.mutate()}
              >
                Save Testimonial
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

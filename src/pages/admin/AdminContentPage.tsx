import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { FileUp, PenTool, Trash2 } from 'lucide-react';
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
  fetchCertificateConfig,
  saveCertificateConfigAdmin,
  saveFreemiumConfigAdmin,
} from '@/services/api';

export function AdminContentPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['admin-content'],
    queryFn: fetchAllContentAdmin,
  });

  const { data: certConfig } = useQuery({
    queryKey: ['certificate-config'],
    queryFn: fetchCertificateConfig,
  });

  // Certificate signature state
  const [signatoryName, setSignatoryName] = useState('');
  const [signatoryTitle, setSignatoryTitle] = useState('');
  const [signatureDataUrl, setSignatureDataUrl] = useState<string | null>(null);

  useEffect(() => {
    if (certConfig) {
      setSignatoryName(certConfig.signatory_name || '');
      setSignatoryTitle(certConfig.signatory_title || '');
      setSignatureDataUrl(certConfig.signature_data_url || null);
    }
  }, [certConfig]);

  const handleSignatureFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg'].includes(file.type)) {
      toast.error('Please upload a PNG or JPG signature image (transparent PNG recommended).');
      return;
    }
    if (file.size > 512 * 1024) {
      toast.error('Signature image must be under 512 KB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setSignatureDataUrl(String(reader.result || ''));
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const saveCertConfigMutation = useMutation({
    mutationFn: () =>
      saveCertificateConfigAdmin(
        {
          issuer_name: certConfig?.issuer_name || 'InternBridge',
          issuer_subtitle:
            certConfig?.issuer_subtitle || 'Virtual Internship & Project Evaluation Platform',
          id_prefix: certConfig?.id_prefix || 'IB-CERT',
          signatory_name: signatoryName.trim() || 'Authorized Signatory',
          signatory_title: signatoryTitle.trim() || 'Program Evaluation Director',
          signature_data_url: signatureDataUrl,
        },
        user!.id
      ),
    onSuccess: () => {
      toast.success('Certificate signature settings saved.');
      queryClient.invalidateQueries({ queryKey: ['certificate-config'] });
    },
    onError: (err: Error) => toast.error(err.message),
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
            <CardTitle className="flex items-center gap-2">
              <PenTool className="h-4 w-4 text-primary" />
              Certificate Signature &amp; Signatory
            </CardTitle>
            <CardDescription>
              Upload a transparent PNG/JPG signature image (max 512 KB) or use the signatory name
              below. It automatically appears on all downloaded PDF completion certificates.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Authorized Signatory Name</Label>
              <Input
                value={signatoryName}
                onChange={(e) => setSignatoryName(e.target.value)}
                placeholder="e.g., Dr. Ananya Rao"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Signatory Title</Label>
              <Input
                value={signatoryTitle}
                onChange={(e) => setSignatoryTitle(e.target.value)}
                placeholder="e.g., Director of Program Evaluations"
              />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label>Signature Image (Transparent PNG recommended)</Label>
              <div className="flex flex-wrap items-center gap-4">
                <label
                  htmlFor="cert-sig-upload"
                  className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-dashed border-input bg-muted/20 px-4 py-2.5 text-xs font-medium hover:bg-muted/50"
                >
                  <FileUp className="h-4 w-4 text-primary" />
                  <span>{signatureDataUrl ? 'Replace Signature Image' : 'Upload Signature PNG/JPG'}</span>
                </label>
                <input
                  id="cert-sig-upload"
                  type="file"
                  accept="image/png,image/jpeg"
                  onChange={handleSignatureFile}
                  className="sr-only"
                />
                {signatureDataUrl && (
                  <div className="flex items-center gap-3 rounded-md border border-border bg-white px-3 py-2">
                    <img
                      src={signatureDataUrl}
                      alt="Certificate signature preview"
                      className="h-10 max-w-[160px] object-contain"
                    />
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-7 w-7 text-destructive"
                      aria-label="Remove signature image"
                      onClick={() => setSignatureDataUrl(null)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                )}
              </div>
            </div>
            <div className="sm:col-span-2">
              <Button
                disabled={saveCertConfigMutation.isPending}
                onClick={() => saveCertConfigMutation.mutate()}
              >
                {saveCertConfigMutation.isPending ? 'Saving...' : 'Save Certificate Signature'}
              </Button>
            </div>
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

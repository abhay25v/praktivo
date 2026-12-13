export const BRAND = {
  name: import.meta.env.VITE_BRAND_NAME || 'InternBridge',
  tagline: 'Structured, project-based virtual internships with verified completion credentials.',
  shortDescription:
    'Gain practical industry experience through mentor-evaluated projects and earn verifiable completion certificates.',
  issuerName: import.meta.env.VITE_BRAND_NAME || 'InternBridge',
  issuerSubtitle: 'Virtual Internship & Project Evaluation Platform',
  supportEmail: 'support@internbridge.example',
  contactEmail: 'hello@internbridge.example',
  appUrl:
    import.meta.env.VITE_APP_URL ||
    (typeof window !== 'undefined' ? window.location.origin : 'https://internbridge.pages.dev'),
  legalEntity: 'InternBridge Learning Technologies',
  copyrightYear: new Date().getFullYear(),
} as const;

export const ENV = {
  supabaseUrl: import.meta.env.VITE_SUPABASE_URL || '',
  supabaseAnonKey: import.meta.env.VITE_SUPABASE_ANON_KEY || '',
  turnstileSiteKey: import.meta.env.VITE_TURNSTILE_SITE_KEY || '',
  isSupabaseConfigured: Boolean(
    import.meta.env.VITE_SUPABASE_URL &&
      import.meta.env.VITE_SUPABASE_ANON_KEY &&
      !String(import.meta.env.VITE_SUPABASE_URL).includes('your-project-ref')
  ),
} as const;

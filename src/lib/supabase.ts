import { createClient } from '@supabase/supabase-js';
import { ENV } from '@/config/brand';

const fallbackUrl = 'https://placeholder.supabase.co';
const fallbackKey = 'placeholder-anon-key';

export const supabase = createClient(
  ENV.isSupabaseConfigured ? ENV.supabaseUrl : fallbackUrl,
  ENV.isSupabaseConfigured ? ENV.supabaseAnonKey : fallbackKey,
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  }
);

export const RESUME_ALLOWED_TYPES = ['application/pdf'];
export const RESUME_MAX_BYTES = 5 * 1024 * 1024; // 5 MB

export const SUBMISSION_ALLOWED_TYPES = [
  'application/pdf',
  'application/zip',
  'application/x-zip-compressed',
  'text/plain',
  'text/markdown',
  'image/png',
  'image/jpeg',
];
export const SUBMISSION_MAX_BYTES = 10 * 1024 * 1024; // 10 MB

export function validateUploadFile(
  file: File,
  allowedTypes: string[],
  maxBytes: number
): { valid: true } | { valid: false; error: string } {
  if (!allowedTypes.includes(file.type)) {
    return {
      valid: false,
      error: `Unsupported file type (${file.type || 'unknown'}). Allowed: ${allowedTypes.join(', ')}`,
    };
  }
  if (file.size > maxBytes) {
    const maxMb = (maxBytes / (1024 * 1024)).toFixed(0);
    return {
      valid: false,
      error: `File exceeds the ${maxMb} MB size limit.`,
    };
  }
  return { valid: true };
}

export async function getPrivateSignedUrl(bucket: 'resumes' | 'submissions', path: string, expiresIn = 300) {
  const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, expiresIn);
  if (error) throw new Error(error.message);
  return data.signedUrl;
}

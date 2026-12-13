import { z } from 'zod';

const optionalUrl = z
  .string()
  .trim()
  .refine((val) => !val || /^https?:\/\/.+/i.test(val), {
    message: 'Enter a valid URL starting with http:// or https://',
  })
  .optional()
  .or(z.literal(''));

export const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export const registerSchema = z
  .object({
    full_name: z.string().trim().min(2, 'Full name must be at least 2 characters').max(100),
    email: z.string().trim().email('Enter a valid email address'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Z]/, 'Include at least one uppercase letter')
      .regex(/[0-9]/, 'Include at least one number'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const profileSchema = z.object({
  full_name: z.string().trim().min(2, 'Full name is required').max(100),
  college: z.string().trim().max(150).optional().or(z.literal('')),
  degree: z.string().trim().max(100).optional().or(z.literal('')),
  branch: z.string().trim().max(100).optional().or(z.literal('')),
  graduation_year: z
    .union([z.coerce.number().int().min(1980).max(2040), z.literal('')])
    .optional(),
  bio: z.string().trim().max(600).optional().or(z.literal('')),
  linkedin_url: optionalUrl,
  github_url: optionalUrl,
  skills: z.array(z.string().trim().min(1)).max(25),
  interests: z.array(z.string().trim().min(1)).max(15),
});

export const applicationSchema = z.object({
  motivation: z
    .string()
    .trim()
    .min(30, 'Please share at least 30 characters explaining your motivation and goals.')
    .max(2000),
  portfolio_url: optionalUrl,
});

export const submissionSchema = z
  .object({
    submission_url: optionalUrl,
    repository_url: optionalUrl,
    notes: z.string().trim().max(2000).optional().or(z.literal('')),
    hasFile: z.boolean().optional(),
  })
  .refine((data) => Boolean(data.submission_url || data.repository_url || data.hasFile), {
    message: 'Provide at least a project link, repository URL, or an uploaded file.',
    path: ['submission_url'],
  });

export const reviewSchema = z.object({
  decision: z.enum(['approved', 'changes_requested', 'rejected']),
  feedback: z.string().trim().min(10, 'Provide constructive feedback (at least 10 characters).').max(3000),
  rubric_scores: z.array(
    z.object({
      criterion: z.string(),
      score: z.coerce.number().min(0),
      max_points: z.coerce.number().min(1),
    })
  ),
});

export const internshipFormSchema = z.object({
  title: z.string().trim().min(5, 'Title must be at least 5 characters').max(140),
  slug: z
    .string()
    .trim()
    .min(3)
    .max(120)
    .regex(/^[a-z0-9-]+$/, 'Slug may only contain lowercase letters, numbers, and hyphens'),
  short_description: z.string().trim().min(20, 'Short description must be at least 20 characters').max(260),
  description: z.string().trim().min(40, 'Full description must be at least 40 characters').max(5000),
  category_id: z.string().uuid('Select a valid category'),
  level: z.enum(['beginner', 'intermediate', 'advanced']),
  duration_weeks: z.coerce.number().int().min(1).max(52),
  access_tier: z.enum(['free', 'premium']),
  status: z.enum(['draft', 'published', 'archived']),
  capacity: z.union([z.coerce.number().int().min(1).max(10000), z.literal('')]).optional(),
  application_deadline: z.string().optional().or(z.literal('')),
  eligibility: z.string().trim().min(10).max(500),
  required_skills_text: z.string().trim().min(2, 'List at least one required skill'),
  learning_objectives_text: z.string().trim().min(10, 'Enter at least one learning objective'),
  evaluation_criteria_text: z.string().trim().min(5, 'Enter evaluation criteria'),
  is_featured: z.boolean().default(false),
  min_average_score_pct: z.coerce.number().int().min(0).max(100).default(70),
  require_all_mandatory_tasks: z.boolean().default(true),
  require_final_project: z.boolean().default(true),
  require_mentor_recommendation: z.boolean().default(true),
});

export const inquirySchema = z.object({
  full_name: z.string().trim().min(2, 'Full name is required').max(100),
  email: z.string().trim().email('Enter a valid email address'),
  subject: z.string().trim().min(3, 'Subject is required').max(150).optional().or(z.literal('')),
  expertise: z.string().trim().max(200).optional().or(z.literal('')),
  linkedin_url: optionalUrl,
  message: z.string().trim().min(20, 'Please provide at least 20 characters').max(2000),
});

import type { Internship, Profile } from '@/types/database';

export interface RecommendedInternship {
  internship: Internship;
  score: number;
  matchedSkills: string[];
  reason: string;
}

/**
 * Deterministic, rule-based internship recommendation engine (zero AI / paid APIs).
 * Scores published internships based on skill overlap, interest/category match,
 * and accessibility for the student's current profile.
 */
export function getRecommendedInternships(
  profile: Profile | null,
  internships: Internship[],
  excludedInternshipIds: Set<string> = new Set(),
  limit = 4
): RecommendedInternship[] {
  const studentSkills = new Set((profile?.skills || []).map((s) => s.toLowerCase().trim()));
  const studentInterests = new Set((profile?.interests || []).map((i) => i.toLowerCase().trim()));

  const candidates = internships.filter(
    (item) => item.status === 'published' && !excludedInternshipIds.has(item.id)
  );

  const scored: RecommendedInternship[] = candidates.map((internship) => {
    const matchedSkills = (internship.required_skills || []).filter((skill) =>
      studentSkills.has(skill.toLowerCase().trim())
    );

    let score = matchedSkills.length * 25;

    const categoryName = internship.category?.name?.toLowerCase() || '';
    const titleLower = internship.title.toLowerCase();
    let interestMatch = false;

    for (const interest of studentInterests) {
      if (categoryName.includes(interest) || titleLower.includes(interest)) {
        score += 20;
        interestMatch = true;
        break;
      }
    }

    // Slight boost for free & featured internships when student has a sparse profile
    if (internship.access_tier === 'free') score += 8;
    if (internship.is_featured) score += 5;

    let reason = 'Popular structured track';
    if (matchedSkills.length > 0 && interestMatch) {
      reason = `Matches ${matchedSkills.slice(0, 2).join(', ')} and your interests`;
    } else if (matchedSkills.length > 0) {
      reason = `Matches your skills: ${matchedSkills.slice(0, 3).join(', ')}`;
    } else if (interestMatch) {
      reason = `Aligned with your interest in ${internship.category?.name || 'this domain'}`;
    } else if (internship.access_tier === 'free') {
      reason = 'Open free program to build your portfolio';
    }

    return { internship, score, matchedSkills, reason };
  });

  return scored.sort((a, b) => b.score - a.score).slice(0, limit);
}

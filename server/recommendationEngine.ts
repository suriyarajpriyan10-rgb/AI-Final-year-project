import {
  ProjectRecord,
  RecommendationExplanation,
  RecommendationFilters,
  RecommendedProject,
  ScoreBreakdown,
  StudentProfile,
} from '../src/types.js';
import { extractNormalizedSet, findMatchedItems, preprocessText } from './nlpProcessor.js';
import { cosineSimilarity, fitTfidf, jaccardSimilarity, transformVector } from './similarityCalculator.js';

/**
 * Feature weights specified by the project requirements:
 * - Description & Interests: 30%
 * - Technical Skills:        25%
 * - Domain Matching:         20%
 * - Technology Matching:     15%
 * - Career Goal Matching:    10%
 */
export const WEIGHTS = {
  DESCRIPTION_INTEREST: 0.30,
  TECHNICAL_SKILLS: 0.25,
  DOMAIN_MATCH: 0.20,
  TECHNOLOGY_MATCH: 0.15,
  CAREER_GOAL: 0.10,
} as const;

export function buildExplanation(
  student: StudentProfile,
  project: ProjectRecord,
  breakdown: ScoreBreakdown
): RecommendationExplanation {
  const matchingSkills = findMatchedItems(
    [...(student.technical_skills || []), ...(student.programming_languages || [])],
    [...(project.required_skills || []), ...(project.programming_languages || [])]
  );

  const matchingTechnologies = findMatchedItems(
    [...(student.preferred_technologies || []), ...(student.technical_skills || [])],
    project.technologies || []
  );

  const matchingLanguages = findMatchedItems(
    student.programming_languages || [],
    project.programming_languages || []
  );

  const interestTokens = extractNormalizedSet(student.academic_interests || []);
  const projectInterestPool = [
    project.title,
    project.domain,
    project.application_area,
    ...(project.keywords || []),
    project.description,
  ];
  const projectInterestTokens = extractNormalizedSet(projectInterestPool);
  const matchingInterests: string[] = [];

  for (const interest of student.academic_interests || []) {
    const tokens = preprocessText(interest, { deduplicate: true });
    if (tokens.some((t) => projectInterestTokens.has(t))) {
      matchingInterests.push(interest.trim());
    }
  }
  // If student interests share keyword overlap with project domain/area, retain clear labels
  if (matchingInterests.length === 0 && interestTokens.size > 0) {
    for (const kw of project.keywords || []) {
      const kwTokens = preprocessText(kw, { deduplicate: true });
      if (kwTokens.some((t) => interestTokens.has(t))) {
        matchingInterests.push(kw);
      }
    }
  }

  const domainMatched =
    Boolean(student.preferred_domain) &&
    student.preferred_domain.trim().toLowerCase() !== 'any' &&
    project.domain.trim().toLowerCase() === student.preferred_domain.trim().toLowerCase();

  // Compute skills the student needs to learn (present in project, absent from student)
  const knownLower = new Set(
    [
      ...(student.technical_skills || []),
      ...(student.programming_languages || []),
      ...(student.preferred_technologies || []),
    ].map((s) => s.trim().toLowerCase())
  );

  const projectSkillsCombined = Array.from(
    new Set([...(project.required_skills || []), ...(project.technologies || [])])
  );
  const skillsToLearn = projectSkillsCombined.filter((req) => {
    const lowerReq = req.trim().toLowerCase();
    for (const k of knownLower) {
      if (k === lowerReq || (k.length >= 3 && (lowerReq.includes(k) || k.includes(lowerReq)))) {
        return false;
      }
    }
    return true;
  });

  // Dynamically assemble human-readable explanation strictly from real matches
  const reasons: string[] = [];
  if (domainMatched) {
    reasons.push(`directly aligns with your preferred domain (${project.domain})`);
  } else if (breakdown.domain_match >= 40) {
    reasons.push(`shares strong thematic overlap with ${student.preferred_domain || 'your selected focus'}`);
  }

  if (matchingInterests.length > 0) {
    reasons.push(`reflects your interest in ${matchingInterests.slice(0, 3).join(', ')}`);
  }

  if (matchingSkills.length > 0) {
    reasons.push(`builds on your existing skills (${matchingSkills.slice(0, 4).join(', ')})`);
  }

  if (matchingTechnologies.length > 0) {
    reasons.push(`uses familiar technologies including ${matchingTechnologies.slice(0, 3).join(', ')}`);
  }

  const careerAlignment =
    breakdown.career_goal >= 35 && student.career_goal
      ? `Supports your goal toward ${student.career_goal} through ${(project.career_relevance || []).slice(0, 2).join(' and ') || project.domain}.`
      : `Relevant career pathways include ${(project.career_relevance || []).slice(0, 2).join(', ') || project.domain}.`;

  let summary: string;
  if (reasons.length > 0) {
    summary = `This project ${reasons.join(' and ')}. ${careerAlignment}`;
  } else {
    summary = `This project scored via semantic similarity across ${project.domain} and ${project.application_area}. ${careerAlignment}`;
  }

  return {
    summary,
    matching_skills: matchingSkills,
    matching_technologies: matchingTechnologies,
    matching_interests: Array.from(new Set(matchingInterests)).slice(0, 6),
    matching_languages: matchingLanguages,
    domain_matched: domainMatched,
    skills_to_learn: skillsToLearn.slice(0, 6),
    career_alignment: careerAlignment,
  };
}

/**
 * Generates ranked, filtered, explained recommendations using TF-IDF + Cosine Similarity.
 */
export function generateRecommendations(
  student: StudentProfile,
  projects: ProjectRecord[],
  filters: RecommendationFilters = {}
): RecommendedProject[] {
  if (!projects || projects.length === 0) return [];

  const excludedIds = new Set(student.selected_project_ids || []);

  // Build separate corpora for each weighted component to avoid cross-field dilution
  const descDocs = projects.map((p) =>
    preprocessText([p.title, p.description, p.application_area, ...(p.keywords || [])])
  );
  const skillDocs = projects.map((p) =>
    preprocessText([...(p.required_skills || []), ...(p.programming_languages || [])])
  );
  const domainDocs = projects.map((p) =>
    preprocessText([p.domain, p.application_area, ...(p.keywords || [])])
  );
  const techDocs = projects.map((p) =>
    preprocessText([...(p.technologies || []), ...(p.programming_languages || [])])
  );
  const careerDocs = projects.map((p) =>
    preprocessText([...(p.career_relevance || []), p.domain, p.application_area])
  );

  // Fit TF-IDF vectorizers
  const descModel = fitTfidf(descDocs);
  const skillModel = fitTfidf(skillDocs);
  const domainModel = fitTfidf(domainDocs);
  const techModel = fitTfidf(techDocs);
  const careerModel = fitTfidf(careerDocs);

  // Build student query vectors
  const studentDescTokens = preprocessText([
    ...(student.academic_interests || []),
    student.preferred_domain || '',
    student.preferred_project_type || '',
    student.career_goal || '',
    ...(student.technical_skills || []),
  ]);
  const studentSkillTokens = preprocessText([
    ...(student.technical_skills || []),
    ...(student.programming_languages || []),
  ]);
  const studentDomainTokens = preprocessText([
    student.preferred_domain && student.preferred_domain !== 'Any' ? student.preferred_domain : '',
    ...(student.academic_interests || []),
  ]);
  const studentTechTokens = preprocessText([
    ...(student.preferred_technologies || []),
    ...(student.programming_languages || []),
    ...(student.technical_skills || []),
  ]);
  const studentCareerTokens = preprocessText([
    student.career_goal || '',
    student.department || '',
    ...(student.academic_interests || []),
  ]);

  const sDescVec = transformVector(descModel, studentDescTokens);
  const sSkillVec = transformVector(skillModel, studentSkillTokens);
  const sDomainVec = transformVector(domainModel, studentDomainTokens);
  const sTechVec = transformVector(techModel, studentTechTokens);
  const sCareerVec = transformVector(careerModel, studentCareerTokens);

  const studentSkillSet = extractNormalizedSet([
    ...(student.technical_skills || []),
    ...(student.programming_languages || []),
  ]);
  const studentTechSet = extractNormalizedSet([
    ...(student.preferred_technologies || []),
    ...(student.programming_languages || []),
  ]);

  // Compute raw weighted scores across all non-excluded projects
  const scored: Array<{
    project: ProjectRecord;
    rawScore: number;
    rawBreakdown: {
      desc: number;
      skill: number;
      domain: number;
      tech: number;
      career: number;
    };
  }> = [];

  for (let i = 0; i < projects.length; i++) {
    const project = projects[i];
    if (excludedIds.has(project.project_id)) continue;

    // Component 1: Description & Interests (TF-IDF Cosine Similarity)
    const descSim = cosineSimilarity(sDescVec, descModel.corpusVectors[i]);

    // Component 2: Technical Skills (TF-IDF Cosine + coverage ratio blend)
    const skillCos = cosineSimilarity(sSkillVec, skillModel.corpusVectors[i]);
    const projSkillSet = extractNormalizedSet([
      ...(project.required_skills || []),
      ...(project.programming_languages || []),
    ]);
    let skillOverlapCount = 0;
    for (const term of projSkillSet) {
      if (studentSkillSet.has(term)) skillOverlapCount++;
    }
    const skillCoverage = projSkillSet.size > 0 ? skillOverlapCount / projSkillSet.size : 0;
    const skillSim = Math.min(1, skillCos * 0.6 + skillCoverage * 0.4);

    // Component 3: Domain Matching (exact preferred domain bonus + TF-IDF cosine)
    const domainExact =
      Boolean(student.preferred_domain) &&
      student.preferred_domain !== 'Any' &&
      project.domain.toLowerCase() === student.preferred_domain.toLowerCase();
    const domainCos = cosineSimilarity(sDomainVec, domainModel.corpusVectors[i]);
    const domainSim = domainExact ? Math.min(1, 0.72 + domainCos * 0.28) : domainCos * 0.75;

    // Component 4: Technology Matching (TF-IDF Cosine + Jaccard blend)
    const techCos = cosineSimilarity(sTechVec, techModel.corpusVectors[i]);
    const projTechSet = extractNormalizedSet([
      ...(project.technologies || []),
      ...(project.programming_languages || []),
    ]);
    const techJaccard = jaccardSimilarity(studentTechSet, projTechSet);
    const techSim = Math.min(1, techCos * 0.65 + techJaccard * 0.35);

    // Component 5: Career Goal Matching
    const careerSim = cosineSimilarity(sCareerVec, careerModel.corpusVectors[i]);

    // Small difficulty alignment factor applied softly inside raw score
    let difficultyBonus = 0;
    if (
      student.preferred_difficulty &&
      student.preferred_difficulty !== 'Any' &&
      project.difficulty.toLowerCase() === student.preferred_difficulty.toLowerCase()
    ) {
      difficultyBonus = 0.04;
    }

    const weighted =
      descSim * WEIGHTS.DESCRIPTION_INTEREST +
      skillSim * WEIGHTS.TECHNICAL_SKILLS +
      domainSim * WEIGHTS.DOMAIN_MATCH +
      techSim * WEIGHTS.TECHNOLOGY_MATCH +
      careerSim * WEIGHTS.CAREER_GOAL +
      difficultyBonus;

    scored.push({
      project,
      rawScore: Math.max(0, Math.min(1, weighted)),
      rawBreakdown: {
        desc: descSim,
        skill: skillSim,
        domain: domainSim,
        tech: techSim,
        career: careerSim,
      },
    });
  }

  // Normalize scores proportionally onto a clean 0-100 scale relative to the theoretical
  // max similarity distribution (preserving real zero scores when profile is empty).
  const maxRaw = scored.reduce((max, item) => Math.max(max, item.rawScore), 0);
  const scaleFactor = maxRaw > 0.001 ? Math.min(1 / Math.max(maxRaw, 0.55), 1.45) : 0;

  let results: RecommendedProject[] = scored.map((item) => {
    const normalizedOverall =
      maxRaw > 0.001
        ? Math.min(99, Math.max(0, Math.round(item.rawScore * scaleFactor * 100)))
        : 0;

    const score_breakdown: ScoreBreakdown = {
      description_interest: Math.round(Math.min(100, item.rawBreakdown.desc * 100)),
      technical_skills: Math.round(Math.min(100, item.rawBreakdown.skill * 100)),
      domain_match: Math.round(Math.min(100, item.rawBreakdown.domain * 100)),
      technology_match: Math.round(Math.min(100, item.rawBreakdown.tech * 100)),
      career_goal: Math.round(Math.min(100, item.rawBreakdown.career * 100)),
    };

    const explanation = buildExplanation(student, item.project, score_breakdown);

    return {
      ...item.project,
      match_score: normalizedOverall,
      rank: 0,
      score_breakdown,
      explanation,
    };
  });

  // Sort descending by match score (ties broken deterministically by title)
  results.sort((a, b) => {
    if (b.match_score !== a.match_score) return b.match_score - a.match_score;
    return a.title.localeCompare(b.title);
  });

  // Apply combined user filters
  if (filters.domain && filters.domain !== 'All') {
    results = results.filter((p) => p.domain === filters.domain);
  }
  if (filters.difficulty && filters.difficulty !== 'All') {
    results = results.filter((p) => p.difficulty === filters.difficulty);
  }
  if (filters.duration && filters.duration !== 'All') {
    results = results.filter((p) => p.duration === filters.duration);
  }
  if (filters.technology && filters.technology !== 'All') {
    const tLower = filters.technology.toLowerCase();
    results = results.filter((p) =>
      p.technologies.some((t) => t.toLowerCase() === tLower)
    );
  }
  if (filters.language && filters.language !== 'All') {
    const lLower = filters.language.toLowerCase();
    results = results.filter((p) =>
      p.programming_languages.some((l) => l.toLowerCase() === lLower)
    );
  }
  if (typeof filters.min_score === 'number' && filters.min_score > 0) {
    results = results.filter((p) => p.match_score >= filters.min_score!);
  }
  if (filters.search && filters.search.trim()) {
    const q = filters.search.trim().toLowerCase();
    results = results.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.domain.toLowerCase().includes(q) ||
        p.application_area.toLowerCase().includes(q) ||
        p.technologies.some((t) => t.toLowerCase().includes(q)) ||
        p.required_skills.some((s) => s.toLowerCase().includes(q))
    );
  }

  // Apply Top-N cutoff (default 10 when specified, or up to 105 if requested)
  const topN = Math.max(1, Math.min(150, Number(filters.top_n) || 10));
  const sliced = results.slice(0, topN);

  return sliced.map((item, idx) => ({
    ...item,
    rank: idx + 1,
  }));
}

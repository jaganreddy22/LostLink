const { RELATED_CATEGORY_GROUPS } = require('../utils/constants');
const { normalizeText, tokenize, diceSimilarity, tokenOverlapMetrics } = require('../utils/textUtils');

const WEIGHTS = {
  category: 25,
  title: 25,
  description: 20,
  location: 20,
  date: 10,
};

const LOCATION_STOP_WORDS = new Set([
  'near', 'at', 'in', 'on', 'the', 'of', 'and', 'opposite', 'beside', 'behind',
  'front', 'area', 'section', 'floor', 'level', 'side', 'gate', 'block', 'room',
]);

const tokenizeLocation = (location = '') =>
  tokenize(location, { removeStopWords: false, keepSingleChar: true }).filter((t) => !LOCATION_STOP_WORDS.has(t));

const areCategoriesRelated = (catA, catB) =>
  RELATED_CATEGORY_GROUPS.some((group) => group.includes(catA) && group.includes(catB));

const classifyScore = (score) => {
  if (score >= 80) return 'Strong Match';
  if (score >= 60) return 'Possible Match';
  if (score >= 40) return 'Weak Match';
  return 'Not Recommended';
};

const scoreCategory = (source, candidate, reasons, differences) => {
  if (source.category === candidate.category) {
    reasons.push(`Same category: ${source.category}`);
    return WEIGHTS.category;
  }
  if (areCategoriesRelated(source.category, candidate.category)) {
    reasons.push(`Related categories: ${source.category} & ${candidate.category}`);
    differences.push(`Different category (${source.category} vs ${candidate.category})`);
    return 12;
  }
  differences.push(`Different category (${source.category} vs ${candidate.category})`);
  return 0;
};

const scoreTitle = (source, candidate, reasons, differences) => {
  const normA = normalizeText(source.title);
  const normB = normalizeText(candidate.title);
  if (!normA || !normB) return 0;

  if (normA === normB) {
    reasons.push(`Exact item name match: "${candidate.title}"`);
    return WEIGHTS.title;
  }

  const tokensA = tokenize(source.title, { removeStopWords: false });
  const tokensB = tokenize(candidate.title, { removeStopWords: false });
  const overlap = tokenOverlapMetrics(tokensA, tokensB);
  const dice = diceSimilarity(normA, normB);
  const containsBonus = normA.includes(normB) || normB.includes(normA) ? 0.15 : 0;

  // Weighted blend favoring both exact keyword overlap and character similarity
  const combined = Math.min(1, overlap.dice * 0.55 + overlap.containment * 0.25 + dice * 0.2 + containsBonus);
  const score = Math.round(combined * WEIGHTS.title);

  if (overlap.shared.length > 0) {
    reasons.push(`Shared item name terms: ${overlap.shared.slice(0, 5).join(', ')}`);
  }
  if (score < 12) {
    differences.push(`Item names differ ("${source.title}" vs "${candidate.title}")`);
  }

  return Math.min(WEIGHTS.title, Math.max(0, score));
};

const scoreDescription = (source, candidate, reasons, differences) => {
  // Combine description and identifying features for richer keyword matching
  // (NOTE: never leak private identifyingFeatures verbatim in public match reasons)
  const textA = `${source.description || ''} ${source.title || ''}`;
  const textB = `${candidate.description || ''} ${candidate.title || ''}`;
  const tokensA = tokenize(textA, { removeStopWords: true });
  const tokensB = tokenize(textB, { removeStopWords: true });

  if (!tokensA.length || !tokensB.length) {
    return 0;
  }

  const overlap = tokenOverlapMetrics(tokensA, tokensB);
  // Balance dice with containment so concise descriptions matching a detailed one still score fairly
  const combined = Math.min(1, overlap.dice * 0.5 + overlap.containment * 0.35 + overlap.jaccard * 0.15);
  const score = Math.round(combined * WEIGHTS.description);

  const descOnlyA = tokenize(source.description || '', { removeStopWords: true });
  const descOnlyB = tokenize(candidate.description || '', { removeStopWords: true });
  const descShared = tokenOverlapMetrics(descOnlyA, descOnlyB).shared;

  if (descShared.length > 0) {
    reasons.push(`Matching description keywords: ${descShared.slice(0, 6).join(', ')}`);
  } else if (overlap.shared.length > 0 && score >= 6) {
    reasons.push(`Partial detail overlap: ${overlap.shared.slice(0, 4).join(', ')}`);
  } else {
    differences.push('Limited keyword overlap between descriptions');
  }

  return Math.min(WEIGHTS.description, Math.max(0, score));
};

const scoreLocation = (source, candidate, reasons, differences) => {
  const normA = normalizeText(source.location);
  const normB = normalizeText(candidate.location);
  if (!normA || !normB) return 0;

  if (normA === normB) {
    reasons.push(`Exact location match: ${candidate.location}`);
    return WEIGHTS.location;
  }

  const tokensA = tokenizeLocation(source.location);
  const tokensB = tokenizeLocation(candidate.location);
  const overlap = tokenOverlapMetrics(tokensA, tokensB);
  const dice = diceSimilarity(normA, normB);
  const contains = normA.includes(normB) || normB.includes(normA);

  let combined = overlap.dice * 0.5 + overlap.containment * 0.3 + dice * 0.2;
  if (contains) {
    combined = Math.max(combined, 0.85);
  }
  const score = Math.round(Math.min(1, combined) * WEIGHTS.location);

  if (contains) {
    reasons.push(`Location matches closely: "${source.location}" & "${candidate.location}"`);
  } else if (overlap.shared.length > 0) {
    reasons.push(`Shared location area: ${overlap.shared.slice(0, 4).join(', ')}`);
    if (score < 16) {
      differences.push(`Specific location differs (${source.location} vs ${candidate.location})`);
    }
  } else {
    differences.push(`Different locations (${source.location} vs ${candidate.location})`);
  }

  return Math.min(WEIGHTS.location, Math.max(0, score));
};

const scoreDateProximity = (source, candidate, reasons, differences) => {
  const dateA = new Date(source.date);
  const dateB = new Date(candidate.date);
  if (Number.isNaN(dateA.getTime()) || Number.isNaN(dateB.getTime())) {
    return 0;
  }

  const msPerDay = 1000 * 60 * 60 * 24;
  const diffDays = Math.round(Math.abs(dateA.getTime() - dateB.getTime()) / msPerDay);

  // Check logical order: a found item is typically reported on or after the lost date
  const lostDate = source.type === 'lost' ? dateA : dateB;
  const foundDate = source.type === 'found' ? dateA : dateB;
  const foundBeforeLostDays = Math.round((lostDate.getTime() - foundDate.getTime()) / msPerDay);

  let baseScore = 0;
  if (diffDays <= 1) baseScore = 10;
  else if (diffDays <= 3) baseScore = 8;
  else if (diffDays <= 7) baseScore = 6;
  else if (diffDays <= 14) baseScore = 4;
  else if (diffDays <= 30) baseScore = 2;
  else baseScore = 0;

  if (foundBeforeLostDays > 1 && baseScore > 0) {
    baseScore = Math.max(1, baseScore - 2);
    differences.push(`Found date is ${foundBeforeLostDays} days before the reported lost date`);
  }

  if (diffDays === 0) {
    reasons.push('Reported on the exact same date');
  } else if (diffDays <= 3) {
    reasons.push(`Reported within ${diffDays} day${diffDays === 1 ? '' : 's'} of each other`);
  } else if (diffDays <= 7) {
    reasons.push(`Reported ${diffDays} days apart`);
  } else {
    differences.push(`Dates are ${diffDays} days apart`);
  }

  return Math.min(WEIGHTS.date, baseScore);
};

/**
 * Computes a transparent weighted match score (0–100) between two items.
 */
const calculateMatchScore = (sourceItem, candidateItem) => {
  const reasons = [];
  const differences = [];

  const categoryScore = scoreCategory(sourceItem, candidateItem, reasons, differences);
  const titleScore = scoreTitle(sourceItem, candidateItem, reasons, differences);
  const descriptionScore = scoreDescription(sourceItem, candidateItem, reasons, differences);
  const locationScore = scoreLocation(sourceItem, candidateItem, reasons, differences);
  const dateScore = scoreDateProximity(sourceItem, candidateItem, reasons, differences);

  const totalScore = Math.min(
    100,
    categoryScore + titleScore + descriptionScore + locationScore + dateScore
  );

  return {
    totalScore,
    classification: classifyScore(totalScore),
    breakdown: {
      category: { score: categoryScore, max: WEIGHTS.category },
      title: { score: titleScore, max: WEIGHTS.title },
      description: { score: descriptionScore, max: WEIGHTS.description },
      location: { score: locationScore, max: WEIGHTS.location },
      date: { score: dateScore, max: WEIGHTS.date },
    },
    reasons,
    differences,
  };
};

/**
 * Ranks opposite-type candidate items against sourceItem using calculateMatchScore.
 */
const findPotentialMatches = (sourceItem, candidates, { minScore = 0, limit = 10 } = {}) => {
  return candidates
    .filter((candidate) => {
      if (String(candidate._id) === String(sourceItem._id)) return false;
      if (candidate.type === sourceItem.type) return false;
      if (candidate.status === 'removed') return false;
      return true;
    })
    .map((candidate) => {
      const evaluation = calculateMatchScore(sourceItem, candidate);
      return {
        item: candidate,
        ...evaluation,
      };
    })
    .filter((entry) => entry.totalScore >= minScore)
    .sort((a, b) => {
      if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
      return new Date(b.item.createdAt) - new Date(a.item.createdAt);
    })
    .slice(0, limit);
};

module.exports = {
  WEIGHTS,
  classifyScore,
  calculateMatchScore,
  findPotentialMatches,
};

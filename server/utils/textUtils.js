const STOP_WORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'but', 'if', 'in', 'on', 'at', 'to', 'for',
  'of', 'with', 'by', 'from', 'as', 'is', 'was', 'were', 'are', 'be', 'been',
  'being', 'it', 'its', 'this', 'that', 'these', 'those', 'my', 'your', 'our',
  'their', 'i', 'me', 'we', 'you', 'he', 'she', 'they', 'them', 'lost', 'found',
  'item', 'thing', 'stuff', 'please', 'help', 'contact', 'near', 'around',
  'very', 'some', 'any', 'has', 'have', 'had', 'not', 'no', 'into', 'out',
  'about', 'also', 'can', 'will', 'just', 'inside', 'outside', 'maybe', 'left',
  'missing', 'misplaced', 'dropped', 'picked', 'seen', 'last', 'morning',
  'evening', 'afternoon', 'night', 'today', 'yesterday',
]);

const normalizeText = (text = '') =>
  String(text)
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/**
 * Light singularization so "keys" matches "key", "wallets" matches "wallet",
 * "glasses" stays distinguishable, etc.
 */
const stemToken = (token) => {
  if (token.length <= 3) return token;
  if (token.endsWith('ies') && token.length > 4) {
    return `${token.slice(0, -3)}y`;
  }
  if (token.endsWith('es') && (token.endsWith('ches') || token.endsWith('shes') || token.endsWith('xes') || token.endsWith('ses'))) {
    return token.slice(0, -2);
  }
  if (token.endsWith('s') && !token.endsWith('ss')) {
    return token.slice(0, -1);
  }
  return token;
};

const tokenize = (text = '', { removeStopWords = true, keepSingleChar = false } = {}) => {
  const normalized = normalizeText(text);
  if (!normalized) return [];
  const rawTokens = normalized.split(' ').filter((t) => keepSingleChar ? t.length >= 1 : t.length > 1);
  const filtered = removeStopWords ? rawTokens.filter((t) => !STOP_WORDS.has(t)) : rawTokens;
  return [...new Set(filtered.map(stemToken))];
};

const buildBigrams = (str) => {
  const clean = normalizeText(str).replace(/\s+/g, '');
  if (clean.length < 2) return clean ? [clean] : [];
  const grams = [];
  for (let i = 0; i < clean.length - 1; i += 1) {
    grams.push(clean.slice(i, i + 2));
  }
  return grams;
};

const diceSimilarity = (strA, strB) => {
  const a = normalizeText(strA);
  const b = normalizeText(strB);
  if (!a || !b) return 0;
  if (a === b) return 1;

  const gramsA = buildBigrams(a);
  const gramsB = buildBigrams(b);
  if (gramsA.length === 0 || gramsB.length === 0) return 0;

  const freq = new Map();
  for (const g of gramsA) {
    freq.set(g, (freq.get(g) || 0) + 1);
  }

  let matches = 0;
  for (const g of gramsB) {
    const count = freq.get(g) || 0;
    if (count > 0) {
      matches += 1;
      freq.set(g, count - 1);
    }
  }

  return (2 * matches) / (gramsA.length + gramsB.length);
};

const tokenOverlapMetrics = (tokensA, tokensB) => {
  if (!tokensA.length || !tokensB.length) {
    return { shared: [], jaccard: 0, dice: 0, containment: 0 };
  }
  const setA = new Set(tokensA);
  const setB = new Set(tokensB);
  const shared = tokensA.filter((t) => setB.has(t));
  const unionSize = new Set([...setA, ...setB]).size;
  const minSize = Math.min(setA.size, setB.size);

  return {
    shared,
    jaccard: unionSize ? shared.length / unionSize : 0,
    dice: (2 * shared.length) / (setA.size + setB.size),
    containment: minSize ? shared.length / minSize : 0,
  };
};

module.exports = {
  normalizeText,
  stemToken,
  tokenize,
  diceSimilarity,
  tokenOverlapMetrics,
};

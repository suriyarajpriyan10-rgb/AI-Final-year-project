/**
 * Reusable NLP Preprocessing Module
 * Pipeline:
 * 1. Lowercase conversion
 * 2. Punctuation & special character removal
 * 3. Tokenization
 * 4. Stop-word removal
 * 5. Lightweight Porter-style stemming & lemmatization normalization
 * 6. Deduplication option & safe handling of empty/missing input
 */

const STOP_WORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'but', 'if', 'while', 'with', 'without',
  'to', 'of', 'in', 'for', 'on', 'at', 'by', 'from', 'as', 'into', 'like',
  'through', 'after', 'over', 'between', 'out', 'against', 'during', 'before',
  'under', 'around', 'among', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
  'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'should', 'could',
  'can', 'may', 'might', 'must', 'shall', 'this', 'that', 'these', 'those',
  'it', 'its', 'they', 'them', 'their', 'we', 'our', 'you', 'your', 'i', 'me',
  'my', 'he', 'him', 'his', 'she', 'her', 'who', 'whom', 'which', 'what',
  'where', 'when', 'why', 'how', 'all', 'any', 'both', 'each', 'few', 'more',
  'most', 'other', 'some', 'such', 'no', 'nor', 'not', 'only', 'own', 'same',
  'so', 'than', 'too', 'very', 's', 't', 'just', 'don', 'now', 'using', 'used',
  'use', 'based', 'system', 'project', 'application', 'platform', 'tool',
  'build', 'building', 'create', 'creating', 'develop', 'developing', 'also',
  'well', 'via', 'per', 'etc', 'help', 'helps', 'allow', 'allows', 'enable',
  'enables', 'provide', 'provides', 'real', 'time', 'student', 'students',
]);

// Domain-specific normalization preserves important acronyms & tokens
const SYNONYM_MAP: Record<string, string> = {
  ml: 'machinelearning',
  ai: 'artificialintelligence',
  nlp: 'naturallanguageprocessing',
  cv: 'computervision',
  dl: 'deeplearning',
  iot: 'internetofthings',
  js: 'javascript',
  ts: 'typescript',
  py: 'python',
  k8s: 'kubernetes',
  db: 'database',
  api: 'api',
  ui: 'interface',
  ux: 'experience',
  cnn: 'convolutionalneuralnetwork',
  rnn: 'recurrentneuralnetwork',
  llm: 'largelanguagemodel',
  healthcare: 'health',
  medical: 'health',
  clinical: 'health',
  agricultural: 'agriculture',
  farming: 'agriculture',
  farms: 'agriculture',
  educational: 'education',
  learning: 'learn',
  predictive: 'predict',
  prediction: 'predict',
  predictions: 'predict',
  classification: 'classify',
  classifier: 'classify',
  detection: 'detect',
  detector: 'detect',
  monitoring: 'monitor',
  analysis: 'analyze',
  analytics: 'analyze',
  visualization: 'visualize',
  visualizations: 'visualize',
  security: 'secure',
  cybersecurity: 'cybersecure',
  cryptography: 'crypto',
  autonomous: 'autonomy',
  automation: 'automate',
  automated: 'automate',
  recommendation: 'recommend',
  recommendations: 'recommend',
  recommender: 'recommend',
  clustering: 'cluster',
  forecasting: 'forecast',
  optimization: 'optimize',
  scheduling: 'schedule',
  deployment: 'deploy',
  segmentation: 'segment',
  recognition: 'recognize',
};

const PRESERVED_COMPOUNDS = new Set([
  'machinelearning',
  'deeplearning',
  'naturallanguageprocessing',
  'computervision',
  'artificialintelligence',
  'datascience',
  'internetofthings',
  'cloudcomputing',
  'webdevelopment',
  'softwareengineering',
  'scikitlearn',
  'tfidf',
  'nodejs',
  'nextjs',
  'reactjs',
  'vuejs',
  'cplusplus',
  'csharp',
]);

/**
 * Lightweight suffix stripper resembling Porter stemmer rules
 * tailored for technical academic vocabulary.
 */
export function stemToken(word: string): string {
  if (word.length <= 3) return word;
  if (PRESERVED_COMPOUNDS.has(word)) return word;
  if (SYNONYM_MAP[word]) return SYNONYM_MAP[word];

  let token = word;
  const suffixes = [
    'ization', 'ational', 'fulness', 'ousness', 'iveness',
    'tional', 'biliti', 'ation', 'ition', 'alism', 'ement',
    'ments', 'ities', 'icity', 'ances', 'ences', 'ables',
    'ibles', 'ating', 'izing', 'ified', 'ingly', 'edly',
    'ness', 'ment', 'able', 'ible', 'ance', 'ence', 'tion',
    'sion', 'ator', 'izer', 'ical', 'ious', 'eous', 'ive',
    'ous', 'ful', 'less', 'ing', 'ies', 'ied', 'ers', 'est',
    'ism', 'ist', 'ity', 'ary', 'ory', 'ed', 'er', 'es', 'ly',
  ];

  for (const suffix of suffixes) {
    if (token.endsWith(suffix) && token.length - suffix.length >= 3) {
      if (suffix === 'ies' || suffix === 'ied') {
        token = token.slice(0, -suffix.length) + 'y';
      } else {
        token = token.slice(0, -suffix.length);
      }
      break;
    }
  }

  // Trailing plural 's'
  if (token.endsWith('s') && !token.endsWith('ss') && token.length > 4) {
    token = token.slice(0, -1);
  }

  return SYNONYM_MAP[token] || token;
}

/**
 * Normalizes a string or array of strings into clean preprocessed tokens.
 */
export function preprocessText(
  input: string | string[] | null | undefined,
  options: { deduplicate?: boolean } = {}
): string[] {
  if (!input) return [];
  const rawText = Array.isArray(input) ? input.join(' ') : String(input);
  if (!rawText.trim()) return [];

  // 1. Lowercase
  let cleaned = rawText.toLowerCase();

  // Preserve compound technical phrases before stripping punctuation
  cleaned = cleaned
    .replace(/\bc\+\+/g, 'cplusplus')
    .replace(/\bc#/g, 'csharp')
    .replace(/node\.js/g, 'nodejs')
    .replace(/next\.js/g, 'nextjs')
    .replace(/react\.js/g, 'reactjs')
    .replace(/vue\.js/g, 'vuejs')
    .replace(/scikit-learn/g, 'scikitlearn')
    .replace(/sci-kit/g, 'scikitlearn')
    .replace(/tf-idf/g, 'tfidf')
    .replace(/machine learning/g, 'machine learning machinelearning')
    .replace(/deep learning/g, 'deep learning deeplearning')
    .replace(/natural language processing/g, 'natural language processing naturallanguageprocessing')
    .replace(/computer vision/g, 'computer vision computervision')
    .replace(/artificial intelligence/g, 'artificial intelligence artificialintelligence')
    .replace(/data science/g, 'data science datascience')
    .replace(/internet of things/g, 'internet of things internetofthings')
    .replace(/cloud computing/g, 'cloud computing cloudcomputing')
    .replace(/web development/g, 'web development webdevelopment')
    .replace(/software engineering/g, 'software engineering softwareengineering');

  // 2 & 3. Remove punctuation and special characters
  cleaned = cleaned.replace(/[^a-z0-9\s]/g, ' ');

  // 4. Tokenize & collapse whitespace
  const rawTokens = cleaned.split(/\s+/).filter((t) => t.length >= 2);

  // 5. Remove stop words & 6. Stem/normalize
  const processed: string[] = [];
  for (const token of rawTokens) {
    if (STOP_WORDS.has(token)) continue;
    // Drop pure numeric tokens unless meaningful length
    if (/^\d+$/.test(token)) continue;
    const stemmed = stemToken(token);
    if (stemmed.length >= 2 && !STOP_WORDS.has(stemmed)) {
      processed.push(stemmed);
    }
  }

  // 7. Optional deduplication
  if (options.deduplicate) {
    return Array.from(new Set(processed));
  }
  return processed;
}

/**
 * Joins preprocessed tokens back into normalized text.
 */
export function normalizeText(input: string | string[] | null | undefined): string {
  return preprocessText(input).join(' ');
}

/**
 * Extracts normalized unique terms for overlap/explanation checks.
 */
export function extractNormalizedSet(items: string[] | string | null | undefined): Set<string> {
  return new Set(preprocessText(items, { deduplicate: true }));
}

/**
 * Exact case-insensitive fuzzy phrase matching for user-facing skill/tech explanations.
 */
export function findMatchedItems(studentItems: string[], projectItems: string[]): string[] {
  if (!studentItems?.length || !projectItems?.length) return [];

  const matched: string[] = [];
  const studentLower = studentItems.map((s) => s.trim().toLowerCase()).filter(Boolean);
  const studentStemmed = new Set(preprocessText(studentItems, { deduplicate: true }));

  for (const pItem of projectItems) {
    const cleanP = pItem.trim();
    const lowerP = cleanP.toLowerCase();
    if (!cleanP) continue;

    // Exact or substring match
    const directHit = studentLower.some(
      (s) => s === lowerP || (s.length >= 3 && (lowerP.includes(s) || s.includes(lowerP)))
    );

    if (directHit) {
      matched.push(cleanP);
      continue;
    }

    // Stemmed token overlap for multi-word items
    const pTokens = preprocessText(cleanP, { deduplicate: true });
    if (pTokens.length > 0 && pTokens.every((t) => studentStemmed.has(t))) {
      matched.push(cleanP);
    }
  }

  return Array.from(new Set(matched));
}

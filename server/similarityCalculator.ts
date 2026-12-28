/**
 * TF-IDF Vectorization & Cosine Similarity Calculator
 * Implements:
 *   TF(t, d) = count(t, d) / total_terms(d)  (sublinear 1 + log(count) option)
 *   IDF(t)   = log((1 + N) / (1 + DF(t))) + 1  (smooth IDF matching scikit-learn)
 *   Cosine Similarity = (A · B) / (||A|| × ||B||)
 *
 * Safely handles zero vectors, empty corpora, and unseen tokens.
 */

export type SparseVector = Map<string, number>;

export interface TfidfModel {
  vocabulary: Map<string, number>;
  idf: Map<string, number>;
  documentCount: number;
  corpusVectors: SparseVector[];
}

/**
 * Fits a smoothed TF-IDF model over an array of tokenized documents.
 */
export function fitTfidf(tokenizedDocs: string[][]): TfidfModel {
  const N = tokenizedDocs.length;
  const df = new Map<string, number>();

  for (const tokens of tokenizedDocs) {
    const uniqueTerms = new Set(tokens);
    for (const term of uniqueTerms) {
      df.set(term, (df.get(term) ?? 0) + 1);
    }
  }

  const vocabulary = new Map<string, number>();
  const idf = new Map<string, number>();
  let idx = 0;

  for (const [term, docFreq] of df.entries()) {
    vocabulary.set(term, idx++);
    // Smooth IDF identical to scikit-learn TfidfVectorizer(smooth_idf=True)
    idf.set(term, Math.log((1 + N) / (1 + docFreq)) + 1);
  }

  const model: TfidfModel = {
    vocabulary,
    idf,
    documentCount: N,
    corpusVectors: [],
  };

  model.corpusVectors = tokenizedDocs.map((tokens) => transformVector(model, tokens));
  return model;
}

/**
 * Transforms a tokenized document into an L2-normalized TF-IDF sparse vector.
 */
export function transformVector(model: TfidfModel, tokens: string[]): SparseVector {
  const vector: SparseVector = new Map();
  if (!tokens || tokens.length === 0) return vector;

  const termCounts = new Map<string, number>();
  for (const term of tokens) {
    if (model.idf.has(term)) {
      termCounts.set(term, (termCounts.get(term) ?? 0) + 1);
    }
  }

  if (termCounts.size === 0) return vector;

  let squaredSum = 0;
  for (const [term, count] of termCounts.entries()) {
    // Sublinear term frequency dampening: 1 + log(count)
    const tf = 1 + Math.log(count);
    const idfVal = model.idf.get(term) ?? 0;
    const weight = tf * idfVal;
    vector.set(term, weight);
    squaredSum += weight * weight;
  }

  const norm = Math.sqrt(squaredSum);
  if (norm === 0) return new Map();

  for (const [term, weight] of vector.entries()) {
    vector.set(term, weight / norm);
  }

  return vector;
}

/**
 * Computes Cosine Similarity = (A · B) / (||A|| × ||B||)
 * Returns a value in [0, 1]. Returns 0 safely if either vector has zero magnitude.
 */
export function cosineSimilarity(vecA: SparseVector, vecB: SparseVector): number {
  if (vecA.size === 0 || vecB.size === 0) return 0;

  let dotProduct = 0;
  let normASq = 0;
  let normBSq = 0;

  for (const val of vecA.values()) {
    normASq += val * val;
  }
  for (const val of vecB.values()) {
    normBSq += val * val;
  }

  const denom = Math.sqrt(normASq) * Math.sqrt(normBSq);
  if (denom === 0) return 0;

  // Iterate over the smaller map for efficiency
  const [smaller, larger] = vecA.size <= vecB.size ? [vecA, vecB] : [vecB, vecA];
  for (const [term, val] of smaller.entries()) {
    const other = larger.get(term);
    if (other !== undefined) {
      dotProduct += val * other;
    }
  }

  const score = dotProduct / denom;
  return Math.max(0, Math.min(1, Number.isFinite(score) ? score : 0));
}

/**
 * Computes Jaccard similarity fallback for exact normalized sets.
 */
export function jaccardSimilarity(setA: Set<string>, setB: Set<string>): number {
  if (setA.size === 0 || setB.size === 0) return 0;
  let intersection = 0;
  for (const item of setA) {
    if (setB.has(item)) intersection++;
  }
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

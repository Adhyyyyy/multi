/**
 * EchoMind-AI Face & Object Recognition Engine
 * Implements 128-dimensional facial embedding vector comparisons & object cosine similarity
 * strictly according to SRS FR-FRM-02 and FR-FRM-03
 */

export interface MatchResult {
  matched: boolean;
  entityId?: string;
  entityName?: string;
  entityType?: string;
  relationshipLabel?: string;
  distance: number;
  confidence: number;
}

/**
 * Calculates Euclidean distance between two embedding vectors.
 */
export function euclideanDistance(vectorA: number[], vectorB: number[]): number {
  if (vectorA.length !== vectorB.length) {
    throw new Error(`Vector dimension mismatch: ${vectorA.length} vs ${vectorB.length}`);
  }

  let sum = 0;
  for (let i = 0; i < vectorA.length; i++) {
    const diff = vectorA[i] - vectorB[i];
    sum += diff * diff;
  }
  return Math.sqrt(sum);
}

/**
 * Calculates Cosine similarity between two vector embeddings.
 */
export function cosineSimilarity(vectorA: number[], vectorB: number[]): number {
  if (vectorA.length !== vectorB.length) {
    throw new Error(`Vector dimension mismatch: ${vectorA.length} vs ${vectorB.length}`);
  }

  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < vectorA.length; i++) {
    dotProduct += vectorA[i] * vectorB[i];
    normA += vectorA[i] * vectorA[i];
    normB += vectorB[i] * vectorB[i];
  }

  if (normA === 0 || normB === 0) return 0;
  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

/**
 * Matches an input 128D face or object vector against enrolled reference vectors.
 * - For `person_face`: uses standard Dlib/face-api 128D Euclidean distance (threshold <= 0.52),
 *   because face-api descriptors are non-unit-norm (~1.4) where strangers still have low cosine distance (~0.13).
 * - For `personal_object` / `photograph_heirloom`: uses MobileNet L2-normalized Cosine distance (threshold <= 0.35).
 */
export function findBestFaceMatch(
  queryVector: number[],
  enrolledEntities: Array<{
    id: string;
    name: string;
    entity_type?: string;
    relationship_label?: string | null;
    face_descriptor?: number[] | null;
  }>,
  threshold?: number,
  mode: "face" | "object" = "face"
): MatchResult {
  const effectiveThreshold = threshold ?? (mode === "face" ? 0.52 : 0.35);

  let bestMatch: MatchResult = {
    matched: false,
    distance: Infinity,
    confidence: 0,
  };

  for (const entity of enrolledEntities) {
    if (!entity.face_descriptor || entity.face_descriptor.length !== queryVector.length) {
      continue;
    }

    if (mode === "face" && entity.entity_type && entity.entity_type !== "person_face") {
      continue;
    }
    if (mode === "object" && entity.entity_type === "person_face") {
      continue;
    }

    const euclidDist = euclideanDistance(queryVector, entity.face_descriptor);
    const cosSim = cosineSimilarity(queryVector, entity.face_descriptor);
    const cosDist = Math.max(0, 1 - cosSim);

    const metricDistance = mode === "face" ? euclidDist : cosDist;
    const isMatched = metricDistance <= effectiveThreshold;

    if (metricDistance < bestMatch.distance) {
      const confidence =
        mode === "face"
          ? Math.max(0, Math.min(0.99, cosSim))
          : Math.max(0, Math.min(0.99, cosSim));

      bestMatch = {
        matched: isMatched,
        entityId: entity.id,
        entityName: entity.name,
        entityType: entity.entity_type,
        relationshipLabel: entity.relationship_label || undefined,
        distance: Number(metricDistance.toFixed(4)),
        confidence: Number(confidence.toFixed(2)),
      };
    }
  }

  return bestMatch;
}

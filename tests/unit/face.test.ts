import { describe, it, expect } from 'vitest';
import {
  float32ToInt8Embedding,
  cosineSimilarityInt8,
  averageEmbeddingsInt8,
  matchEmbeddingAgainstFaces,
  FaceRecord
} from '../../src/lib/faceEngine';

describe('Phase 6 Face Search: 128-d int8 embeddings, cosine similarity, accuracy & 8,000-embedding benchmark', () => {
  it('quantizes 128-d Float32 embeddings to int8 and achieves >80% recall and <1% false match rate', () => {
    // Generate 20 distinct synthetic identities in 128-d space
    const identities: Float32Array[] = [];
    for (let p = 0; p < 20; p++) {
      const vec = new Float32Array(128);
      for (let i = 0; i < 128; i++) {
        vec[i] = Math.sin((p + 1) * (i + 1) * 0.37) + Math.cos((p + 3) * i * 0.19);
      }
      identities.push(vec);
    }

    // Create 5 noisy observations per identity (100 gallery faces total)
    const gallery: Array<{ personId: number; rec: FaceRecord }> = [];
    for (let p = 0; p < 20; p++) {
      for (let s = 0; s < 5; s++) {
        const noisy = new Float32Array(128);
        for (let i = 0; i < 128; i++) {
          const jitter = Math.sin((s + 1) * (i + 2) * 1.13) * 0.18;
          noisy[i] = identities[p][i] + jitter;
        }
        const int8 = float32ToInt8Embedding(noisy);
        gallery.push({
          personId: p,
          rec: {
            id: `face_${p}_${s}`,
            photo_id: `photo_${p}_${s}`,
            event_id: 'evt_bench',
            embedding: Array.from(int8),
            box: { x: 0, y: 0, width: 1, height: 1 }
          }
        });
      }
    }

    // Query for Person 0 using 2 averaged selfies
    const selfie1 = float32ToInt8Embedding(identities[0]);
    const selfie2 = float32ToInt8Embedding(
      identities[0].map((v, idx) => v + Math.cos(idx) * 0.1) as unknown as Float32Array
    );
    const avg = averageEmbeddingsInt8([selfie1, selfie2]);
    expect(cosineSimilarityInt8(avg, selfie1)).toBeGreaterThan(0.95);

    const matchedIds = matchEmbeddingAgainstFaces(
      [selfie1, selfie2],
      gallery.map((g) => g.rec),
      0.75
    );

    let truePositives = 0;
    let falsePositives = 0;
    for (const g of gallery) {
      if (matchedIds.has(g.rec.photo_id)) {
        if (g.personId === 0) truePositives++;
        else falsePositives++;
      }
    }

    const recall = truePositives / 5;
    const falseMatchRate = falsePositives / 95;
    expect(recall).toBeGreaterThanOrEqual(0.8);
    expect(falseMatchRate).toBeLessThan(0.01);
  });

  it('matches a selfie against 8,000 128-d int8 embeddings in under 1.5s (even with 4x budget margin)', () => {
    const candidates: FaceRecord[] = [];
    for (let i = 0; i < 8000; i++) {
      const emb = new Array<number>(128);
      for (let d = 0; d < 128; d++) {
        emb[d] = ((i * 31 + d * 17) % 255) - 127;
      }
      candidates.push({
        id: `f_${i}`,
        photo_id: `p_${i}`,
        event_id: 'evt_8k',
        embedding: emb,
        box: { x: 0, y: 0, width: 1, height: 1 }
      });
    }

    const targetSelfie = new Int8Array(candidates[4200].embedding);
    const t0 = performance.now();
    const matches = matchEmbeddingAgainstFaces([targetSelfie], candidates, 0.85);
    const elapsedMs = performance.now() - t0;

    expect(matches.has('p_4200')).toBe(true);
    // 1.5s with 4x CPU throttling = 375ms unthrottled budget
    expect(elapsedMs).toBeLessThan(375);
  });
});

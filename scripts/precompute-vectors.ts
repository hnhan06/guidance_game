/**
 * Build-time precomputation of quantized Int8 ONNX passage embeddings
 * for the full 880+ Knowledge Corpus (`public/ml/kb-manifest.json` & `public/ml/kb-vectors.bin`).
 *
 * Usage:
 *   node --experimental-strip-types scripts/precompute-vectors.ts
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";
import { env, pipeline } from "@huggingface/transformers";
import type { KnowledgeCorpusDoc } from "../src/backend/knowledge-rag.ts";

const MODEL_ID = "Xenova/multilingual-e5-small";
const EXPECTED_DIMS = 384;
const BATCH_SIZE = 32;

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..");

interface LoadedRagModule {
  getKnowledgeCorpus: () => KnowledgeCorpusDoc[];
  KB_VERSION: string;
}

interface LoadedQaModule {
  quantizeVectorInt8: (vec: Float32Array | number[]) => Int8Array;
}

function toFloat32Array(raw: unknown): Float32Array {
  if (raw instanceof Float32Array) return raw;
  if (ArrayBuffer.isView(raw)) {
    return new Float32Array(
      raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)
    );
  }
  if (Array.isArray(raw)) {
    return Float32Array.from(raw as number[]);
  }
  throw new Error("Unsupported embedding tensor output buffer");
}

async function main(): Promise<void> {
  const startedAt = Date.now();

  const vite = await createServer({
    root: repoRoot,
    server: { middlewareMode: true },
    appType: "custom",
    logLevel: "silent",
    resolve: {
      alias: {
        "@": path.resolve(repoRoot, "src"),
        "@/database": path.resolve(repoRoot, "src/database"),
        "@/extensions": path.resolve(repoRoot, "src/extensions"),
        "@/backend": path.resolve(repoRoot, "src/backend"),
        "@/frontend": path.resolve(repoRoot, "src/frontend"),
      },
    },
  });

  try {
    const ragMod = (await vite.ssrLoadModule(
      "/src/backend/knowledge-rag.ts"
    )) as LoadedRagModule;
    const qaMod = (await vite.ssrLoadModule(
      "/src/backend/ml-qa-engine.ts"
    )) as LoadedQaModule;

    const corpus = ragMod.getKnowledgeCorpus();
    const kbVersion = ragMod.KB_VERSION;

    if (corpus.length === 0) {
      throw new Error("Knowledge corpus is empty");
    }

    const cacheDir =
      process.env.HF_CACHE_DIR || path.resolve(repoRoot, ".cache/hf-cache");
    env.cacheDir = cacheDir;
    env.allowRemoteModels = process.env.HF_ALLOW_REMOTE === "1";
    env.allowLocalModels = true;

    console.log(
      `[precompute-vectors] Corpus: ${corpus.length} docs | Version: ${kbVersion}`
    );
    console.log(`[precompute-vectors] Loading ${MODEL_ID} (q8) from ${cacheDir}...`);

    const extractor = await pipeline("feature-extraction", MODEL_ID, {
      dtype: "q8",
    });

    const matrixInt8 = new Int8Array(corpus.length * EXPECTED_DIMS);

    for (let start = 0; start < corpus.length; start += BATCH_SIZE) {
      const end = Math.min(corpus.length, start + BATCH_SIZE);
      const batchTexts = corpus
        .slice(start, end)
        .map((doc) => `passage: ${doc.passageText}`);

      const output = await extractor(batchTexts, {
        pooling: "mean",
        normalize: true,
      });

      const flat = toFloat32Array(output.data);
      const dims = Array.isArray(output.dims)
        ? Number(output.dims[output.dims.length - 1])
        : EXPECTED_DIMS;

      if (dims !== EXPECTED_DIMS) {
        throw new Error(
          `Expected ${EXPECTED_DIMS} dims, received ${dims}`
        );
      }

      const batchCount = end - start;
      for (let i = 0; i < batchCount; i++) {
        const slice = flat.subarray(i * dims, (i + 1) * dims);
        const quantized = qaMod.quantizeVectorInt8(slice);
        matrixInt8.set(quantized, (start + i) * EXPECTED_DIMS);
      }

      if (end % 128 === 0 || end === corpus.length) {
        console.log(`[precompute-vectors] Embedded ${end}/${corpus.length}`);
      }
    }

    const outDir = path.resolve(repoRoot, "public/ml");
    fs.mkdirSync(outDir, { recursive: true });

    const manifest = {
      version: kbVersion,
      dims: EXPECTED_DIMS,
      count: corpus.length,
      docIds: corpus.map((d) => d.id),
    };

    const manifestPath = path.join(outDir, "kb-manifest.json");
    const vectorsPath = path.join(outDir, "kb-vectors.bin");

    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), "utf8");
    fs.writeFileSync(
      vectorsPath,
      Buffer.from(matrixInt8.buffer, matrixInt8.byteOffset, matrixInt8.byteLength)
    );

    const elapsedSec = ((Date.now() - startedAt) / 1000).toFixed(2);
    console.log(
      `[precompute-vectors] Wrote ${manifestPath} and ${vectorsPath} (${matrixInt8.byteLength} bytes) in ${elapsedSec}s`
    );
  } finally {
    await vite.close();
  }
}

main().catch((err) => {
  console.error("[precompute-vectors] Failed:", err);
  process.exit(1);
});

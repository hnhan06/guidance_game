import {
  env,
  pipeline,
  type FeatureExtractionPipeline,
} from "@huggingface/transformers";
import {
  getKnowledgeCorpus,
  KB_VERSION,
  retrieveKnowledge,
  type KnowledgeCorpusDoc,
} from "@/backend/knowledge-rag";
import {
  cosineSimilarity,
  dotProductInt8Similarity,
  type SemanticScoreItem,
} from "@/backend/ml-qa-engine";

export type MlWorkerInboundMessage =
  | { type: "init" }
  | { type: "embed_query"; requestId: string; text: string };

export type MlWorkerOutboundMessage =
  | { type: "progress"; percent: number; status: string }
  | { type: "ready"; docCount: number }
  | { type: "query_result"; requestId: string; scores: SemanticScoreItem[] }
  | { type: "error"; message: string; requestId?: string };

interface WorkerGlobalScopeLike {
  postMessage: (message: MlWorkerOutboundMessage) => void;
  onmessage: ((event: MessageEvent<MlWorkerInboundMessage>) => void) | null;
}

interface PrecomputedManifest {
  version: string;
  dims: number;
  count: number;
  docIds: string[];
}

type VectorIndex =
  | {
      kind: "int8";
      version: string;
      dim: number;
      ids: string[];
      int8Data: Int8Array;
    }
  | {
      kind: "float";
      version: string;
      dim: number;
      ids: string[];
      floatData: Float32Array;
    }
  | {
      kind: "on_demand";
      version: string;
      docCount: number;
    };

interface CachedFloatIndex {
  version: string;
  dim: number;
  ids: string[];
  data: Float32Array;
}

interface ProgressCallbackEvent {
  status?: string;
  progress?: number;
  file?: string;
}

const MODEL_ID = "Xenova/multilingual-e5-small";
const MANIFEST_URL = "/ml/kb-manifest.json";
const VECTORS_URL = "/ml/kb-vectors.bin";
const IDB_NAME = "sxs_ml_vectors_v1";
const IDB_STORE = "vectors";
const IDB_VERSION = 1;
const TOP_K_RESULTS = 12;
const ON_DEMAND_CANDIDATES = 20;

// Configure Transformers.js to fetch weights from HF CDN and cache in browser Cache API
env.allowLocalModels = false;
env.useBrowserCache = true;

const workerScope = self as unknown as WorkerGlobalScopeLike;

let extractor: FeatureExtractionPipeline | null = null;
let vectorIndex: VectorIndex | null = null;
let initPromise: Promise<void> | null = null;

function emit(message: MlWorkerOutboundMessage): void {
  workerScope.postMessage(message);
}

function getErrorMessage(err: unknown): string {
  if (err instanceof Error && err.message) return err.message;
  return String(err || "Unknown worker error");
}

function toFloat32Array(raw: unknown): Float32Array | null {
  if (raw instanceof Float32Array) return raw;
  if (ArrayBuffer.isView(raw)) {
    return new Float32Array(
      raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)
    );
  }
  if (Array.isArray(raw)) {
    return Float32Array.from(raw as number[]);
  }
  return null;
}

function openVectorDb(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    try {
      if (typeof indexedDB === "undefined") {
        resolve(null);
        return;
      }
      const req = indexedDB.open(IDB_NAME, IDB_VERSION);
      req.onupgradeneeded = () => {
        try {
          const db = req.result;
          if (!db.objectStoreNames.contains(IDB_STORE)) {
            db.createObjectStore(IDB_STORE);
          }
        } catch {
          // Ignore upgrade errors; caller handles null/fallback
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function readCachedFloatVectors(
  version: string,
  expectedDocs: readonly KnowledgeCorpusDoc[]
): Promise<VectorIndex | null> {
  const db = await openVectorDb();
  if (!db) return null;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, "readonly");
      const store = tx.objectStore(IDB_STORE);
      const req = store.get(version);

      req.onsuccess = () => {
        const raw = req.result as Partial<CachedFloatIndex> | undefined;
        db.close();

        if (!raw || raw.version !== version) {
          resolve(null);
          return;
        }

        const dim = typeof raw.dim === "number" ? raw.dim : 0;
        const ids = Array.isArray(raw.ids) ? raw.ids : null;
        const data = toFloat32Array(raw.data);

        if (
          dim <= 0 ||
          !ids ||
          !data ||
          ids.length !== expectedDocs.length ||
          data.length !== ids.length * dim
        ) {
          resolve(null);
          return;
        }

        for (let i = 0; i < ids.length; i++) {
          if (ids[i] !== expectedDocs[i].id) {
            resolve(null);
            return;
          }
        }

        resolve({
          kind: "float",
          version,
          dim,
          ids,
          floatData: data,
        });
      };

      req.onerror = () => {
        db.close();
        resolve(null);
      };
    } catch {
      try {
        db.close();
      } catch {
        // Ignore close errors
      }
      resolve(null);
    }
  });
}

async function tryFetchPrecomputedInt8Index(): Promise<VectorIndex | null> {
  if (typeof fetch !== "function") return null;

  try {
    const manifestRes = await fetch(MANIFEST_URL);
    if (!manifestRes.ok) return null;

    const manifest = (await manifestRes.json()) as Partial<PrecomputedManifest>;
    if (
      manifest.version !== KB_VERSION ||
      typeof manifest.dims !== "number" ||
      manifest.dims <= 0 ||
      typeof manifest.count !== "number" ||
      manifest.count <= 0 ||
      !Array.isArray(manifest.docIds) ||
      manifest.docIds.length !== manifest.count
    ) {
      return null;
    }

    const binRes = await fetch(VECTORS_URL);
    if (!binRes.ok) return null;

    const buffer = await binRes.arrayBuffer();
    const int8Data = new Int8Array(buffer);
    if (int8Data.length !== manifest.count * manifest.dims) {
      return null;
    }

    return {
      kind: "int8",
      version: manifest.version,
      dim: manifest.dims,
      ids: manifest.docIds,
      int8Data,
    };
  } catch {
    return null;
  }
}

async function embedBatch(
  pipe: FeatureExtractionPipeline,
  texts: string[]
): Promise<{ data: Float32Array; dim: number }> {
  const output = await pipe(texts, { pooling: "mean", normalize: true });
  const data = toFloat32Array(output.data);
  if (!data || data.length === 0) {
    throw new Error("Embedding pipeline returned empty tensor data");
  }
  const dims = output.dims;
  const dim =
    Array.isArray(dims) && dims.length >= 2
      ? Number(dims[dims.length - 1])
      : Math.floor(data.length / Math.max(1, texts.length));

  if (!Number.isFinite(dim) || dim <= 0) {
    throw new Error("Invalid embedding dimension returned by model");
  }
  return { data, dim };
}

async function ensureInitialized(): Promise<void> {
  if (extractor && vectorIndex) return;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    try {
      emit({
        type: "progress",
        percent: 5,
        status: "Đang tải mô hình ngữ nghĩa ONNX & chỉ mục vector...",
      });

      let lastReportedPct = 5;
      const precomputedPromise = tryFetchPrecomputedInt8Index();
      const pipelinePromise = pipeline("feature-extraction", MODEL_ID, {
        dtype: "q8",
        progress_callback: (rawInfo: unknown) => {
          const info = rawInfo as ProgressCallbackEvent | undefined;
          if (!info) return;
          if (
            info.status === "progress" &&
            typeof info.progress === "number" &&
            Number.isFinite(info.progress)
          ) {
            const mapped = Math.min(
              85,
              Math.max(5, Math.round(5 + info.progress * 0.8))
            );
            if (mapped > lastReportedPct) {
              lastReportedPct = mapped;
              emit({
                type: "progress",
                percent: mapped,
                status: "Đang tải mô hình ngữ nghĩa ONNX...",
              });
            }
          }
        },
      });

      const [precomputed, loadedPipe] = await Promise.all([
        precomputedPromise,
        pipelinePromise,
      ]);

      extractor = loadedPipe;

      if (precomputed && precomputed.kind === "int8") {
        vectorIndex = precomputed;
        emit({
          type: "progress",
          percent: 100,
          status: "Đã nạp chỉ mục vector Int8 dựng sẵn",
        });
        emit({ type: "ready", docCount: precomputed.ids.length });
        return;
      }

      emit({
        type: "progress",
        percent: 90,
        status: "Đang kiểm tra bộ nhớ đệm vector...",
      });

      const corpus = getKnowledgeCorpus();
      const cached = await readCachedFloatVectors(KB_VERSION, corpus);
      if (cached) {
        vectorIndex = cached;
        emit({
          type: "progress",
          percent: 100,
          status: "Đã nạp chỉ mục ngữ nghĩa từ bộ nhớ đệm",
        });
        emit({ type: "ready", docCount: corpus.length });
        return;
      }

      // Graceful fallback when /ml/kb-vectors.bin is unavailable: avoid full-corpus
      // WASM embedding freeze in browser and embed top BM25 candidates on demand.
      vectorIndex = {
        kind: "on_demand",
        version: KB_VERSION,
        docCount: corpus.length,
      };
      emit({
        type: "progress",
        percent: 100,
        status: "Sẵn sàng (chế độ kết hợp BM25 & ONNX theo yêu cầu)",
      });
      emit({ type: "ready", docCount: corpus.length });
    } catch (err) {
      initPromise = null;
      emit({ type: "error", message: getErrorMessage(err) });
      throw err;
    }
  })();

  return initPromise;
}

async function handleEmbedQuery(
  requestId: string,
  text: string
): Promise<void> {
  try {
    if (!extractor || !vectorIndex) {
      await ensureInitialized();
    }

    if (!extractor || !vectorIndex) {
      emit({ type: "query_result", requestId, scores: [] });
      return;
    }

    if (vectorIndex.kind === "int8") {
      const { dim, ids, int8Data } = vectorIndex;
      if (dim <= 0 || ids.length === 0) {
        emit({ type: "query_result", requestId, scores: [] });
        return;
      }

      const { data: queryVec } = await embedBatch(extractor, [`query: ${text}`]);
      const scored: SemanticScoreItem[] = new Array(ids.length);
      for (let i = 0; i < ids.length; i++) {
        scored[i] = {
          id: ids[i],
          score: dotProductInt8Similarity(queryVec, int8Data, i, dim),
        };
      }
      scored.sort((a, b) => b.score - a.score);
      emit({
        type: "query_result",
        requestId,
        scores: scored.slice(0, TOP_K_RESULTS),
      });
      return;
    }

    if (vectorIndex.kind === "float") {
      const { dim, ids, floatData } = vectorIndex;
      if (dim <= 0 || ids.length === 0) {
        emit({ type: "query_result", requestId, scores: [] });
        return;
      }

      const { data: queryVec } = await embedBatch(extractor, [`query: ${text}`]);
      const scored: SemanticScoreItem[] = new Array(ids.length);
      for (let i = 0; i < ids.length; i++) {
        const docVec = floatData.subarray(i * dim, (i + 1) * dim);
        scored[i] = {
          id: ids[i],
          score: cosineSimilarity(queryVec, docVec),
        };
      }
      scored.sort((a, b) => b.score - a.score);
      emit({
        type: "query_result",
        requestId,
        scores: scored.slice(0, TOP_K_RESULTS),
      });
      return;
    }

    // on_demand fallback when precomputed binary is unavailable
    const lexicalHits = retrieveKnowledge(text, ON_DEMAND_CANDIDATES);
    if (lexicalHits.length === 0) {
      emit({ type: "query_result", requestId, scores: [] });
      return;
    }

    const corpusById = new Map(
      getKnowledgeCorpus().map((doc) => [doc.id, doc] as const)
    );
    const candidates = lexicalHits
      .map((hit) => corpusById.get(hit.id))
      .filter((doc): doc is KnowledgeCorpusDoc => Boolean(doc));

    if (candidates.length === 0) {
      emit({ type: "query_result", requestId, scores: [] });
      return;
    }

    const texts = [
      `query: ${text}`,
      ...candidates.map((doc) => `passage: ${doc.passageText}`),
    ];
    const { data, dim } = await embedBatch(extractor, texts);
    const queryVec = data.subarray(0, dim);

    const scored: SemanticScoreItem[] = candidates.map((doc, idx) => {
      const docVec = data.subarray((idx + 1) * dim, (idx + 2) * dim);
      return {
        id: doc.id,
        score: cosineSimilarity(queryVec, docVec),
      };
    });

    scored.sort((a, b) => b.score - a.score);
    emit({
      type: "query_result",
      requestId,
      scores: scored.slice(0, TOP_K_RESULTS),
    });
  } catch (err) {
    emit({
      type: "error",
      requestId,
      message: getErrorMessage(err),
    });
  }
}

workerScope.onmessage = (event: MessageEvent<MlWorkerInboundMessage>) => {
  const msg = event.data;
  if (!msg || typeof msg !== "object") return;

  if (msg.type === "init") {
    void ensureInitialized().catch(() => {
      // Error already emitted via postMessage
    });
    return;
  }

  if (msg.type === "embed_query") {
    void handleEmbedQuery(msg.requestId, msg.text);
  }
};

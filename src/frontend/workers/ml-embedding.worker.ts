import {
  env,
  pipeline,
  type FeatureExtractionPipeline,
} from "@huggingface/transformers";
import {
  getKnowledgeCorpus,
  KB_VERSION,
  type KnowledgeCorpusDoc,
} from "@/backend/knowledge-rag";
import {
  cosineSimilarity,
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

interface CachedVectorIndex {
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
const IDB_NAME = "sxs_ml_vectors_v1";
const IDB_STORE = "vectors";
const IDB_VERSION = 1;
const TOP_K_RESULTS = 12;
const EMBED_BATCH_SIZE = 8;

// Configure Transformers.js to fetch weights from HF CDN and cache in browser Cache API
env.allowLocalModels = false;
env.useBrowserCache = true;

const workerScope = self as unknown as WorkerGlobalScopeLike;

let extractor: FeatureExtractionPipeline | null = null;
let vectorIndex: CachedVectorIndex | null = null;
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

async function readCachedVectors(
  version: string,
  expectedDocs: readonly KnowledgeCorpusDoc[]
): Promise<CachedVectorIndex | null> {
  const db = await openVectorDb();
  if (!db) return null;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, "readonly");
      const store = tx.objectStore(IDB_STORE);
      const req = store.get(version);

      req.onsuccess = () => {
        const raw = req.result as Partial<CachedVectorIndex> | undefined;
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

        resolve({ version, dim, ids, data });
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

async function writeCachedVectors(record: CachedVectorIndex): Promise<void> {
  const db = await openVectorDb();
  if (!db) return;

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, "readwrite");
      const store = tx.objectStore(IDB_STORE);
      store.put(record, record.version);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
      tx.onabort = () => {
        db.close();
        resolve();
      };
    } catch {
      try {
        db.close();
      } catch {
        // Ignore close errors
      }
      resolve();
    }
  });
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

async function buildCorpusVectors(
  pipe: FeatureExtractionPipeline,
  corpus: readonly KnowledgeCorpusDoc[]
): Promise<CachedVectorIndex> {
  const total = corpus.length;
  const ids = corpus.map((doc) => doc.id);

  if (total === 0) {
    return {
      version: KB_VERSION,
      dim: 0,
      ids: [],
      data: new Float32Array(0),
    };
  }

  let dim = 0;
  let merged: Float32Array | null = null;

  for (let start = 0; start < total; start += EMBED_BATCH_SIZE) {
    const end = Math.min(total, start + EMBED_BATCH_SIZE);
    const batchTexts: string[] = [];
    for (let i = start; i < end; i++) {
      batchTexts.push(`passage: ${corpus[i].passageText}`);
    }

    const batchResult = await embedBatch(pipe, batchTexts);
    if (!merged) {
      dim = batchResult.dim;
      merged = new Float32Array(total * dim);
    }

    const expectedSliceLen = (end - start) * dim;
    if (batchResult.data.length !== expectedSliceLen) {
      throw new Error(
        `Unexpected batch embedding length: got ${batchResult.data.length}, expected ${expectedSliceLen}`
      );
    }

    merged.set(batchResult.data, start * dim);

    const pct = 78 + Math.round((end / total) * 20);
    emit({
      type: "progress",
      percent: Math.min(98, pct),
      status: `Đang lập chỉ mục ngữ nghĩa (${end}/${total})...`,
    });
  }

  return {
    version: KB_VERSION,
    dim,
    ids,
    data: merged ?? new Float32Array(0),
  };
}

async function ensureInitialized(): Promise<void> {
  if (extractor && vectorIndex) return;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    try {
      emit({
        type: "progress",
        percent: 5,
        status: "Đang tải mô hình ngữ nghĩa ONNX...",
      });

      let lastReportedPct = 5;
      const loadedPipe = await pipeline("feature-extraction", MODEL_ID, {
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
              74,
              Math.max(5, Math.round(5 + info.progress * 0.69))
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

      extractor = loadedPipe;

      emit({
        type: "progress",
        percent: 76,
        status: "Đang kiểm tra bộ nhớ đệm vector...",
      });

      const corpus = getKnowledgeCorpus();
      const cached = await readCachedVectors(KB_VERSION, corpus);

      if (cached) {
        vectorIndex = cached;
        emit({
          type: "progress",
          percent: 100,
          status: "Đã nạp chỉ mục ngữ nghĩa từ bộ nhớ đệm",
        });
        emit({ type: "ready", docCount: cached.ids.length });
        return;
      }

      const built = await buildCorpusVectors(loadedPipe, corpus);
      vectorIndex = built;

      try {
        await writeCachedVectors(built);
      } catch {
        // Ignore IndexedDB write failures in private browsing
      }

      emit({
        type: "progress",
        percent: 100,
        status: "Mô hình ngữ nghĩa cục bộ đã sẵn sàng",
      });
      emit({ type: "ready", docCount: built.ids.length });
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

    if (!extractor || !vectorIndex || vectorIndex.dim === 0) {
      emit({ type: "query_result", requestId, scores: [] });
      return;
    }

    const { data: queryVec } = await embedBatch(extractor, [`query: ${text}`]);
    const { dim, ids, data } = vectorIndex;

    const scored: SemanticScoreItem[] = new Array(ids.length);
    for (let i = 0; i < ids.length; i++) {
      const docVec = data.subarray(i * dim, (i + 1) * dim);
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

// apps/frontend/lib/api.ts
import axios from "axios";

/**
 * Types aligned with Flask responses
 */
export type ExtractionMethod = "pymupdf" | "pdfplumber";

export type PageText = {
  page: number;
  text: string;
  char_count: number;
};

export type TableData = {
  table_id: number;
  rows: number;
  columns: number;
  data: (string | null)[][];
};

export type TablesOnPage = {
  page: number;
  tables: TableData[];
  table_count: number;
};

export type MethodResult =
  | {
      method: ExtractionMethod;
      status: "success";
      pages: PageText[];
      total_pages: number;
      total_characters: number;
      tables?: TablesOnPage[];
      total_tables?: number;
    }
  | {
      method: ExtractionMethod;
      status: "error";
      error: string;
    };

export type ExtractionResults = {
  status?: string;
  message?: string;
  filename: string;
  file_size: number;
  extraction_methods: MethodResult[];
};

export type CompareResponse = {
  filename: string;
  pymupdf: {
    total_pages: number;
    total_characters: number;
    pages: PageText[];
  };
  pdfplumber: {
    total_pages: number;
    total_characters: number;
    pages: PageText[];
  };
  comparison: {
    page_count_match: boolean;
    character_difference: number;
  };
};

export type HealthResponse = {
  status: string;
  message: string;
};

// Point directly to Flask (bypass Next proxy)
const base =
  (process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:5000").replace(/\/+$/, "");

const client = axios.create({
  baseURL: base,
  timeout: 30000,
  headers: { Accept: "application/json" },
});

client.interceptors.response.use(
  (res) => res.data,
  (error) => {
    const message =
      error?.response?.data?.error ||
      error?.response?.data?.message ||
      error?.message ||
      "Request failed";
    return Promise.reject(new Error(message));
  }
);

/**
 * API functions
 */
export async function getHealth(): Promise<HealthResponse> {
  return client.get("/health");
}

export type ExtractPdfParams = {
  file: File;
  method: "both" | ExtractionMethod;
  extractTables: boolean;
};

export async function extractPdf({
  file,
  method,
  extractTables,
}: ExtractPdfParams): Promise<ExtractionResults> {
  const form = new FormData();
  form.append("file", file);
  form.append("method", method);
  form.append("extract_tables", String(extractTables));
  return client.post("/extract-pdf", form);
}

export async function compareMethods({ file }: { file: File }): Promise<CompareResponse> {
  const form = new FormData();
  form.append("file", file);
  return client.post("/compare-methods", form);
}
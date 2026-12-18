export interface CodzClientOptions {
  /** Codz API key (`codz_sk_...`). Optional when `sandbox: true`. */
  apiKey?: string;
  /** Override base URL (defaults to `https://codz.com/api/v1`, or `/api/v1/sandbox` when `sandbox: true`). */
  baseUrl?: string;
  /** Use the zero-auth stateless sandbox at `https://codz.com/api/v1/sandbox`. */
  sandbox?: boolean;
  /** Custom fetch implementation (defaults to global `fetch`). */
  fetch?: typeof fetch;
}

export interface WriteOptions {
  /** Idempotency key (8–150 ASCII letters, digits, `_`, `:`, `-`) retained for at least 30 days. */
  idempotencyKey?: string;
  /** Return 202 Accepted immediately when queuing a change for an older Mac. */
  respondAsync?: boolean;
}

export interface AccountInfo {
  id?: string;
  userId?: string;
  email?: string | null;
  pro: boolean;
  scopes: string[];
  sandbox?: boolean;
}

export interface UsageQuery {
  start?: string;
  end?: string;
  provider?: string;
  group_by?: "provider" | "model" | "day";
}

export interface IssuesQuery {
  project?: string;
  query?: string;
  status?: string;
  priority?: string;
  label?: string;
  assignee?: string;
  agent?: string;
  parent?: string;
  blocked?: boolean;
  include_closed?: boolean;
  order_by?: "priority" | "updated" | "created" | "due_date" | "manual";
  cursor?: string;
  limit?: number;
  offset?: number;
}

export interface CreateIssueInput {
  title: string;
  description?: string;
  project?: string;
  priority?: "urgent" | "high" | "medium" | "low" | "none";
  labels?: string[];
  status?: string;
}

export class CodzApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "CodzApiError";
    this.status = status;
    this.code = code;
  }
}

export class CodzClient {
  readonly baseUrl: string;
  private readonly apiKey?: string;
  private readonly fetchImpl: typeof fetch;

  constructor(options: CodzClientOptions = {}) {
    this.apiKey = options.apiKey;
    this.baseUrl = (options.baseUrl ?? (options.sandbox ? "https://codz.com/api/v1/sandbox" : "https://codz.com/api/v1")).replace(/\/+$/, "");
    this.fetchImpl = options.fetch ?? globalThis.fetch;
  }

  private async request<T>(
    method: string,
    path: string,
    options: { query?: Record<string, string | number | boolean | undefined>; body?: unknown; write?: WriteOptions } = {},
  ): Promise<T> {
    const url = new URL(`${this.baseUrl}${path}`);
    if (options.query) {
      for (const [k, v] of Object.entries(options.query)) {
        if (v !== undefined) url.searchParams.set(k, String(v));
      }
    }
    const headers: Record<string, string> = { accept: "application/json" };
    if (this.apiKey) headers.authorization = `Bearer ${this.apiKey}`;
    if (options.body !== undefined) headers["content-type"] = "application/json";
    if (options.write?.idempotencyKey) headers["idempotency-key"] = options.write.idempotencyKey;
    if (options.write?.respondAsync) headers.prefer = "respond-async";

    const response = await this.fetchImpl(url, {
      method,
      headers,
      ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
    });

    const data = (await response.json().catch(() => null)) as Record<string, unknown> | null;
    if (!response.ok) {
      const code = typeof data?.error === "string" ? data.error : `http_${response.status}`;
      const message = typeof data?.message === "string" ? data.message : response.statusText || "Codz API request failed.";
      throw new CodzApiError(response.status, code, message);
    }
    return data as T;
  }

  getAccount(): Promise<AccountInfo> {
    return this.request<AccountInfo>("GET", "/me");
  }

  getUsage(query: UsageQuery = {}): Promise<Record<string, unknown>> {
    return this.request("GET", "/usage", { query: { ...query } });
  }

  listTrackers(): Promise<{ trackers: Array<Record<string, unknown>> }> {
    return this.request("GET", "/trackers");
  }

  listIssues(query: IssuesQuery = {}): Promise<{ tracker: Record<string, unknown>; issues: Array<Record<string, unknown>>; nextCursor?: string | null; nextOffset?: number | null }> {
    return this.request("GET", "/issues", { query: { ...query } });
  }

  getIssue(ref: string, project?: string): Promise<{ tracker: Record<string, unknown>; issue: Record<string, unknown> }> {
    return this.request("GET", `/issues/${encodeURIComponent(ref)}`, { query: { project } });
  }

  createIssue(input: CreateIssueInput, write?: WriteOptions): Promise<Record<string, unknown>> {
    return this.request("POST", "/issues", { body: input, write });
  }

  updateIssue(ref: string, input: Record<string, unknown>, write?: WriteOptions): Promise<Record<string, unknown>> {
    return this.request("PATCH", `/issues/${encodeURIComponent(ref)}`, { body: input, write });
  }

  commentOnIssue(ref: string, body: string, write?: WriteOptions): Promise<Record<string, unknown>> {
    return this.request("POST", `/issues/${encodeURIComponent(ref)}/comments`, { body: { body }, write });
  }

  listMachines(): Promise<{ machines: Array<Record<string, unknown>> }> {
    return this.request("GET", "/machines");
  }

  deleteMachine(machine: string, write?: WriteOptions): Promise<Record<string, unknown>> {
    return this.request("DELETE", `/machines/${encodeURIComponent(machine)}`, { write });
  }

  listWebhooks(): Promise<{ webhooks: Array<Record<string, unknown>>; events: string[] }> {
    return this.request("GET", "/webhooks");
  }
}

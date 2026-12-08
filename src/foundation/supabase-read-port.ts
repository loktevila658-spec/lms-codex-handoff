/** Dormant HTTP adapter: construction makes no requests. Use one instance per trusted user request. */
import { isRpcArgs } from './rpc-contracts.ts';
import type { RpcArguments } from './rpc-contracts.ts';
import type { ReadRpcName, ReadRpcPort } from './read-service.ts';

export interface SupabaseReadConfig {
  readonly projectUrl: string;
  readonly publishableKey: string;
  /** Supplied by a future verified Auth boundary; syntax checks here do not verify JWT identity. */
  readonly userAccessToken: string;
}
const MAX_BYTES = 1_048_576;
const TIMEOUT_MS = 15_000;
function failed(): Error { return new Error('READ_TRANSPORT_FAILED'); }
function invalidConfig(): Error { return new Error('INVALID_READ_TRANSPORT_CONFIG'); }

/** Snapshot plain argument records before JSON serialization; no source getters or toJSON. */
function bodyFor(name: ReadRpcName, input: unknown): string {
  if (name !== 'my_profile' && name !== 'list_enrollments' && name !== 'my_course_runs') throw failed();
  if (typeof input !== 'object' || input === null || Array.isArray(input)) throw failed();
  const prototype = Object.getPrototypeOf(input);
  if (prototype !== Object.prototype && prototype !== null) throw failed();
  const snapshot: Record<string, unknown> = Object.create(null);
  for (const key of Reflect.ownKeys(input)) {
    if (typeof key !== 'string') throw failed();
    const field = Object.getOwnPropertyDescriptor(input, key);
    if (!field || !field.enumerable || !('value' in field)) throw failed();
    snapshot[key] = field.value;
  }
  if (!isRpcArgs(name, snapshot)) throw failed();
  return JSON.stringify(snapshot);
}

async function jsonRows(response: Response): Promise<unknown[]> {
  if (response.status !== 200 || response.redirected ||
      !/^application\/json(?:\s*;|$)/i.test(response.headers.get('content-type') ?? '')) throw failed();
  const declared = response.headers.get('content-length');
  if (declared !== null && (!/^\d+$/.test(declared) || Number(declared) > MAX_BYTES)) throw failed();
  if (!response.body) throw failed();
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = []; let size = 0;
  try {
    while (true) {
      const part = await reader.read();
      if (part.done) break;
      size += part.value.byteLength;
      if (size > MAX_BYTES) throw failed();
      chunks.push(part.value);
    }
  } catch {
    try { await reader.cancel(); } catch { /* Do not expose stream errors. */ }
    throw failed();
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(size); let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  const rows: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
  if (!Array.isArray(rows)) throw failed();
  // Unpaged DTO contract: never present a provider-capped list as a complete list.
  const range = response.headers.get('content-range');
  const expected = rows.length === 0 ? '*/0' : `0-${rows.length - 1}/${rows.length}`;
  if (range !== expected) throw failed();
  return rows;
}

/** Only native-compatible fetch is trusted. Injection supports unit tests without a live provider. */
export function createSupabaseReadPort(config: SupabaseReadConfig, fetchRequest: typeof fetch): ReadRpcPort {
  // Restrict this first adapter to hosted Supabase project origins; no custom domains/localhost/proxies.
  const { projectUrl, publishableKey, userAccessToken } = config;
  if (typeof projectUrl !== 'string' || !/^https:\/\/[a-z0-9]{20}\.supabase\.co\/?$/.test(projectUrl) ||
      typeof publishableKey !== 'string' || !/^sb_publishable_[A-Za-z0-9_-]+$/.test(publishableKey) ||
      typeof userAccessToken !== 'string' || !/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(userAccessToken) ||
      typeof fetchRequest !== 'function') throw invalidConfig();
  const origin = projectUrl.replace(/\/$/, '');
  return Object.freeze({
    async call<N extends ReadRpcName>(name: N, args: RpcArguments[N]): Promise<unknown> {
      let response: Response | undefined;
      try {
        const body = bodyFor(name, args);
        response = await fetchRequest(`${origin}/rest/v1/rpc/${name}`, {
          method: 'POST',
          headers: {
            apikey: publishableKey,
            Authorization: `Bearer ${userAccessToken}`,
            'Content-Type': 'application/json',
            Accept: 'application/json',
            'Content-Profile': 'api',
            Prefer: 'count=exact',
          },
          body,
          redirect: 'error',
          credentials: 'omit',
          cache: 'no-store',
          referrerPolicy: 'no-referrer',
          signal: AbortSignal.timeout(TIMEOUT_MS),
        });
        return await jsonRows(response);
      } catch {
        try { await response?.body?.cancel(); } catch { /* Best effort; no provider details. */ }
        // Never attach URLs, keys, provider body or exception cause to the public error.
        throw failed();
      }
    },
  });
}

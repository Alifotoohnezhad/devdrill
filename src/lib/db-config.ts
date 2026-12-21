import crypto from "node:crypto";
import { Pool, type PoolConfig } from "pg";

const SSL_CONFLICT_QUERY_PARAMS = [
  "ssl",
  "sslmode",
  "sslrootcert",
  "sslcert",
  "sslkey",
  "uselibpqcompat",
  "sslnegotiation",
] as const;

const PEM_CERT_BLOCK_RE =
  /-----BEGIN CERTIFICATE-----[\s\S]+?-----END CERTIFICATE-----/g;

/**
 * Parses and cryptographically validates one or more PEM-encoded X.509 CA certificates.
 * Supports:
 * - Standard multi-line PEM
 * - Single-line Vercel env vars containing literal `\n` escape sequences
 * - Base64-encoded PEM strings (e.g. `base64 -w 0 prod-ca-2021.crt`)
 *
 * Never logs or echoes raw certificate contents in errors.
 */
export function parseAndValidateCaCert(rawInput: string): string {
  let candidate = rawInput.trim();
  if (
    (candidate.startsWith('"') && candidate.endsWith('"')) ||
    (candidate.startsWith("'") && candidate.endsWith("'"))
  ) {
    candidate = candidate.slice(1, -1).trim();
  }

  if (!candidate) {
    throw new Error(
      "SUPABASE_CA_CERT is empty. Provide the official Supabase Root CA PEM certificate (or base64-encoded PEM).",
    );
  }

  // Convert literal "\n" sequences used in single-line Vercel env vars into real newlines
  let normalized = candidate.replace(/\\r\\n/g, "\n").replace(/\\n/g, "\n");

  // Support base64-encoded PEM bundles (common for single-line CI/Vercel env vars)
  if (!normalized.includes("-----BEGIN CERTIFICATE-----")) {
    const compact = normalized.replace(/\s+/g, "");
    if (/^[A-Za-z0-9+/]+=*$/.test(compact)) {
      const decoded = Buffer.from(compact, "base64").toString("utf8");
      if (decoded.includes("-----BEGIN CERTIFICATE-----")) {
        normalized = decoded.replace(/\r\n/g, "\n");
      }
    }
  }

  const matches = normalized.match(PEM_CERT_BLOCK_RE);
  if (!matches || matches.length === 0) {
    throw new Error(
      "Invalid SUPABASE_CA_CERT format: expected a valid PEM X.509 certificate block (-----BEGIN CERTIFICATE-----) or base64-encoded PEM.",
    );
  }

  // Cryptographically validate every certificate block via Node.js crypto.X509Certificate
  for (const pemBlock of matches) {
    try {
      new crypto.X509Certificate(pemBlock);
    } catch {
      throw new Error(
        "Invalid SUPABASE_CA_CERT: failed X.509 certificate parsing. Re-download prod-ca-2021.crt from Supabase Database Settings.",
      );
    }
  }

  return matches.map((block) => block.trim()).join("\n");
}

function parseDatabaseUrlOrThrow(rawUrl: string): URL {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new Error(
      "Invalid PostgreSQL connection URL. Ensure DATABASE_URL/DIRECT_URL is a valid postgresql:// URI without surrounding quotes.",
    );
  }

  if (parsed.protocol !== "postgresql:" && parsed.protocol !== "postgres:") {
    throw new Error(
      "Unsupported database URL scheme. Expected postgresql:// or postgres://.",
    );
  }

  return parsed;
}

export function isLocalDatabaseUrl(rawUrl: string): boolean {
  const parsed = parseDatabaseUrlOrThrow(rawUrl);
  const host = parsed.hostname.toLowerCase();
  return (
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "::1" ||
    host === "[::1]"
  );
}

export function isSupabaseDatabaseUrl(rawUrl: string): boolean {
  const parsed = parseDatabaseUrlOrThrow(rawUrl);
  const host = parsed.hostname.toLowerCase();
  return host.endsWith(".supabase.co") || host.endsWith(".supabase.com");
}

/**
 * Strips SSL query parameters that cause pg-connection-string to overwrite
 * an explicit `ssl` object passed to `new Pool(...)`.
 * Preserves non-SSL parameters such as `pgbouncer=true`.
 */
export function stripConflictingSslParams(rawUrl: string): string {
  const parsed = parseDatabaseUrlOrThrow(rawUrl);
  for (const param of SSL_CONFLICT_QUERY_PARAMS) {
    parsed.searchParams.delete(param);
  }
  return parsed.toString();
}

export interface BuildPgPoolOptions {
  connectionString: string;
  caCertEnv?: string;
  max?: number;
  connectionTimeoutMillis?: number;
  idleTimeoutMillis?: number;
}

/**
 * Builds a verified, production-safe node-postgres PoolConfig.
 *
 * Security invariants:
 * - Certificate verification is ALWAYS enabled (`rejectUnauthorized: true`) for TLS connections.
 * - Never disables TLS certificate verification or overrides Node TLS checks globally.
 * - Strips conflicting URL SSL parameters (`sslmode`, `sslrootcert`, etc.) when passing `ssl`
 *   so pg-connection-string cannot overwrite `ssl.ca` or `rejectUnauthorized`.
 * - Fails fast with an actionable operational error if connecting to Supabase without `SUPABASE_CA_CERT`.
 */
export function buildPgPoolConfig(options: BuildPgPoolOptions): PoolConfig {
  const rawUrl = options.connectionString.trim();
  if (!rawUrl) {
    throw new Error(
      "Database connection URL is missing. Configure DATABASE_URL / DIRECT_URL.",
    );
  }

  parseDatabaseUrlOrThrow(rawUrl);
  const isLocal = isLocalDatabaseUrl(rawUrl);
  const isSupabase = isSupabaseDatabaseUrl(rawUrl);
  const rawCa = options.caCertEnv ?? process.env.SUPABASE_CA_CERT;
  const hasCa = Boolean(rawCa && rawCa.trim().length > 0);

  const baseConfig: PoolConfig = {
    max: options.max ?? 10,
    connectionTimeoutMillis: options.connectionTimeoutMillis ?? 10_000,
    idleTimeoutMillis: options.idleTimeoutMillis ?? 30_000,
  };

  if (hasCa) {
    const validatedCa = parseAndValidateCaCert(rawCa!);
    return {
      ...baseConfig,
      connectionString: stripConflictingSslParams(rawUrl),
      ssl: {
        rejectUnauthorized: true,
        ca: validatedCa,
      },
    };
  }

  if (isLocal) {
    return {
      ...baseConfig,
      connectionString: rawUrl,
    };
  }

  if (isSupabase) {
    throw new Error(
      "SUPABASE_CA_CERT is required to verify the Supabase PostgreSQL TLS certificate chain (rejectUnauthorized: true). Download the official Root CA certificate (prod-ca-2021.crt) from Supabase -> Database -> SSL Configuration and configure SUPABASE_CA_CERT in both Build and Runtime environments.",
    );
  }

  // Non-Supabase remote PostgreSQL host: verify strictly against Node.js system root CAs
  return {
    ...baseConfig,
    connectionString: stripConflictingSslParams(rawUrl),
    ssl: {
      rejectUnauthorized: true,
    },
  };
}

/**
 * Shared PostgreSQL Pool factory with safe idle-client error logging (zero credential leakage).
 */
export function createPgPool(options: BuildPgPoolOptions): Pool {
  const pool = new Pool(buildPgPoolConfig(options));
  pool.on("error", (err) => {
    console.error(
      JSON.stringify({
        timestamp: new Date().toISOString(),
        level: "error",
        operation: "db.pool",
        message: "Unexpected idle PostgreSQL client error",
        errorName: err?.name ?? "Error",
      }),
    );
  });
  return pool;
}

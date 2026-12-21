import fs from "node:fs";
import path from "node:path";
import tls from "node:tls";
import { describe, expect, it } from "vitest";
import {
  buildPgPoolConfig,
  isLocalDatabaseUrl,
  isSupabaseDatabaseUrl,
  parseAndValidateCaCert,
  stripConflictingSslParams,
} from "@/lib/db-config";

const SAMPLE_VALID_PEM = tls.rootCertificates[0];

function collectCodeFiles(dir: string, acc: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "generated" || entry.name === "migrations") continue;
      collectCodeFiles(full, acc);
    } else if (entry.name.endsWith(".ts") || entry.name.endsWith(".tsx")) {
      acc.push(full);
    }
  }
  return acc;
}

describe("Centralized PostgreSQL TLS & Supabase CA Configuration", () => {
  it("parses and validates multi-line PEM, single-line \\n-escaped PEM, and base64-encoded PEM certificates", () => {
    expect(SAMPLE_VALID_PEM).toContain("-----BEGIN CERTIFICATE-----");

    const fromMultiline = parseAndValidateCaCert(SAMPLE_VALID_PEM);
    expect(fromMultiline).toContain("-----BEGIN CERTIFICATE-----");
    expect(fromMultiline).toContain("-----END CERTIFICATE-----");

    const escapedSingleLine = SAMPLE_VALID_PEM.replace(/\n/g, "\\n");
    expect(parseAndValidateCaCert(escapedSingleLine)).toBe(fromMultiline);

    const quotedEscaped = `"${escapedSingleLine}"`;
    expect(parseAndValidateCaCert(quotedEscaped)).toBe(fromMultiline);

    const base64Encoded = Buffer.from(SAMPLE_VALID_PEM, "utf8").toString("base64");
    expect(parseAndValidateCaCert(base64Encoded)).toBe(fromMultiline);
  });

  it("rejects empty, malformed, or corrupted CA certificates", () => {
    expect(() => parseAndValidateCaCert("")).toThrow(/SUPABASE_CA_CERT/);
    expect(() => parseAndValidateCaCert("not-a-cert")).toThrow(/Invalid SUPABASE_CA_CERT/);
    expect(() =>
      parseAndValidateCaCert(
        "-----BEGIN CERTIFICATE-----\nINVALIDBASE64DATA\n-----END CERTIFICATE-----",
      ),
    ).toThrow(/failed X\.509 certificate parsing/);
  });

  it("strips conflicting SSL query params while preserving pgbouncer=true", () => {
    const stripped = stripConflictingSslParams(
      "postgresql://user:pass@aws-1-eu-west-1.pooler.supabase.com:6543/postgres?pgbouncer=true&sslmode=require&sslrootcert=/tmp/ca.crt&uselibpqcompat=true",
    );
    const url = new URL(stripped);
    expect(url.searchParams.get("pgbouncer")).toBe("true");
    expect(url.searchParams.has("sslmode")).toBe(false);
    expect(url.searchParams.has("sslrootcert")).toBe(false);
    expect(url.searchParams.has("uselibpqcompat")).toBe(false);
  });

  it("builds verified TLS config (rejectUnauthorized: true + ca) for Supabase and strips conflicting sslmode", () => {
    const cfg = buildPgPoolConfig({
      connectionString:
        "postgresql://postgres.ref:secret@aws-1-eu-west-1.pooler.supabase.com:6543/postgres?pgbouncer=true&sslmode=require",
      caCertEnv: SAMPLE_VALID_PEM,
    });

    expect(cfg.connectionString).toContain("pgbouncer=true");
    expect(cfg.connectionString).not.toContain("sslmode=");
    expect(cfg.ssl).toEqual({
      rejectUnauthorized: true,
      ca: parseAndValidateCaCert(SAMPLE_VALID_PEM),
    });
  });

  it("fails fast with a clear operational error when connecting to Supabase without SUPABASE_CA_CERT", () => {
    expect(
      isSupabaseDatabaseUrl(
        "postgresql://postgres.ref:secret@aws-1-eu-west-1.pooler.supabase.com:5432/postgres",
      ),
    ).toBe(true);

    expect(() =>
      buildPgPoolConfig({
        connectionString:
          "postgresql://postgres.ref:secret@aws-1-eu-west-1.pooler.supabase.com:5432/postgres?sslmode=require",
        caCertEnv: "",
      }),
    ).toThrow(/SUPABASE_CA_CERT is required/);
  });

  it("allows localhost development connections without TLS and verifies non-Supabase remote hosts strictly", () => {
    expect(
      isLocalDatabaseUrl("postgresql://postgres:pass@localhost:5432/devdrill"),
    ).toBe(true);

    const localCfg = buildPgPoolConfig({
      connectionString: "postgresql://postgres:pass@localhost:5432/devdrill",
      caCertEnv: "",
    });
    expect(localCfg.ssl).toBeUndefined();

    const remotePublicCfg = buildPgPoolConfig({
      connectionString:
        "postgresql://user:pass@ep-cool-host.us-east-2.aws.neon.tech:5432/neondb?sslmode=require",
      caCertEnv: "",
    });
    expect(remotePublicCfg.connectionString).not.toContain("sslmode=");
    expect(remotePublicCfg.ssl).toEqual({ rejectUnauthorized: true });
  });

  it("enforces zero insecure TLS bypasses (rejectUnauthorized: false or NODE_TLS_REJECT_UNAUTHORIZED=0) across src/ and prisma/", () => {
    const files = [
      ...collectCodeFiles(path.resolve(process.cwd(), "src")),
      ...collectCodeFiles(path.resolve(process.cwd(), "prisma")),
    ];

    const violations: string[] = [];
    for (const file of files) {
      const content = fs.readFileSync(file, "utf8");
      if (/rejectUnauthorized\s*:\s*false/.test(content)) {
        violations.push(`${path.relative(process.cwd(), file)}: rejectUnauthorized: false`);
      }
      if (/NODE_TLS_REJECT_UNAUTHORIZED\s*=\s*["']?0/.test(content)) {
        violations.push(
          `${path.relative(process.cwd(), file)}: NODE_TLS_REJECT_UNAUTHORIZED=0`,
        );
      }
    }

    expect(violations).toEqual([]);
  });
});

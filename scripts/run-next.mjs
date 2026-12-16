import { execFileSync, spawn } from "node:child_process";
import path from "node:path";

function detectWindowsSystemProxy() {
  if (process.platform !== "win32") return null;

  try {
    const output = execFileSync(
      "reg",
      [
        "query",
        "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Internet Settings",
      ],
      { encoding: "utf8", timeout: 2000, stdio: ["ignore", "pipe", "ignore"] },
    );

    const enabledMatch = output.match(/ProxyEnable\s+REG_DWORD\s+0x([0-9a-f]+)/i);
    if (!enabledMatch || Number.parseInt(enabledMatch[1], 16) !== 1) {
      return null;
    }

    const serverMatch = output.match(/ProxyServer\s+REG_SZ\s+([^\r\n]+)/i);
    const rawServer = serverMatch?.[1]?.trim();
    if (!rawServer) return null;

    const normalize = (value) => {
      const cleaned = value.trim();
      if (!cleaned) return null;
      return /^[a-z]+:\/\//i.test(cleaned) ? cleaned : `http://${cleaned}`;
    };

    if (rawServer.includes("=")) {
      const pairs = Object.fromEntries(
        rawServer
          .split(";")
          .map((part) => part.split("="))
          .filter((parts) => parts.length === 2)
          .map(([k, v]) => [k.trim().toLowerCase(), normalize(v)]),
      );
      const httpProxy = pairs.http ?? pairs.https ?? null;
      const httpsProxy = pairs.https ?? pairs.http ?? null;
      if (!httpProxy && !httpsProxy) return null;
      return { httpProxy, httpsProxy };
    }

    const proxyUrl = normalize(rawServer);
    return proxyUrl ? { httpProxy: proxyUrl, httpsProxy: proxyUrl } : null;
  } catch {
    return null;
  }
}

function mergeNoProxy(existing) {
  const required = ["localhost", "127.0.0.1", "::1"];
  const current = (existing ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  for (const host of required) {
    if (!current.includes(host)) {
      current.push(host);
    }
  }
  return current.join(",");
}

const env = { ...process.env };
const hasEnvProxy = Boolean(
  env.HTTP_PROXY || env.HTTPS_PROXY || env.http_proxy || env.https_proxy,
);

if (!hasEnvProxy) {
  const winProxy = detectWindowsSystemProxy();
  if (winProxy) {
    if (winProxy.httpProxy) env.HTTP_PROXY = winProxy.httpProxy;
    if (winProxy.httpsProxy) env.HTTPS_PROXY = winProxy.httpsProxy;
  }
}

if (env.HTTP_PROXY || env.HTTPS_PROXY || env.http_proxy || env.https_proxy) {
  env.NODE_USE_ENV_PROXY = "1";
  env.NO_PROXY = mergeNoProxy(env.NO_PROXY ?? env.no_proxy);
}

const nextBin = path.join(
  process.cwd(),
  "node_modules",
  "next",
  "dist",
  "bin",
  "next",
);

const args = process.argv.slice(2);
const child = spawn(process.execPath, [nextBin, ...args], {
  cwd: process.cwd(),
  env,
  stdio: "inherit",
});

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => {
    if (!child.killed) child.kill(signal);
  });
}

child.on("exit", (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }
  process.exit(code ?? 0);
});

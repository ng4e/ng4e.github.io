// Serves dist/ with `astro preview` on a free port, for the checks that need a browser
// (scripts/lighthouse.mjs, scripts/check-layout.mjs).
//
//   const { base, stop } = await startPreview();   // base: "http://127.0.0.1:<port>"

import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
export const bin = (name) => fileURLToPath(new URL(`../node_modules/.bin/${name}`, import.meta.url));

function freePort() {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });
}

async function waitUntilUp(url, server, log) {
  for (let i = 0; i < 60; i++) {
    if (server.exitCode !== null) throw new Error(`astro preview exited (${server.exitCode}):\n${log()}`);
    try {
      if ((await fetch(url)).ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`astro preview did not answer at ${url} within 30 s:\n${log()}`);
}

export async function startPreview() {
  const port = await freePort();
  const base = `http://127.0.0.1:${port}`;
  let output = "";
  // Own process group, so stopping it also stops anything it spawned.
  const server = spawn(bin("astro"), ["preview", "--host", "127.0.0.1", "--port", String(port)], {
    cwd: root,
    detached: true,
    stdio: ["ignore", "pipe", "pipe"],
  });
  server.stdout.on("data", (d) => (output += d));
  server.stderr.on("data", (d) => (output += d));
  const stop = () => {
    try {
      process.kill(-server.pid, "SIGTERM");
    } catch {}
  };
  process.on("SIGINT", () => (stop(), process.exit(130)));
  process.on("SIGTERM", () => (stop(), process.exit(143)));
  try {
    await waitUntilUp(`${base}/`, server, () => output);
  } catch (error) {
    stop();
    throw error;
  }
  return { base, stop };
}

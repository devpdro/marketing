import { spawn } from "node:child_process";
import { createConnection } from "node:net";
import { fileURLToPath } from "node:url";
import { existsSync } from "node:fs";
import { resolve } from "node:path";

const root = fileURLToPath(new URL("../", import.meta.url));
const frontend = resolve(root, "frontend");
const backend = resolve(root, "backend");
process.loadEnvFile(resolve(frontend, ".env.local"));
const children = new Set();
let stopping = false;
function stop(code = 0) {
  if (stopping) return;
  stopping = true;
  for (const child of children) child.kill("SIGTERM");
  process.exitCode = code;
}
function start(command, args, cwd) {
  const child = spawn(command, args, { cwd, stdio: "inherit", env: process.env });
  children.add(child);
  child.on("error", () => { console.error("Não foi possível iniciar " + command); stop(1); });
  child.on("exit", code => {
    children.delete(child);
    if (!stopping) stop(code || 1);
  });
  return child;
}
function listening(port) {
  return new Promise(resolveResult => {
    const socket = createConnection({ host: "127.0.0.1", port });
    socket.setTimeout(500);
    socket.once("connect", () => { socket.destroy(); resolveResult(true); });
    socket.once("error", () => { socket.destroy(); resolveResult(false); });
    socket.once("timeout", () => { socket.destroy(); resolveResult(false); });
  });
}
async function waitPort(port) {
  for (let attempt = 0; attempt < 40 && !stopping; attempt++) {
    if (await listening(port)) return;
    await new Promise(resolveWait => setTimeout(resolveWait, 250));
  }
  throw new Error("Não foi possível iniciar o serviço na porta " + port);
}
process.on("SIGINT", () => stop());
process.on("SIGTERM", () => stop());

try {
  if (!(await listening(55432))) {
    const key = process.env.MARKETING_SSH_KEY;
    const host = process.env.MARKETING_SSH_HOST;
    if (!key || !existsSync(key) || !host) throw new Error("Configure MARKETING_SSH_KEY e MARKETING_SSH_HOST em frontend/.env.local.");
    start("ssh", ["-N", "-L", "127.0.0.1:55432:127.0.0.1:5432", "-i", key, "-o", "BatchMode=yes", "-o", "ExitOnForwardFailure=yes", "-o", "ServerAliveInterval=30", "-o", "ServerAliveCountMax=3", host], root);
    await waitPort(55432);
  }
  if (!(await listening(8011))) {
    start("php", ["-d", "upload_max_filesize=10M", "-d", "post_max_size=12M", "-S", "127.0.0.1:8011", resolve(backend, "vendor/laravel/framework/src/Illuminate/Foundation/resources/server.php")], resolve(backend, "public"));
    await waitPort(8011);
  }
  if (stopping) throw new Error("Inicialização interrompida.");
  console.log("API e túnel PostgreSQL disponíveis. Iniciando a interface local.");
  start(process.execPath, ["node_modules/next/dist/bin/next", "dev", "--hostname", "127.0.0.1", "--port", "3011", ...process.argv.slice(2)], frontend);
} catch (error) {
  console.error(error.message);
  stop(1);
}

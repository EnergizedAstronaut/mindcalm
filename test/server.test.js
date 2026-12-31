const { test, before, after } = require("node:test");
const assert = require("node:assert");
const { spawn } = require("node:child_process");
const fs = require("node:fs");
const http = require("node:http");
const os = require("node:os");
const path = require("node:path");

const PORT = 4311;
let dir, server;

// http.request sends the path exactly as written; fetch() would tidy up the "..".
function get(rawPath) {
  return new Promise((resolve, reject) => {
    http.get({ host: "127.0.0.1", port: PORT, path: rawPath }, (res) => {
      let body = "";
      res.on("data", (d) => (body += d));
      res.on("end", () => resolve({ status: res.statusCode, body }));
    }).on("error", reject);
  });
}

before(async () => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "mindcalm-"));
  fs.copyFileSync(path.join(__dirname, "..", "server.js"), path.join(dir, "server.js"));
  fs.mkdirSync(path.join(dir, "dist"));
  fs.mkdirSync(path.join(dir, "dist-private"));
  fs.writeFileSync(path.join(dir, "dist", "index.html"), "HOME");
  fs.writeFileSync(path.join(dir, "dist", "app.js"), "APP");
  fs.writeFileSync(path.join(dir, "secret.txt"), "SECRET");
  fs.writeFileSync(path.join(dir, "dist-private", "secret.txt"), "SECRET");
  server = spawn(process.execPath, ["server.js"], { cwd: dir, env: { ...process.env, PORT: String(PORT) } });
  await new Promise((resolve) => server.stdout.once("data", resolve));
});

after(() => {
  server.kill();
  fs.rmSync(dir, { recursive: true, force: true });
});

test("serves files from dist", async () => {
  assert.strictEqual((await get("/app.js")).body, "APP");
});

test("does not serve files above dist", async () => {
  assert.doesNotMatch((await get("/../secret.txt")).body, /SECRET/);
});

test("does not serve files from a folder whose name starts with dist", async () => {
  assert.doesNotMatch((await get("/../dist-private/secret.txt")).body, /SECRET/);
});

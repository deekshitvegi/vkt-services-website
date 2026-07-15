/* Launches the Vite dev server for the in-editor preview via Vite's
 * programmatic API, pinned to this app directory + config so it works
 * regardless of the caller's working directory. */
import { fileURLToPath } from "node:url";
import path from "node:path";
import { createServer } from "vite";

const appRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
process.chdir(appRoot);

const server = await createServer({
  root: appRoot,
  configFile: path.join(appRoot, "vite.config.ts"),
  server: { port: Number(process.env.PORT) || 5173, strictPort: true },
});

await server.listen();
server.printUrls();

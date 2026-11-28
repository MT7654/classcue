import { api } from "./api.mjs";
import { loadEnv } from "vite";
export function backend() {
  const mount = (server) => {
    const env = {
      ...loadEnv("development", process.cwd(), "OPENAI_"),
      ...(process.env.OPENAI_API_KEY
        ? { OPENAI_API_KEY: process.env.OPENAI_API_KEY }
        : {}),
    };
    server.middlewares.use(async (req, res, next) => {
      if (!req.url.startsWith("/api/")) return next();
      try {
        const parts = [];
        let size = 0;
        for await (const part of req) {
          size += part.length;
          if (size > 2500000) {
            res.writeHead(413).end();
            return;
          }
          parts.push(part);
        }
        const response = await api(
          new Request("http://" + req.headers.host + req.url, {
            method: req.method,
            headers: req.headers,
            body: parts.length ? Buffer.concat(parts) : undefined,
          }),
          env,
        );
        res.writeHead(response.status, Object.fromEntries(response.headers));
        res.end(await response.text());
      } catch {
        res.writeHead(400).end("Invalid request");
      }
    });
  };
  return {
    name: "classcue-server",
    configureServer: mount,
    configurePreviewServer: mount,
  };
}

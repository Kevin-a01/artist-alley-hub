import express from "express";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { createApp } from "./app.js";

const app = createApp();
const dist = resolve("dist");
if (existsSync(resolve(dist, "index.html"))) {
  app.use(express.static(dist));
  app.get("*", (_req, res) => res.sendFile(resolve(dist, "index.html")));
}
const port = process.env.PORT || 5062;
app.listen(port, "127.0.0.1", () =>
  console.log(
    `Artist Alley Hub – DEMO på http://localhost:${port} (data i arbetsminnet)`,
  ),
);

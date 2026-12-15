// CORS v produkci: prohlížeč smí volat API jen z povolených adres, gateway (bez Origin) vždy.
process.env.NODE_ENV = "test";
process.env.CORS_ORIGINS = "https://web.example.com, http://localhost:5173/";

import { test } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";

const { createApp } = await import("../src/app.js"); // až po nastavení proměnných prostředí
const app = createApp();

test("povolený frontend dostane CORS hlavičku", async () => {
  const res = await request(app).get("/health").set("Origin", "https://web.example.com");
  assert.equal(res.headers["access-control-allow-origin"], "https://web.example.com");
  const local = await request(app).get("/health").set("Origin", "http://localhost:5173");
  assert.equal(local.headers["access-control-allow-origin"], "http://localhost:5173");
});

test("cizí stránka CORS hlavičku nedostane", async () => {
  const res = await request(app).get("/health").set("Origin", "https://evil.example.com");
  assert.equal(res.headers["access-control-allow-origin"], undefined);
});

test("požadavek bez Origin (gateway) projde beze změny", async () => {
  const res = await request(app).get("/health");
  assert.equal(res.status, 200);
  assert.equal(res.body.status, "ok");
});

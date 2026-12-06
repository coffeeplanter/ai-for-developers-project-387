import path from "node:path";
import { describe, expect, test } from "vitest";

import { buildApp } from "../src/app.js";

const clientDist = path.join(import.meta.dirname, "fixtures", "client-dist");

describe("static serving of the built client", () => {
  const app = buildApp({ clientDist });

  test("/ serves the built index page", async () => {
    const response = await app.inject({ method: "GET", url: "/" });

    expect(response.statusCode).toBe(200);
    expect(response.headers["content-type"]).toContain("text/html");
    expect(response.body).toContain("calendar-fixture");
  });

  test("client routes fall back to the single-page app", async () => {
    for (const url of ["/book", "/admin"]) {
      const response = await app.inject({ method: "GET", url });

      expect(response.statusCode).toBe(200);
      expect(response.body).toContain("calendar-fixture");
    }
  });

  test("build assets are served", async () => {
    const response = await app.inject({ method: "GET", url: "/assets/app.js" });

    expect(response.statusCode).toBe(200);
    expect(response.body).toContain("fixture-asset");
  });

  test("unknown api routes answer json, not the spa fallback", async () => {
    const response = await app.inject({ method: "GET", url: "/api/does-not-exist" });

    expect(response.statusCode).toBe(404);
    expect(response.json()).toEqual({ message: "Не найдено" });
  });

  test("api routes keep priority over the static handler", async () => {
    const response = await app.inject({ method: "GET", url: "/api/event-types" });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual([]);
  });
});

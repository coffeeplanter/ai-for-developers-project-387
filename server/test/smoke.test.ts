import { describe, expect, it } from "vitest";
import { buildApp } from "../src/app.js";

describe("smoke", () => {
  it("starts and responds to /health", async () => {
    const app = buildApp();

    const response = await app.inject({ url: "/health" });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ status: "ok" });
  });
});

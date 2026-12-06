import { describe, expect, it } from "vitest";

import { buildApp } from "../src/app.js";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

describe("GET /api/event-types", () => {
  it("responds 200 with an empty list of event types on a clean state", async () => {
    const app = buildApp();

    const response = await app.inject({ url: "/api/event-types" });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual([]);
  });
});

describe("POST /api/event-types", () => {
  it("creates an event type: 201, server-generated uuid id, appears in the list", async () => {
    const app = buildApp();

    const response = await app.inject({
      method: "POST",
      url: "/api/event-types",
      payload: {
        title: "Вводный звонок",
        description: "Знакомство",
        durationMinutes: 30,
      },
    });

    expect(response.statusCode).toBe(201);
    const created = response.json();
    expect(created.id).toMatch(UUID_PATTERN);
    expect(created.title).toBe("Вводный звонок");
    expect(created.description).toBe("Знакомство");
    expect(created.durationMinutes).toBe(30);

    const listResponse = await app.inject({ url: "/api/event-types" });
    expect(listResponse.json()).toEqual([created]);
  });

  it("trims the title and defaults a missing description to an empty string", async () => {
    const app = buildApp();

    const response = await app.inject({
      method: "POST",
      url: "/api/event-types",
      payload: { title: "  Звонок  ", durationMinutes: 15 },
    });

    expect(response.statusCode).toBe(201);
    expect(response.json()).toEqual({
      id: expect.stringMatching(UUID_PATTERN),
      title: "Звонок",
      description: "",
      durationMinutes: 15,
    });
  });

  it("accepts a title of exactly 200 characters", async () => {
    const app = buildApp();

    const response = await app.inject({
      method: "POST",
      url: "/api/event-types",
      payload: { title: "Д".repeat(200), durationMinutes: 15 },
    });

    expect(response.statusCode).toBe(201);
    expect(response.json()).toMatchObject({ title: "Д".repeat(200) });
  });

  it("responds 400 with a message when the title is missing, empty or too long", async () => {
    const app = buildApp();

    const invalidTitles = [undefined, "", "   ", "Д".repeat(201), 42];

    for (const title of invalidTitles) {
      const response = await app.inject({
        method: "POST",
        url: "/api/event-types",
        payload: { title, durationMinutes: 30 },
      });

      expect(response.statusCode, `title: <${String(title)}>`).toBe(400);
      expect(response.json()).toEqual({
        message: "Название должно быть строкой от 1 до 200 символов",
      });
    }
  });

  it("accepts an explicit empty description", async () => {
    const app = buildApp();

    const response = await app.inject({
      method: "POST",
      url: "/api/event-types",
      payload: { title: "Звонок", description: "", durationMinutes: 15 },
    });

    expect(response.statusCode).toBe(201);
    expect(response.json()).toMatchObject({ title: "Звонок", description: "" });
  });

  it("responds 400 with a message when the description is not a string", async () => {
    const app = buildApp();

    for (const description of [42, null, ["текст"], { verbose: true }]) {
      const response = await app.inject({
        method: "POST",
        url: "/api/event-types",
        payload: { title: "Звонок", description, durationMinutes: 30 },
      });

      expect(response.statusCode).toBe(400);
      expect(response.json()).toEqual({ message: "Описание должно быть строкой" });
    }
  });

  it("accepts the duration boundaries of 15 and 540 minutes", async () => {
    const app = buildApp();

    for (const durationMinutes of [15, 540]) {
      const response = await app.inject({
        method: "POST",
        url: "/api/event-types",
        payload: { title: "Звонок", durationMinutes },
      });

      expect(response.statusCode).toBe(201);
      expect(response.json()).toMatchObject({ durationMinutes });
    }
  });

  it("responds 400 with a message when durationMinutes is out of range or not an integer", async () => {
    const app = buildApp();

    const invalidDurations = [undefined, 0, 14, 541, -30, 30.5, "30", null, true];

    for (const durationMinutes of invalidDurations) {
      const response = await app.inject({
        method: "POST",
        url: "/api/event-types",
        payload: { title: "Звонок", durationMinutes },
      });

      expect(response.statusCode, `durationMinutes: <${String(durationMinutes)}>`).toBe(400);
      expect(response.json()).toEqual({
        message: "Длительность должна быть целым числом от 15 до 540 минут",
      });
    }
  });

  it("ignores unknown fields in the body", async () => {
    const app = buildApp();

    for (const payload of [
      { title: "Звонок", durationMinutes: 30, extra: "нет" },
      { title: "Звонок", durationMinutes: 30, id: "взять свой" },
    ]) {
      const response = await app.inject({
        method: "POST",
        url: "/api/event-types",
        payload,
      });

      expect(response.statusCode).toBe(201);
      expect(response.json()).toEqual({
        id: expect.stringMatching(UUID_PATTERN),
        title: "Звонок",
        description: "",
        durationMinutes: 30,
      });
    }
  });

  it("responds 400 with a message when the body is not a JSON object", async () => {
    const app = buildApp();

    for (const body of ["123", "[]", "null", '"текст"']) {
      const response = await app.inject({
        method: "POST",
        url: "/api/event-types",
        headers: { "content-type": "application/json" },
        payload: body,
      });

      expect(response.statusCode, `body: <${body}>`).toBe(400);
      expect(response.json()).toEqual({ message: "Тело запроса должно быть JSON-объектом" });
    }
  });
});

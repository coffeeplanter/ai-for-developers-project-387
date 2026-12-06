import { describe, expect, it } from "vitest";

import { buildApp } from "../src/app.js";
import { createBookingStore } from "../src/store/bookings.js";

// Фиксированное «сегодня»: 15:00 Europe/Moscow, воскресенье 6 декабря 2026.
// Окно записи — с понедельника 2026-12-07, рабочие часы 09:00–18:00 MSK.
const TODAY = new Date("2026-12-06T12:00:00Z");

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

type TestApp = ReturnType<typeof buildApp>;

interface EventTypeJson {
  id: string;
  durationMinutes: number;
}

interface DayJson {
  date: string;
  slots: { start: string; end: string }[];
}

async function createEventTypeViaApi(
  app: TestApp,
  durationMinutes: number,
  title = "Звонок",
): Promise<EventTypeJson> {
  const response = await app.inject({
    method: "POST",
    url: "/api/event-types",
    payload: { title, description: "", durationMinutes },
  });

  expect(response.statusCode).toBe(201);
  return response.json() as EventTypeJson;
}

function postBooking(app: TestApp, payload: Record<string, unknown>) {
  return app.inject({ method: "POST", url: "/api/bookings", payload });
}

describe("POST /api/bookings", () => {
  it("creates a booking: 201, server-generated id, end = start + type duration", async () => {
    const bookings = createBookingStore();
    const app = buildApp({ today: () => TODAY, bookings });
    const eventType = await createEventTypeViaApi(app, 30);

    const response = await postBooking(app, {
      eventTypeId: eventType.id,
      start: "2026-12-08T06:00:00Z",
      guestName: "Илья",
    });

    expect(response.statusCode).toBe(201);
    const created = response.json();
    expect(created).toEqual({
      id: expect.stringMatching(UUID_PATTERN),
      eventTypeId: eventType.id,
      start: "2026-12-08T06:00:00Z",
      end: "2026-12-08T06:30:00Z",
      guestName: "Илья",
      topic: "",
    });

    expect(bookings.list()).toEqual([
      {
        id: created.id,
        eventTypeId: eventType.id,
        start: new Date("2026-12-08T06:00:00Z"),
        end: new Date("2026-12-08T06:30:00Z"),
        guestName: "Илья",
        topic: "",
      },
    ]);
  });

  it("removes the booked slot from the availabilities calendar", async () => {
    const app = buildApp({ today: () => TODAY });
    const eventType = await createEventTypeViaApi(app, 60);

    const booking = await postBooking(app, {
      eventTypeId: eventType.id,
      start: "2026-12-07T06:00:00Z",
      guestName: "Гость",
    });
    expect(booking.statusCode).toBe(201);

    const availabilities = await app.inject({
      method: "GET",
      url: "/api/availabilities",
      query: { eventTypeId: eventType.id },
    });
    const tomorrow = (availabilities.json() as DayJson[]).find((day) => day.date === "2026-12-07");

    expect(tomorrow?.slots.map((slot) => slot.start)).not.toContain("2026-12-07T06:00:00Z");
    expect(tomorrow?.slots.map((slot) => slot.start)).toContain("2026-12-07T07:00:00Z");
  });

  it("responds 404 with a message when the event type does not exist", async () => {
    const app = buildApp({ today: () => TODAY });

    const response = await postBooking(app, {
      eventTypeId: "00000000-0000-4000-8000-000000000000",
      start: "2026-12-07T06:00:00Z",
      guestName: "Илья",
    });

    expect(response.statusCode).toBe(404);
    expect(response.json()).toEqual({ message: "Тип встречи не найден" });
  });

  it("checks the event type before the request fields: 404 wins over invalid start and name", async () => {
    const app = buildApp({ today: () => TODAY });

    const response = await postBooking(app, {
      eventTypeId: "00000000-0000-4000-8000-000000000000",
      start: "не дата",
      guestName: "",
    });

    expect(response.statusCode).toBe(404);
    expect(response.json()).toEqual({ message: "Тип встречи не найден" });
  });

  it("responds 400 with a message when the start is not UTC ISO 8601 without milliseconds", async () => {
    const app = buildApp({ today: () => TODAY });
    const eventType = await createEventTypeViaApi(app, 60);

    const invalidStarts = [
      undefined,
      42,
      null,
      "не дата",
      "2026-12-08T06:00:00.000Z", // миллисекунды
      "2026-12-08T06:00:00+03:00", // смещение вместо Z
      "2026-12-08 06:00:00Z", // пробел вместо T
      "2026-12-08T06:00Z", // без секунд
      "2026-12-08T06:00:00", // без Z
      "2026-13-08T06:00:00Z", // тринадцатый месяц
      "2026-02-30T06:00:00Z", // тридцатое февраля
    ];

    for (const start of invalidStarts) {
      const response = await postBooking(app, {
        eventTypeId: eventType.id,
        start,
        guestName: "Илья",
      });

      expect(response.statusCode, `start: <${String(start)}>`).toBe(400);
      expect(response.json()).toEqual({
        message: "Время начала должно быть строкой UTC ISO 8601 без миллисекунд",
      });
    }
  });

  it("responds 400 with a message when the guest name is not a 1-100 character string", async () => {
    const app = buildApp({ today: () => TODAY });
    const eventType = await createEventTypeViaApi(app, 60);

    const invalidNames = [undefined, 42, null, "", "   ", "Д".repeat(101)];

    for (const guestName of invalidNames) {
      const response = await postBooking(app, {
        eventTypeId: eventType.id,
        start: "2026-12-08T06:00:00Z",
        guestName,
      });

      expect(response.statusCode, `guestName: <${String(guestName)}>`).toBe(400);
      expect(response.json()).toEqual({
        message: "Имя гостя должно быть строкой от 1 до 100 символов",
      });
    }
  });

  it("trims the guest name before storing", async () => {
    const app = buildApp({ today: () => TODAY });
    const eventType = await createEventTypeViaApi(app, 30);

    const response = await postBooking(app, {
      eventTypeId: eventType.id,
      start: "2026-12-08T06:00:00Z",
      guestName: "  Илья  ",
    });

    expect(response.statusCode).toBe(201);
    expect(response.json()).toMatchObject({ guestName: "Илья" });
  });

  it("accepts a guest name of exactly 100 characters", async () => {
    const app = buildApp({ today: () => TODAY });
    const eventType = await createEventTypeViaApi(app, 30);

    const response = await postBooking(app, {
      eventTypeId: eventType.id,
      start: "2026-12-08T06:00:00Z",
      guestName: "И".repeat(100),
    });

    expect(response.statusCode).toBe(201);
    expect(response.json()).toMatchObject({ guestName: "И".repeat(100) });
  });

  it("saves a trimmed topic and returns it in the created booking", async () => {
    const bookings = createBookingStore();
    const app = buildApp({ today: () => TODAY, bookings });
    const eventType = await createEventTypeViaApi(app, 30);

    const response = await postBooking(app, {
      eventTypeId: eventType.id,
      start: "2026-12-08T06:00:00Z",
      guestName: "Илья",
      topic: "  Обсуждение архитектуры ИИ-агента  ",
    });

    expect(response.statusCode).toBe(201);
    expect(response.json()).toMatchObject({ topic: "Обсуждение архитектуры ИИ-агента" });
    expect(bookings.list()).toMatchObject([{ topic: "Обсуждение архитектуры ИИ-агента" }]);
  });

  it("treats a missing, empty or whitespace-only topic as an empty topic", async () => {
    const topics = [undefined, "", "   "];

    for (const topic of topics) {
      const app = buildApp({ today: () => TODAY });
      const eventType = await createEventTypeViaApi(app, 30);

      const response = await postBooking(app, {
        eventTypeId: eventType.id,
        start: "2026-12-08T06:00:00Z",
        guestName: "Илья",
        topic,
      });

      expect(response.statusCode, `topic: <${String(topic)}>`).toBe(201);
      expect(response.json()).toMatchObject({ topic: "" });
    }
  });

  it("accepts a topic of exactly 200 characters after trimming", async () => {
    const app = buildApp({ today: () => TODAY });
    const eventType = await createEventTypeViaApi(app, 30);
    const topic = "Т".repeat(200);

    const response = await postBooking(app, {
      eventTypeId: eventType.id,
      start: "2026-12-08T06:00:00Z",
      guestName: "Илья",
      topic: `  ${topic}  `,
    });

    expect(response.statusCode).toBe(201);
    expect(response.json()).toMatchObject({ topic });
  });

  it("responds 400 with a message when the topic is longer than 200 characters", async () => {
    const app = buildApp({ today: () => TODAY });
    const eventType = await createEventTypeViaApi(app, 30);

    const response = await postBooking(app, {
      eventTypeId: eventType.id,
      start: "2026-12-08T06:00:00Z",
      guestName: "Илья",
      topic: "Т".repeat(201),
    });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({
      message: "Тема разговора должна быть строкой не длиннее 200 символов",
    });
  });

  it("responds 400 with a message when the topic is not a string", async () => {
    const app = buildApp({ today: () => TODAY });
    const eventType = await createEventTypeViaApi(app, 30);

    for (const topic of [42, null, true, {}]) {
      const response = await postBooking(app, {
        eventTypeId: eventType.id,
        start: "2026-12-08T06:00:00Z",
        guestName: "Илья",
        topic,
      });

      expect(response.statusCode, `topic: <${String(topic)}>`).toBe(400);
      expect(response.json()).toEqual({
        message: "Тема разговора должна быть строкой не длиннее 200 символов",
      });
    }
  });

  it("checks the topic before the time conflict: 400 wins over 409", async () => {
    const app = buildApp({ today: () => TODAY });
    const eventType = await createEventTypeViaApi(app, 60);
    const start = "2026-12-08T06:00:00Z";

    const first = await postBooking(app, {
      eventTypeId: eventType.id,
      start,
      guestName: "Гость",
    });
    expect(first.statusCode).toBe(201);

    const invalid = await postBooking(app, {
      eventTypeId: eventType.id,
      start,
      guestName: "Гость",
      topic: "Т".repeat(201),
    });
    expect(invalid.statusCode).toBe(400);
    expect(invalid.json()).toEqual({
      message: "Тема разговора должна быть строкой не длиннее 200 символов",
    });
  });

  it("does not attach the topic when the time conflicts: 409", async () => {
    const app = buildApp({ today: () => TODAY });
    const eventType = await createEventTypeViaApi(app, 60);
    const start = "2026-12-08T06:00:00Z";

    const first = await postBooking(app, {
      eventTypeId: eventType.id,
      start,
      guestName: "Первый гость",
    });
    expect(first.statusCode).toBe(201);

    const conflict = await postBooking(app, {
      eventTypeId: eventType.id,
      start,
      guestName: "Второй гость",
      topic: "Тема, которая не должна сохраниться",
    });
    expect(conflict.statusCode).toBe(409);
    expect(conflict.json()).toEqual({ message: "Это время уже занято, выберите другой слот" });

    const list = await app.inject({ method: "GET", url: "/api/bookings" });
    expect(list.json()).toMatchObject([{ guestName: "Первый гость", topic: "" }]);
  });

  it("responds 400 with a message when the start is not a grid slot of the chosen type", async () => {
    const app = buildApp({ today: () => TODAY });
    // Сетка 60-минутного типа: 06:00Z, 07:00Z, … с шагом в час
    const eventType = await createEventTypeViaApi(app, 60);

    const offGridStarts = [
      "2026-12-08T06:30:00Z", // полчаса от начала: старт 30-минутной сетки, не этой
      "2026-12-08T06:00:01Z", // сдвиг на секунду от старта сетки
      "2026-12-06T06:00:00Z", // сегодня — до окна записи
      "2026-12-21T06:00:00Z", // за пределами окна записи (+15-й день)
    ];

    for (const start of offGridStarts) {
      const response = await postBooking(app, {
        eventTypeId: eventType.id,
        start,
        guestName: "Илья",
      });

      expect(response.statusCode, `start: <${start}>`).toBe(400);
      expect(response.json()).toEqual({
        message: "Выбранное время не входит в календарь доступных слотов",
      });
    }
  });

  it("responds 409 with a message when the same slot is already booked", async () => {
    const app = buildApp({ today: () => TODAY });
    const eventType = await createEventTypeViaApi(app, 60);
    const payload = {
      eventTypeId: eventType.id,
      start: "2026-12-08T06:00:00Z",
      guestName: "Гость",
    };

    const first = await postBooking(app, payload);
    expect(first.statusCode).toBe(201);

    const second = await postBooking(app, payload);
    expect(second.statusCode).toBe(409);
    expect(second.json()).toEqual({ message: "Это время уже занято, выберите другой слот" });
  });

  it("rejects a partial overlap of bookings with different durations (rails rule)", async () => {
    const app = buildApp({ today: () => TODAY });
    const call60 = await createEventTypeViaApi(app, 60);
    const call30 = await createEventTypeViaApi(app, 30);

    // 60-минутная бронь 10:00–11:00 MSK (07:00Z)
    const first = await postBooking(app, {
      eventTypeId: call60.id,
      start: "2026-12-08T07:00:00Z",
      guestName: "Гость",
    });
    expect(first.statusCode).toBe(201);

    // 30-минутный слот 10:30–11:00 MSK (07:30Z) пересекается с 10:00–11:00 → 409
    const overlap = await postBooking(app, {
      eventTypeId: call30.id,
      start: "2026-12-08T07:30:00Z",
      guestName: "Гость",
    });
    expect(overlap.statusCode).toBe(409);
    expect(overlap.json()).toEqual({ message: "Это время уже занято, выберите другой слот" });

    // примыкающий 30-минутный слот 11:00–11:30 MSK (08:00Z) свободен
    const adjacent = await postBooking(app, {
      eventTypeId: call30.id,
      start: "2026-12-08T08:00:00Z",
      guestName: "Гость",
    });
    expect(adjacent.statusCode).toBe(201);
    expect(adjacent.json().end).toBe("2026-12-08T08:30:00Z");
  });

  it("resolves two identical concurrent posts into exactly one 201 and one 409", async () => {
    const bookings = createBookingStore();
    const app = buildApp({ today: () => TODAY, bookings });
    const eventType = await createEventTypeViaApi(app, 60);
    const payload = {
      eventTypeId: eventType.id,
      start: "2026-12-08T06:00:00Z",
      guestName: "Гость",
    };

    const [first, second] = await Promise.all([
      postBooking(app, payload),
      postBooking(app, payload),
    ]);

    expect([first.statusCode, second.statusCode].sort()).toEqual([201, 409]);
    expect(bookings.list()).toHaveLength(1);
  });
});

describe("GET /api/bookings", () => {
  it("responds 200 with an empty array on a clean state", async () => {
    const app = buildApp({ today: () => TODAY });

    const response = await app.inject({ method: "GET", url: "/api/bookings" });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual([]);
  });

  it("returns each booking with the denormalized event type title", async () => {
    const app = buildApp({ today: () => TODAY });
    const intro = await createEventTypeViaApi(app, 30, "Знакомство");
    const consult = await createEventTypeViaApi(app, 60, "Консультация");

    const introBooking = await postBooking(app, {
      eventTypeId: intro.id,
      start: "2026-12-08T06:00:00Z",
      guestName: "Илья",
      topic: "Обсуждение архитектуры ИИ-агента",
    });
    const consultBooking = await postBooking(app, {
      eventTypeId: consult.id,
      start: "2026-12-09T07:00:00Z",
      guestName: "Анна",
    });
    expect(introBooking.statusCode).toBe(201);
    expect(consultBooking.statusCode).toBe(201);

    const response = await app.inject({ method: "GET", url: "/api/bookings" });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual([
      {
        id: expect.stringMatching(UUID_PATTERN),
        eventTypeId: intro.id,
        eventTypeTitle: "Знакомство",
        start: "2026-12-08T06:00:00Z",
        end: "2026-12-08T06:30:00Z",
        guestName: "Илья",
        topic: "Обсуждение архитектуры ИИ-агента",
      },
      {
        id: expect.stringMatching(UUID_PATTERN),
        eventTypeId: consult.id,
        eventTypeTitle: "Консультация",
        start: "2026-12-09T07:00:00Z",
        end: "2026-12-09T08:00:00Z",
        guestName: "Анна",
        topic: "",
      },
    ]);
  });

  it("sorts the bookings by start ascending when created in reverse order", async () => {
    const app = buildApp({ today: () => TODAY });
    const eventType = await createEventTypeViaApi(app, 30);

    const late = await postBooking(app, {
      eventTypeId: eventType.id,
      start: "2026-12-10T09:00:00Z",
      guestName: "Гость",
    });
    const early = await postBooking(app, {
      eventTypeId: eventType.id,
      start: "2026-12-08T06:00:00Z",
      guestName: "Гость",
    });
    const middle = await postBooking(app, {
      eventTypeId: eventType.id,
      start: "2026-12-09T07:00:00Z",
      guestName: "Гость",
    });
    expect(late.statusCode).toBe(201);
    expect(early.statusCode).toBe(201);
    expect(middle.statusCode).toBe(201);

    const response = await app.inject({ method: "GET", url: "/api/bookings" });
    expect(response.statusCode).toBe(200);

    const starts = (response.json() as { start: string }[]).map((booking) => booking.start);
    expect(starts).toEqual([
      "2026-12-08T06:00:00Z",
      "2026-12-09T07:00:00Z",
      "2026-12-10T09:00:00Z",
    ]);
  });
});

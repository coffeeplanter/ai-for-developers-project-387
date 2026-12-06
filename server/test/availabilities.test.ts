import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";

import { buildApp } from "../src/app.js";
import { createBookingStore, type BookingStore } from "../src/store/bookings.js";

// Фиксированное «сегодня»: 15:00 Europe/Moscow, воскресенье 6 декабря 2026.
const TODAY = new Date("2026-12-06T12:00:00Z");

interface EventTypeJson {
  id: string;
  title: string;
  description: string;
  durationMinutes: number;
}

interface DayJson {
  date: string;
  slots: { start: string; end: string }[];
}

type TestApp = ReturnType<typeof buildApp>;

async function createEventTypeViaApi(
  app: TestApp,
  durationMinutes: number,
): Promise<EventTypeJson> {
  const response = await app.inject({
    method: "POST",
    url: "/api/event-types",
    payload: { title: "Звонок", description: "", durationMinutes },
  });

  expect(response.statusCode).toBe(201);
  return response.json() as EventTypeJson;
}

async function listAvailabilitiesViaApi(app: TestApp, eventTypeId: string): Promise<DayJson[]> {
  const response = await app.inject({
    method: "GET",
    url: "/api/availabilities",
    query: { eventTypeId },
  });

  expect(response.statusCode).toBe(200);
  return response.json() as DayJson[];
}

function seedBooking(bookings: BookingStore, start: string, end: string): void {
  bookings.add({
    id: randomUUID(),
    eventTypeId: randomUUID(),
    start: new Date(start),
    end: new Date(end),
    guestName: "Гость",
    topic: "",
  });
}

describe("GET /api/availabilities", () => {
  it("responds 404 with a message when the event type does not exist", async () => {
    const app = buildApp();

    const response = await app.inject({
      method: "GET",
      url: "/api/availabilities",
      query: { eventTypeId: "00000000-0000-4000-8000-000000000000" },
    });

    expect(response.statusCode).toBe(404);
    expect(response.json()).toEqual({ message: "Тип встречи не найден" });
  });

  it("responds 404 with a message when eventTypeId is missing", async () => {
    const app = buildApp();

    const response = await app.inject({ method: "GET", url: "/api/availabilities" });

    expect(response.statusCode).toBe(404);
    expect(response.json()).toEqual({ message: "Тип встречи не найден" });
  });

  it("lays out 60-minute type slots hourly from the start of working hours", async () => {
    const app = buildApp({ today: () => TODAY });
    const eventType = await createEventTypeViaApi(app, 60);

    const days = await listAvailabilitiesViaApi(app, eventType.id);
    const firstDay = days[0];

    expect(firstDay?.date).toBe("2026-12-07");
    expect(firstDay?.slots.map((slot) => slot.start)).toEqual([
      "2026-12-07T06:00:00Z",
      "2026-12-07T07:00:00Z",
      "2026-12-07T08:00:00Z",
      "2026-12-07T09:00:00Z",
      "2026-12-07T10:00:00Z",
      "2026-12-07T11:00:00Z",
      "2026-12-07T12:00:00Z",
      "2026-12-07T13:00:00Z",
      "2026-12-07T14:00:00Z",
    ]);
    expect(firstDay?.slots[0]?.end).toBe("2026-12-07T07:00:00Z");
    expect(firstDay?.slots[8]?.end).toBe("2026-12-07T15:00:00Z");
  });

  it("steps the grid by the event type duration (90 minutes)", async () => {
    const app = buildApp({ today: () => TODAY });
    const eventType = await createEventTypeViaApi(app, 90);

    const days = await listAvailabilitiesViaApi(app, eventType.id);
    const firstDay = days[0];

    expect(firstDay?.slots.map((slot) => slot.start)).toEqual([
      "2026-12-07T06:00:00Z",
      "2026-12-07T07:30:00Z",
      "2026-12-07T09:00:00Z",
      "2026-12-07T10:30:00Z",
      "2026-12-07T12:00:00Z",
      "2026-12-07T13:30:00Z",
    ]);
    expect(firstDay?.slots[5]?.end).toBe("2026-12-07T15:00:00Z");
  });

  it("includes only slots that fully fit into working hours (540-minute type)", async () => {
    const app = buildApp({ today: () => TODAY });
    const eventType = await createEventTypeViaApi(app, 540);

    const days = await listAvailabilitiesViaApi(app, eventType.id);
    const firstDay = days[0];

    expect(firstDay?.slots).toEqual([
      { start: "2026-12-07T06:00:00Z", end: "2026-12-07T15:00:00Z" },
    ]);
  });

  it("returns exactly 14 days starting from tomorrow, inclusive", async () => {
    const app = buildApp({ today: () => TODAY });
    const eventType = await createEventTypeViaApi(app, 60);

    const days = await listAvailabilitiesViaApi(app, eventType.id);

    expect(days.map((day) => day.date)).toEqual([
      "2026-12-07",
      "2026-12-08",
      "2026-12-09",
      "2026-12-10",
      "2026-12-11",
      "2026-12-12",
      "2026-12-13",
      "2026-12-14",
      "2026-12-15",
      "2026-12-16",
      "2026-12-17",
      "2026-12-18",
      "2026-12-19",
      "2026-12-20",
    ]);
  });

  it("shifts the 14-day window with today", async () => {
    const app = buildApp({ today: () => new Date("2027-02-28T06:00:00Z") });
    const eventType = await createEventTypeViaApi(app, 60);

    const days = await listAvailabilitiesViaApi(app, eventType.id);

    expect(days.map((day) => day.date)).toEqual([
      "2027-03-01",
      "2027-03-02",
      "2027-03-03",
      "2027-03-04",
      "2027-03-05",
      "2027-03-06",
      "2027-03-07",
      "2027-03-08",
      "2027-03-09",
      "2027-03-10",
      "2027-03-11",
      "2027-03-12",
      "2027-03-13",
      "2027-03-14",
    ]);
  });

  it("resolves tomorrow by the Europe/Moscow calendar day", async () => {
    const app = buildApp({ today: () => new Date("2026-12-06T21:30:00Z") });
    const eventType = await createEventTypeViaApi(app, 60);

    const days = await listAvailabilitiesViaApi(app, eventType.id);

    expect(days[0]?.date).toBe("2026-12-08");
    expect(days[13]?.date).toBe("2026-12-21");
  });

  it("hides slot starts that overlap an existing booking", async () => {
    const bookings = createBookingStore();
    // Занято 09:00-10:30 MSK завтра: скрыты старты 09:00 и 10:00, доступен 11:00
    seedBooking(bookings, "2026-12-07T06:00:00Z", "2026-12-07T07:30:00Z");
    const app = buildApp({ today: () => TODAY, bookings });
    const eventType = await createEventTypeViaApi(app, 60);

    const days = await listAvailabilitiesViaApi(app, eventType.id);
    const tomorrow = days.find((day) => day.date === "2026-12-07");

    expect(tomorrow?.slots.map((slot) => slot.start)).toEqual([
      "2026-12-07T08:00:00Z",
      "2026-12-07T09:00:00Z",
      "2026-12-07T10:00:00Z",
      "2026-12-07T11:00:00Z",
      "2026-12-07T12:00:00Z",
      "2026-12-07T13:00:00Z",
      "2026-12-07T14:00:00Z",
    ]);
  });

  it("keeps a slot start adjacent to an existing booking", async () => {
    const bookings = createBookingStore();
    // Занято 09:00-10:00 MSK завтра: старт 10:00 примыкает к брони и остаётся доступным
    seedBooking(bookings, "2026-12-07T06:00:00Z", "2026-12-07T07:00:00Z");
    const app = buildApp({ today: () => TODAY, bookings });
    const eventType = await createEventTypeViaApi(app, 60);

    const days = await listAvailabilitiesViaApi(app, eventType.id);
    const tomorrow = days.find((day) => day.date === "2026-12-07");

    expect(tomorrow?.slots.map((slot) => slot.start)).toEqual([
      "2026-12-07T07:00:00Z",
      "2026-12-07T08:00:00Z",
      "2026-12-07T09:00:00Z",
      "2026-12-07T10:00:00Z",
      "2026-12-07T11:00:00Z",
      "2026-12-07T12:00:00Z",
      "2026-12-07T13:00:00Z",
      "2026-12-07T14:00:00Z",
    ]);
  });

  it("drops a day fully covered by bookings from the response", async () => {
    const bookings = createBookingStore();
    // Занята вся рабочая дата 09:00-18:00 MSK завтра
    seedBooking(bookings, "2026-12-07T06:00:00Z", "2026-12-07T15:00:00Z");
    const app = buildApp({ today: () => TODAY, bookings });
    const eventType = await createEventTypeViaApi(app, 60);

    const days = await listAvailabilitiesViaApi(app, eventType.id);

    expect(days).toHaveLength(13);
    expect(days.map((day) => day.date)).not.toContain("2026-12-07");
  });
});

import path from "node:path";
import { existsSync } from "node:fs";

import fastify from "fastify";
import fastifyStatic from "@fastify/static";

import { formatUtcInstant, listAvailableDays } from "./availabilities.js";
import { createBooking, listBookingItems } from "./bookings.js";
import { createBookingStore, type BookingStore } from "./store/bookings.js";
import { createEventTypeStore } from "./store/eventTypes.js";
import { parseCreateEventTypeRequest } from "./validation/eventTypes.js";

/**
 * Опции сборки приложения: «сегодня» окна записи и хранилище броней
 * вынесены аргументами для тестируемости; продакшен использует реальные
 * часы и собственное хранилище.
 */
export interface BuildAppOptions {
  today?: () => Date;
  bookings?: BookingStore;
  clientDist?: string;
}

export function buildApp(options: BuildAppOptions = {}) {
  const app = fastify({ logger: process.env.NODE_ENV !== "test" });
  const eventTypes = createEventTypeStore();
  const bookings = options.bookings ?? createBookingStore();
  const getToday = options.today ?? (() => new Date());

  app.get("/health", async () => ({ status: "ok" }));

  app.get("/api/event-types", async () => eventTypes.list());

  app.post("/api/event-types", async (request, reply) => {
    const parsed = parseCreateEventTypeRequest(request.body);

    if (!parsed.ok) {
      return reply.code(400).send({ message: parsed.message });
    }

    const eventType = eventTypes.create(parsed.value);
    return reply.code(201).send(eventType);
  });

  app.get("/api/availabilities", async (request, reply) => {
    const eventTypeId = (request.query as Record<string, unknown>).eventTypeId;
    const eventType = typeof eventTypeId === "string" ? eventTypes.get(eventTypeId) : undefined;

    if (eventType === undefined) {
      return reply.code(404).send({ message: "Тип встречи не найден" });
    }

    return listAvailableDays({
      today: getToday(),
      durationMinutes: eventType.durationMinutes,
      bookings: bookings.list(),
    });
  });

  app.get("/api/bookings", async () => listBookingItems({ eventTypes, bookings }));

  app.post("/api/bookings", async (request, reply) => {
    const result = createBooking({
      body: request.body,
      today: getToday(),
      eventTypes,
      bookings,
    });

    if (!result.ok) {
      return reply.code(result.status).send({ message: result.message });
    }

    return reply.code(201).send({
      id: result.booking.id,
      eventTypeId: result.booking.eventTypeId,
      start: formatUtcInstant(result.booking.start),
      end: formatUtcInstant(result.booking.end),
      guestName: result.booking.guestName,
      topic: result.booking.topic,
    });
  });

  const clientDist = options.clientDist ?? path.join(process.cwd(), "client", "dist");

  if (existsSync(clientDist)) {
    app.register(fastifyStatic, { root: clientDist });

    app.setNotFoundHandler((request, reply) => {
      if (request.raw.method === "GET" && !request.url.startsWith("/api")) {
        return reply.sendFile("index.html");
      }

      return reply.code(404).send({ message: "Не найдено" });
    });
  }

  return app;
}

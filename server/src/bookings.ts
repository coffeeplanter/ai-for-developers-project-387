import { randomUUID } from "node:crypto";

import { formatUtcInstant, listAvailableDays } from "./availabilities.js";
import type { Booking, BookingStore } from "./store/bookings.js";
import type { EventTypeStore } from "./store/eventTypes.js";
import { MINUTES_IN_MS, overlaps } from "./time.js";
import { asRecord } from "./validation/record.js";

/**
 * Формат начала брони: UTC ISO 8601 без миллисекунд — YYYY-MM-DDTHH:MM:SSZ.
 */
const START_PATTERN = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})Z$/;

/**
 * Разбирает время начала: строка UTC ISO 8601 без миллисекунд, задающая
 * корректный момент времени (30 февраля отбрасывается).
 */
function parseStart(value: unknown): Date | undefined {
  if (typeof value !== "string") {
    return undefined;
  }

  const match = value.match(START_PATTERN);
  if (match === null) {
    return undefined;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hours = Number(match[4]);
  const minutes = Number(match[5]);
  const seconds = Number(match[6]);
  const start = new Date(Date.UTC(year, month - 1, day, hours, minutes, seconds));

  const isRealInstant =
    start.getUTCFullYear() === year &&
    start.getUTCMonth() === month - 1 &&
    start.getUTCDate() === day &&
    start.getUTCHours() === hours &&
    start.getUTCMinutes() === minutes &&
    start.getUTCSeconds() === seconds;

  return isRealInstant ? start : undefined;
}

export type CreateBookingResult =
  | { ok: true; booking: Booking }
  | { ok: false; status: 400 | 404 | 409; message: string };

/**
 * Создаёт бронирование: проверяет правила и записывает бронь в стор.
 * Функция синхронна и не содержит await — проверка правил и запись
 * образуют атомарную критическую секцию (ADR-0002): событийный цикл Node
 * не переключает запросы внутри неё, и второй из двух одновременных
 * запросов на один слот увидит уже созданную бронь.
 */
export function createBooking(input: {
  body: unknown;
  today: Date;
  eventTypes: EventTypeStore;
  bookings: BookingStore;
}): CreateBookingResult {
  const raw = asRecord(input.body) ?? {};

  // 1. Тип встречи существует, иначе 404.
  const eventType =
    typeof raw.eventTypeId === "string" ? input.eventTypes.get(raw.eventTypeId) : undefined;

  if (eventType === undefined) {
    return { ok: false, status: 404, message: "Тип встречи не найден" };
  }

  // 2. start — строка UTC ISO 8601 без миллисекунд, иначе 400.
  const start = parseStart(raw.start);
  if (start === undefined) {
    return {
      ok: false,
      status: 400,
      message: "Время начала должно быть строкой UTC ISO 8601 без миллисекунд",
    };
  }

  // 3. guestName — строка 1-100 символов после обрезки пробелов, иначе 400.
  const guestName = typeof raw.guestName === "string" ? raw.guestName.trim() : undefined;
  if (guestName === undefined || guestName.length < 1 || guestName.length > 100) {
    return {
      ok: false,
      status: 400,
      message: "Имя гостя должно быть строкой от 1 до 100 символов",
    };
  }

  // 4. topic — необязательная строка 0-200 символов после обрезки, иначе 400.
  const topic = typeof raw.topic === "string" ? raw.topic.trim() : "";
  if (raw.topic !== undefined && (typeof raw.topic !== "string" || topic.length > 200)) {
    return {
      ok: false,
      status: 400,
      message: "Тема разговора должна быть строкой не длиннее 200 символов",
    };
  }

  // 5. Слот из сетки выбранного типа в пределах окна записи, иначе 400.
  // Сетка вычисляется без учёта занятости: пересечения с существующими
  // бронями — отдельное следующее правило.
  const gridDays = listAvailableDays({
    today: input.today,
    durationMinutes: eventType.durationMinutes,
    bookings: [],
  });
  const startMs = start.getTime();
  const isGridStart = gridDays.some((day) =>
    day.slots.some((slot) => new Date(slot.start).getTime() === startMs),
  );
  if (!isGridStart) {
    return {
      ok: false,
      status: 400,
      message: "Выбранное время не входит в календарь доступных слотов",
    };
  }

  // 6. Интервал [start, start + длительность) не пересекается с существующими
  // бронями (полуинтервалы: примыкание — не пересечение), иначе 409.
  const endMs = start.getTime() + eventType.durationMinutes * MINUTES_IN_MS;
  const overlapsExisting = input.bookings
    .list()
    .some((booking) => overlaps(startMs, endMs, booking));
  if (overlapsExisting) {
    return { ok: false, status: 409, message: "Это время уже занято, выберите другой слот" };
  }

  // 7. Успех: серверный идентификатор, конец = начало + длительность типа.
  const booking: Booking = {
    id: randomUUID(),
    eventTypeId: eventType.id,
    start,
    end: new Date(endMs),
    guestName,
    topic,
  };
  input.bookings.add(booking);
  return { ok: true, booking };
}

/**
 * Элемент списка броней в wire-формате API: название типа встречи
 * денормализуется из хранилища типов для удобства отображения.
 */
export interface BookingListItem {
  id: string;
  eventTypeId: string;
  eventTypeTitle: string;
  start: string;
  end: string;
  guestName: string;
  topic: string;
}

/**
 * Список броней для GET /api/bookings: сортировка по началу,
 * денормализация названия типа встречи.
 */
export function listBookingItems(input: {
  bookings: BookingStore;
  eventTypes: EventTypeStore;
}): BookingListItem[] {
  return input.bookings
    .list()
    .toSorted((a, b) => a.start.getTime() - b.start.getTime())
    .map((booking) => ({
      id: booking.id,
      eventTypeId: booking.eventTypeId,
      // Брони ссылаются только на существующие типы; empty string — на случай невозможного рассинхрона
      eventTypeTitle: input.eventTypes.get(booking.eventTypeId)?.title ?? "",
      start: formatUtcInstant(booking.start),
      end: formatUtcInstant(booking.end),
      guestName: booking.guestName,
      topic: booking.topic,
    }));
}

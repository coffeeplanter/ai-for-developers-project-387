import type { Booking } from "./store/bookings.js";
import { MINUTES_IN_MS, overlaps } from "./time.js";

/**
 * Рабочие часы Владельца: 09:00-18:00 Europe/Moscow, без перерыва.
 * Пояс фиксированный, без перехода на летнее время: Europe/Moscow = UTC+3.
 */
const WORKDAY_START_MINUTES = 9 * 60;
const WORKDAY_END_MINUTES = 18 * 60;
const MOSCOW_UTC_OFFSET_MINUTES = 3 * 60;

/**
 * Окно записи: 14 календарных дней, начиная с завтрашнего.
 */
const BOOKING_WINDOW_DAYS = 14;

/**
 * Слот в wire-формате API: UTC ISO 8601 без миллисекунд (09:00 МСК = 06:00Z).
 */
interface Slot {
  start: string;
  end: string;
}

/**
 * День окна записи и его свободные слоты.
 */
interface AvailableDay {
  date: string;
  slots: Slot[];
}

/**
 * Календарная дата Europe/Moscow без часового пояса.
 */
interface DayParts {
  year: number;
  month: number;
  day: number;
}

function moscowDayParts(instant: Date): DayParts {
  const shifted = new Date(instant.getTime() + MOSCOW_UTC_OFFSET_MINUTES * MINUTES_IN_MS);
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
  };
}

function addDays(day: DayParts, days: number): DayParts {
  const next = new Date(Date.UTC(day.year, day.month - 1, day.day + days));
  return { year: next.getUTCFullYear(), month: next.getUTCMonth() + 1, day: next.getUTCDate() };
}

function formatDate(day: DayParts): string {
  const month = String(day.month).padStart(2, "0");
  const dayOfMonth = String(day.day).padStart(2, "0");
  return day.year + "-" + month + "-" + dayOfMonth;
}

export function formatUtcInstant(instant: Date): string {
  return instant.toISOString().slice(0, 19) + "Z";
}

function workStartUtcMs(day: DayParts): number {
  const midnightUtcMs = Date.UTC(day.year, day.month - 1, day.day);
  return midnightUtcMs + (WORKDAY_START_MINUTES - MOSCOW_UTC_OFFSET_MINUTES) * MINUTES_IN_MS;
}

function workEndUtcMs(day: DayParts): number {
  const midnightUtcMs = Date.UTC(day.year, day.month - 1, day.day);
  return midnightUtcMs + (WORKDAY_END_MINUTES - MOSCOW_UTC_OFFSET_MINUTES) * MINUTES_IN_MS;
}

/**
 * Строит свободные слоты на всё окно записи для выбранного типа встречи.
 *
 * Старты каждого дня идут от начала рабочих часов с шагом длительности типа,
 * слот включается, только если целиком помещается в рабочие часы. Старт
 * отбрасывается, если интервал пересекается с любым существующим
 * бронированием; примыкающие интервалы остаются доступными. Дни без
 * свободных слотов не включаются.
 */
export function listAvailableDays(input: {
  today: Date;
  durationMinutes: number;
  bookings: Booking[];
}): AvailableDay[] {
  const durationMs = input.durationMinutes * MINUTES_IN_MS;
  const days: AvailableDay[] = [];

  for (let offset = 1; offset <= BOOKING_WINDOW_DAYS; offset += 1) {
    const day = addDays(moscowDayParts(input.today), offset);
    const slots: Slot[] = [];

    for (
      let startMs = workStartUtcMs(day);
      startMs + durationMs <= workEndUtcMs(day);
      startMs += durationMs
    ) {
      const endMs = startMs + durationMs;
      const overlapsBooking = input.bookings.some((booking) => overlaps(startMs, endMs, booking));

      if (!overlapsBooking) {
        slots.push({
          start: formatUtcInstant(new Date(startMs)),
          end: formatUtcInstant(new Date(endMs)),
        });
      }
    }

    if (slots.length > 0) {
      days.push({ date: formatDate(day), slots });
    }
  }

  return days;
}

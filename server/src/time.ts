import type { Booking } from "./store/bookings.js";

/**
 * Минута в миллисекундах: общая единица длительностей встреч, рабочих часов
 * и пересечений броней.
 */
export const MINUTES_IN_MS = 60 * 1000;

/**
 * Пересекается ли интервал [startMs, endMs) с бронированием.
 * Полуинтервалы: примыкающие интервалы не пересекаются.
 */
export function overlaps(startMs: number, endMs: number, booking: Booking): boolean {
  return booking.start.getTime() < endMs && startMs < booking.end.getTime();
}

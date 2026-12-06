/**
 * Тонкий клиент REST API для подготовки состояния в браузерных сценариях.
 * API не мокается: тесты создают типы встреч и брони напрямую и читают
 * свободные слоты из настоящего ответа /api/availabilities.
 *
 * Типы ниже — минимальная часть контракта API (см. spec/main.tsp),
 * достаточная сценариям; они независимы от сгенерированного клиентского SDK.
 */
import { API_BASE_URL } from "./urls";

export interface EventType {
  id: string;
  title: string;
  durationMinutes: number;
}

interface Slot {
  start: string;
  end: string;
}

export interface AvailabilityDay {
  date: string;
  slots: Slot[];
}

async function request(path: string, init: RequestInit): Promise<Response> {
  const response = await fetch(API_BASE_URL + path, init);

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`${init.method} ${path} завершился ${response.status}: ${body}`);
  }

  return response;
}

export async function createEventType(body: {
  title: string;
  description?: string;
  durationMinutes: number;
}): Promise<EventType> {
  const response = await request("/api/event-types", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return (await response.json()) as EventType;
}

export async function listAvailabilities(eventTypeId: string): Promise<AvailabilityDay[]> {
  const response = await request(`/api/availabilities?eventTypeId=${eventTypeId}`, {
    method: "GET",
  });
  return (await response.json()) as AvailabilityDay[];
}

export async function createBooking(body: {
  eventTypeId: string;
  start: string;
  guestName: string;
  topic?: string;
}): Promise<void> {
  await request("/api/bookings", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

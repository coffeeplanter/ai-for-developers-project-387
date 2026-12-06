import { randomUUID } from "node:crypto";

export interface EventType {
  id: string;
  title: string;
  description: string;
  durationMinutes: number;
}

/**
 * In-memory store of event types (ADR-0002): a plain Map living in the server
 * process, so state resets on restart.
 */
export function createEventTypeStore() {
  const eventTypes = new Map<string, EventType>();

  return {
    list(): EventType[] {
      return [...eventTypes.values()];
    },

    get(id: string): EventType | undefined {
      return eventTypes.get(id);
    },

    create(input: Omit<EventType, "id">): EventType {
      const eventType: EventType = { ...input, id: randomUUID() };
      eventTypes.set(eventType.id, eventType);
      return eventType;
    },
  };
}

export type EventTypeStore = ReturnType<typeof createEventTypeStore>;

import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";

import {
  createBooking,
  listAvailabilities,
  listEventTypes,
  type AvailabilityDay,
  type Booking,
  type EventType,
} from "../api";

type EventTypesState =
  | { status: "loading" }
  | { status: "loaded"; eventTypes: EventType[] }
  | { status: "error" };

type AvailabilitiesState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "loaded"; days: AvailabilityDay[] }
  | { status: "error" };

const dayFormatter = new Intl.DateTimeFormat("ru-RU", {
  timeZone: "Europe/Moscow",
  weekday: "long",
  day: "numeric",
  month: "long",
});

const timeFormatter = new Intl.DateTimeFormat("ru-RU", {
  timeZone: "Europe/Moscow",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

function formatBookingWhen(booking: Booking): string {
  const start = new Date(booking.start);
  const end = new Date(booking.end);
  const day = dayFormatter.format(start);
  const from = timeFormatter.format(start);
  const to = timeFormatter.format(end);
  return `${day}, ${from}–${to} (время московское)`;
}

export function BookPage() {
  const [state, setState] = useState<EventTypesState>({ status: "loading" });
  const [selectedEventTypeId, setSelectedEventTypeId] = useState<string | null>(null);
  const [availabilities, setAvailabilities] = useState<AvailabilitiesState>({ status: "idle" });
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
  const [guestName, setGuestName] = useState("");
  const [topic, setTopic] = useState("");
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [booked, setBooked] = useState<Booking | null>(null);

  useEffect(() => {
    let cancelled = false;

    listEventTypes()
      .then((response) => {
        if (cancelled) {
          return;
        }

        if (response.error) {
          setState({ status: "error" });
          return;
        }

        setState({ status: "loaded", eventTypes: response.data ?? [] });
      })
      .catch(() => {
        if (!cancelled) {
          setState({ status: "error" });
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (selectedEventTypeId === null) {
      setAvailabilities({ status: "idle" });
      return;
    }

    let cancelled = false;
    setAvailabilities({ status: "loading" });

    listAvailabilities({ query: { eventTypeId: selectedEventTypeId } })
      .then((response) => {
        if (cancelled) {
          return;
        }

        if (response.error) {
          setAvailabilities({ status: "error" });
          return;
        }

        setAvailabilities({ status: "loaded", days: response.data ?? [] });
      })
      .catch(() => {
        if (!cancelled) {
          setAvailabilities({ status: "error" });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [selectedEventTypeId]);

  function handleSelectEventType(eventTypeId: string) {
    setSelectedEventTypeId(eventTypeId);
    setSelectedSlot(null);
    setBookingError(null);
  }

  function handleSelectSlot(start: string) {
    setSelectedSlot(start);
    setBookingError(null);
  }

  async function handleBookingSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (selectedEventTypeId === null || selectedSlot === null) {
      return;
    }

    const trimmedName = guestName.trim();
    if (trimmedName === "") {
      setBookingError("Введите имя");
      return;
    }

    setBookingError(null);
    setSubmitting(true);

    const { data, error } = await createBooking({
      body: {
        eventTypeId: selectedEventTypeId,
        start: selectedSlot,
        guestName: trimmedName,
        topic: topic.trim(),
      },
    });

    setSubmitting(false);

    if (error) {
      setBookingError(error.message);
      return;
    }

    setBooked(data ?? null);
  }

  const bookedEventType =
    booked !== null && state.status === "loaded"
      ? state.eventTypes.find((eventType) => eventType.id === booked.eventTypeId)
      : undefined;

  return (
    <main>
      <h1>Запись на звонок</h1>

      {booked !== null ? (
        <section aria-label="Бронирование создано" className="booking-confirmation">
          <h2>Бронирование создано</h2>
          <p className="confirmation-when">{formatBookingWhen(booked)}</p>
          {bookedEventType !== undefined && (
            <p className="confirmation-event-type">{bookedEventType.title}</p>
          )}
          {booked.topic !== "" && <p className="confirmation-topic">{booked.topic}</p>}
        </section>
      ) : (
        <>
          {state.status === "loading" && <p>Загрузка…</p>}
          {state.status === "error" && <p>Не удалось загрузить типы встреч. Попробуйте позже.</p>}
          {state.status === "loaded" &&
            (state.eventTypes.length === 0 ? (
              <p>Типов встреч пока нет</p>
            ) : (
              <ul className="event-types-list">
                {state.eventTypes.map((eventType) => (
                  <li key={eventType.id}>
                    <h2>{eventType.title}</h2>
                    {eventType.description !== "" && <p>{eventType.description}</p>}
                    <p className="event-type-duration">{eventType.durationMinutes} мин</p>
                    <button
                      aria-pressed={selectedEventTypeId === eventType.id}
                      className="select-event-type"
                      type="button"
                      onClick={() => handleSelectEventType(eventType.id)}
                    >
                      Выбрать
                    </button>
                  </li>
                ))}
              </ul>
            ))}

          {selectedEventTypeId !== null && (
            <section aria-label="Свободные слоты" className="availability">
              <h2>Свободные слоты</h2>
              {availabilities.status === "loading" && <p>Загрузка слотов…</p>}
              {availabilities.status === "error" && (
                <p>Не удалось загрузить свободные слоты. Попробуйте позже.</p>
              )}
              {availabilities.status === "loaded" &&
                (availabilities.days.length === 0 ? (
                  <p>Свободных слотов нет. Выберите другой тип встречи.</p>
                ) : (
                  <ul className="availability-days">
                    {availabilities.days.map((day) => (
                      <li key={day.date}>
                        <h3>{dayFormatter.format(new Date(day.date + "T00:00:00Z"))}</h3>
                        <ul className="slot-list">
                          {day.slots.map((slot) => (
                            <li key={slot.start}>
                              <button
                                aria-pressed={selectedSlot === slot.start}
                                type="button"
                                onClick={() => handleSelectSlot(slot.start)}
                              >
                                {timeFormatter.format(new Date(slot.start))}
                              </button>
                            </li>
                          ))}
                        </ul>
                      </li>
                    ))}
                  </ul>
                ))}
            </section>
          )}

          {selectedSlot !== null && (
            <section aria-label="Бронирование" className="booking-form">
              <form onSubmit={handleBookingSubmit}>
                <div>
                  <label htmlFor="guest-name">Имя</label>
                  <input
                    id="guest-name"
                    type="text"
                    value={guestName}
                    onChange={(event) => setGuestName(event.target.value)}
                  />
                </div>
                <div>
                  <label htmlFor="booking-topic">Тема разговора</label>
                  <input
                    id="booking-topic"
                    type="text"
                    maxLength={200}
                    value={topic}
                    onChange={(event) => setTopic(event.target.value)}
                  />
                </div>
                <button type="submit" disabled={submitting}>
                  Забронировать
                </button>
              </form>
              {bookingError !== null && (
                <p className="form-error" role="alert">
                  {bookingError}
                </p>
              )}
            </section>
          )}
        </>
      )}

      <Link to="/">← На главную</Link>
    </main>
  );
}

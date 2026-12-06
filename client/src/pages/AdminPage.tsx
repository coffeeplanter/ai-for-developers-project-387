import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";

import {
  createEventType,
  listBookings,
  listEventTypes,
  type BookingListItem,
  type EventType,
} from "../api";

type EventTypesState =
  | { status: "loading" }
  | { status: "loaded"; eventTypes: EventType[] }
  | { status: "error" };

type BookingsState =
  | { status: "loading" }
  | { status: "loaded"; bookings: BookingListItem[] }
  | { status: "error" };

const emptyForm = { title: "", description: "", durationMinutes: "" };

const dayFormatter = new Intl.DateTimeFormat("ru-RU", {
  timeZone: "Europe/Moscow",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

const timeFormatter = new Intl.DateTimeFormat("ru-RU", {
  timeZone: "Europe/Moscow",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

function formatBookingInterval(booking: BookingListItem): string {
  const start = new Date(booking.start);
  const end = new Date(booking.end);
  return `${dayFormatter.format(start)}, ${timeFormatter.format(start)}–${timeFormatter.format(end)}`;
}

export function AdminPage() {
  const [state, setState] = useState<EventTypesState>({ status: "loading" });
  const [form, setForm] = useState(emptyForm);
  const [createError, setCreateError] = useState<string | null>(null);
  const [reloadCount, setReloadCount] = useState(0);
  const [bookingsState, setBookingsState] = useState<BookingsState>({ status: "loading" });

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
  }, [reloadCount]);

  useEffect(() => {
    let cancelled = false;

    listBookings()
      .then((response) => {
        if (cancelled) {
          return;
        }

        if (response.error) {
          setBookingsState({ status: "error" });
          return;
        }

        setBookingsState({ status: "loaded", bookings: response.data ?? [] });
      })
      .catch(() => {
        if (!cancelled) {
          setBookingsState({ status: "error" });
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCreateError(null);

    const { error } = await createEventType({
      body: {
        title: form.title,
        description: form.description,
        durationMinutes: Number(form.durationMinutes),
      },
    });

    if (error) {
      setCreateError(error.message);
      return;
    }

    setForm(emptyForm);
    setReloadCount((count) => count + 1);
  }

  return (
    <main>
      <h1>Страница владельца</h1>

      {state.status === "loading" && <p>Загрузка…</p>}
      {state.status === "error" && <p>Не удалось загрузить типы встреч. Попробуйте позже.</p>}
      {state.status === "loaded" &&
        (state.eventTypes.length === 0 ? (
          <p>Типов встреч пока нет — создайте первый</p>
        ) : (
          <ul className="event-types-list">
            {state.eventTypes.map((eventType) => (
              <li key={eventType.id}>
                <h2>{eventType.title}</h2>
                {eventType.description !== "" && <p>{eventType.description}</p>}
                <p className="event-type-duration">{eventType.durationMinutes} мин</p>
              </li>
            ))}
          </ul>
        ))}

      <section aria-label="Предстоящие бронирования" className="bookings">
        <h2>Предстоящие бронирования</h2>
        {bookingsState.status === "loading" && <p>Загрузка…</p>}
        {bookingsState.status === "error" && (
          <p>Не удалось загрузить бронирования. Попробуйте позже.</p>
        )}
        {bookingsState.status === "loaded" &&
          (bookingsState.bookings.length === 0 ? (
            <p>Бронирований пока нет</p>
          ) : (
            <ul className="bookings-list">
              {bookingsState.bookings.map((booking) => (
                <li key={booking.id}>
                  <p className="booking-time">{formatBookingInterval(booking)}</p>
                  <p className="booking-event-type">{booking.eventTypeTitle}</p>
                  <p className="booking-guest">{booking.guestName}</p>
                  {booking.topic !== "" && <p className="booking-topic">{booking.topic}</p>}
                </li>
              ))}
            </ul>
          ))}
      </section>

      <form onSubmit={handleSubmit}>
        <div>
          <label htmlFor="event-type-title">Название</label>
          <input
            id="event-type-title"
            type="text"
            value={form.title}
            onChange={(event) => setForm({ ...form, title: event.target.value })}
          />
        </div>
        <div>
          <label htmlFor="event-type-description">Описание</label>
          <textarea
            id="event-type-description"
            value={form.description}
            onChange={(event) => setForm({ ...form, description: event.target.value })}
          />
        </div>
        <div>
          <label htmlFor="event-type-duration">Длительность в минутах</label>
          <input
            id="event-type-duration"
            type="number"
            value={form.durationMinutes}
            onChange={(event) => setForm({ ...form, durationMinutes: event.target.value })}
          />
        </div>
        <button type="submit">Создать</button>
      </form>
      {createError !== null && (
        <p className="form-error" role="alert">
          {createError}
        </p>
      )}

      <Link to="/">← На главную</Link>
    </main>
  );
}

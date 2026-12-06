/**
 * Бронирование: занятый Гостем слот с выбранным типом встречи. Интервалы
 * двух бронирований не пересекаются, даже для разных типов встреч.
 */
export interface Booking {
  id: string;
  eventTypeId: string;
  start: Date;
  end: Date;
  guestName: string;
  topic: string;
}

/**
 * In-memory store of bookings (ADR-0002): a plain Map living in the server
 * process, so state resets on restart. Идентификатор назначает сервер
 * (createBooking), стор только хранит.
 */
export function createBookingStore() {
  const bookings = new Map<string, Booking>();

  return {
    list(): Booking[] {
      return [...bookings.values()];
    },

    add(booking: Booking): void {
      bookings.set(booking.id, booking);
    },
  };
}

export type BookingStore = ReturnType<typeof createBookingStore>;

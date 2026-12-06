import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";

import { BookPage } from "./BookPage";

const api = vi.hoisted(() => ({
  createBooking: vi.fn(),
  listAvailabilities: vi.fn(),
  listEventTypes: vi.fn(),
}));

vi.mock("../api", () => api);

const EVENT_TYPE = {
  id: "3e6ac1b8-5f4c-4d1e-9a3f-2b5d1f0a9c88",
  title: "Консультация",
  description: "Разбор конкретной задачи",
  durationMinutes: 30,
};

const SLOT = { start: "2026-12-08T06:00:00Z", end: "2026-12-08T06:30:00Z" };

const DAY = {
  date: "2026-12-08",
  slots: [SLOT],
};

function renderBookPage() {
  return render(
    <MemoryRouter>
      <BookPage />
    </MemoryRouter>,
  );
}

async function selectSlotAndFillForm(fields: { guestName: string; topic?: string }) {
  fireEvent.click(await screen.findByRole("button", { name: "Выбрать" }));
  fireEvent.click(await screen.findByRole("button", { name: "09:00" }));

  fireEvent.change(screen.getByLabelText("Имя"), { target: { value: fields.guestName } });
  if (fields.topic !== undefined) {
    fireEvent.change(screen.getByLabelText("Тема разговора"), {
      target: { value: fields.topic },
    });
  }

  fireEvent.click(screen.getByRole("button", { name: "Забронировать" }));
}

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("страница записи", () => {
  it("отправляет обрезанную тему и показывает её в подтверждении", async () => {
    api.listEventTypes.mockResolvedValue({ data: [EVENT_TYPE] });
    api.listAvailabilities.mockResolvedValue({ data: [DAY] });
    api.createBooking.mockResolvedValue({
      data: {
        id: "0b0b1f1e-1111-4111-8111-111111111111",
        eventTypeId: EVENT_TYPE.id,
        start: SLOT.start,
        end: SLOT.end,
        guestName: "Илья",
        topic: "Обсуждение архитектуры ИИ-агента",
      },
    });

    renderBookPage();
    await selectSlotAndFillForm({
      guestName: "  Илья  ",
      topic: "  Обсуждение архитектуры ИИ-агента  ",
    });

    await waitFor(() => {
      expect(api.createBooking).toHaveBeenCalledWith({
        body: {
          eventTypeId: EVENT_TYPE.id,
          start: SLOT.start,
          guestName: "Илья",
          topic: "Обсуждение архитектуры ИИ-агента",
        },
      });
    });

    const confirmation = await screen.findByRole("region", { name: "Бронирование создано" });
    expect(within(confirmation).getByText("Обсуждение архитектуры ИИ-агента")).toBeTruthy();
  });

  it("отправляет пустую тему и показывает подтверждение в прежнем виде", async () => {
    api.listEventTypes.mockResolvedValue({ data: [EVENT_TYPE] });
    api.listAvailabilities.mockResolvedValue({ data: [DAY] });
    api.createBooking.mockResolvedValue({
      data: {
        id: "0b0b1f1e-2222-4222-8222-222222222222",
        eventTypeId: EVENT_TYPE.id,
        start: SLOT.start,
        end: SLOT.end,
        guestName: "Илья",
        topic: "",
      },
    });

    renderBookPage();
    await selectSlotAndFillForm({ guestName: "Илья" });

    await waitFor(() => {
      expect(api.createBooking).toHaveBeenCalledWith({
        body: {
          eventTypeId: EVENT_TYPE.id,
          start: SLOT.start,
          guestName: "Илья",
          topic: "",
        },
      });
    });

    const confirmation = await screen.findByRole("region", { name: "Бронирование создано" });
    expect(confirmation.textContent?.endsWith("Консультация")).toBe(true);
  });

  it("сохраняет введённые имя и тему после отказа 409", async () => {
    api.listEventTypes.mockResolvedValue({ data: [EVENT_TYPE] });
    api.listAvailabilities.mockResolvedValue({ data: [DAY] });
    api.createBooking.mockResolvedValue({
      data: undefined,
      error: { message: "Это время уже занято, выберите другой слот" },
    });

    renderBookPage();
    await selectSlotAndFillForm({
      guestName: "Илья",
      topic: "Обсуждение архитектуры ИИ-агента",
    });

    expect((await screen.findByRole("alert")).textContent).toBe(
      "Это время уже занято, выберите другой слот",
    );
    expect(screen.getByLabelText<HTMLInputElement>("Имя").value).toBe("Илья");
    expect(screen.getByLabelText<HTMLInputElement>("Тема разговора").value).toBe(
      "Обсуждение архитектуры ИИ-агента",
    );
  });
});

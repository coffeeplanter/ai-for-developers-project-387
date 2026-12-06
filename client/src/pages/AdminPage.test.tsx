import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AdminPage } from "./AdminPage";

const api = vi.hoisted(() => ({
  createEventType: vi.fn(),
  listBookings: vi.fn(),
  listEventTypes: vi.fn(),
}));

vi.mock("../api", () => api);

function renderAdminPage() {
  return render(
    <MemoryRouter>
      <AdminPage />
    </MemoryRouter>,
  );
}

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("страница владельца", () => {
  it("показывает пустое состояние, когда типов встреч нет", async () => {
    api.listEventTypes.mockResolvedValue({ data: [] });
    api.listBookings.mockResolvedValue({ data: [] });

    renderAdminPage();

    expect(screen.getByRole("heading", { level: 1, name: "Страница владельца" })).toBeTruthy();
    await waitFor(() => {
      expect(screen.getByText("Типов встреч пока нет — создайте первый")).toBeTruthy();
    });
    expect(screen.getByRole("link", { name: "← На главную" }).getAttribute("href")).toBe("/");
  });

  it("создаёт тип встречи и перезагружает список", async () => {
    const createdType = {
      id: "3e6ac1b8-5f4c-4d1e-9a3f-2b5d1f0a9c88",
      title: "Знакомство",
      description: "Познакомимся и обсудим задачи",
      durationMinutes: 30,
    };
    api.listEventTypes.mockResolvedValueOnce({ data: [] });
    api.listEventTypes.mockResolvedValueOnce({ data: [createdType] });
    api.listBookings.mockResolvedValue({ data: [] });
    api.createEventType.mockResolvedValue({ data: createdType, error: undefined });

    renderAdminPage();

    fireEvent.change(screen.getByLabelText("Название"), { target: { value: "Знакомство" } });
    fireEvent.change(screen.getByLabelText("Описание"), {
      target: { value: "Познакомимся и обсудим задачи" },
    });
    fireEvent.change(screen.getByLabelText("Длительность в минутах"), { target: { value: "30" } });
    fireEvent.click(screen.getByRole("button", { name: "Создать" }));

    await waitFor(() => {
      expect(api.createEventType).toHaveBeenCalledWith({
        body: {
          title: "Знакомство",
          description: "Познакомимся и обсудим задачи",
          durationMinutes: 30,
        },
      });
    });
    await waitFor(() => {
      expect(api.listEventTypes).toHaveBeenCalledTimes(2);
    });
    await waitFor(() => {
      expect(screen.getByRole("heading", { level: 2, name: "Знакомство" })).toBeTruthy();
    });
  });

  it("показывает ошибку создания из тела ответа API", async () => {
    api.listEventTypes.mockResolvedValue({ data: [] });
    api.listBookings.mockResolvedValue({ data: [] });
    api.createEventType.mockResolvedValue({
      data: undefined,
      error: { message: "Название встречи обязательно" },
    });

    renderAdminPage();

    fireEvent.change(screen.getByLabelText("Название"), { target: { value: "Знакомство" } });
    fireEvent.change(screen.getByLabelText("Длительность в минутах"), { target: { value: "5" } });
    fireEvent.click(screen.getByRole("button", { name: "Создать" }));

    await waitFor(() => {
      expect(screen.getByText("Название встречи обязательно")).toBeTruthy();
    });
    expect(api.listEventTypes).toHaveBeenCalledTimes(1);
  });

  it("показывает пустое состояние, когда бронирований нет", async () => {
    api.listEventTypes.mockResolvedValue({ data: [] });
    api.listBookings.mockResolvedValue({ data: [] });

    renderAdminPage();

    expect(screen.getByRole("heading", { level: 1, name: "Страница владельца" })).toBeTruthy();
    await waitFor(() => {
      expect(screen.getByText("Бронирований пока нет")).toBeTruthy();
    });
    expect(
      screen.getByRole("heading", { level: 2, name: "Предстоящие бронирования" }),
    ).toBeTruthy();
    expect(api.listBookings).toHaveBeenCalledTimes(1);
  });

  it("показывает бронирования: время, тип встречи, гостя и тему разговора", async () => {
    api.listEventTypes.mockResolvedValue({ data: [] });
    api.listBookings.mockResolvedValue({
      data: [
        {
          id: "0b0b1f1e-1111-4111-8111-111111111111",
          eventTypeId: "3e6ac1b8-5f4c-4d1e-9a3f-2b5d1f0a9c88",
          eventTypeTitle: "Знакомство",
          start: "2026-12-08T06:00:00Z",
          end: "2026-12-08T07:00:00Z",
          guestName: "Илья",
          topic: "Обсуждение архитектуры ИИ-агента",
        },
        {
          id: "0b0b1f1e-2222-4222-8222-222222222222",
          eventTypeId: "6c1f2f42-9b3f-4f5e-a6b7-8c9d0e1f2a3b",
          eventTypeTitle: "Консультация",
          start: "2026-12-09T09:00:00Z",
          end: "2026-12-09T09:30:00Z",
          guestName: "Анна",
          topic: "",
        },
      ],
    });

    renderAdminPage();

    await waitFor(() => {
      expect(screen.getByText("08.12.2026, 09:00–10:00")).toBeTruthy();
    });
    expect(screen.getByText("Знакомство")).toBeTruthy();
    expect(screen.getByText("Илья")).toBeTruthy();
    expect(screen.getByText("Обсуждение архитектуры ИИ-агента")).toBeTruthy();
    expect(screen.getByText("09.12.2026, 12:00–12:30")).toBeTruthy();
    expect(screen.getByText("Консультация")).toBeTruthy();
    expect(screen.getByText("Анна")).toBeTruthy();

    const bookings = screen.getAllByRole("listitem");
    expect(bookings).toHaveLength(2);
    expect(bookings[0]?.textContent).toBe(
      "08.12.2026, 09:00–10:00ЗнакомствоИльяОбсуждение архитектуры ИИ-агента",
    );
    expect(bookings[1]?.textContent).toBe("09.12.2026, 12:00–12:30КонсультацияАнна");
  });
});

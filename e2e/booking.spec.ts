import { expect, test } from "@playwright/test";

import { createBooking, createEventType, listAvailabilities } from "./api";

// Сценарии работают против одного webServer с общим in-memory состоянием,
// поэтому порядок внутри файла фиксирован: happy path выполняется первым, на
// чистом старте сервера; следующие сценарии заводят собственные типы встреч и
// слоты, поэтому данные предыдущих им не мешают.

test("Гость записывается с темой: видит её в подтверждении, а владелец — в списке", async ({
  page,
}) => {
  const topic = "Обсуждение архитектуры ИИ-агента";
  const eventType = await createEventType({
    title: "Вводный звонок",
    description: "Знакомство и обсуждение задач",
    durationMinutes: 30,
  });

  await page.goto("/");

  await page.getByRole("link", { name: "Записаться на звонок" }).click();

  await expect(page).toHaveURL(/\/book$/);
  await page
    .getByRole("listitem")
    .filter({ has: page.getByRole("heading", { level: 2, name: eventType.title }) })
    .getByRole("button", { name: "Выбрать" })
    .click();

  // Календарь окна записи: первый свободный слот первого дня.
  const availabilities = page.getByRole("region", { name: "Свободные слоты" });
  await availabilities.getByRole("button").first().click();

  const bookingForm = page.getByRole("region", { name: "Бронирование" });
  await bookingForm.getByLabel("Имя").fill("Илья");
  await bookingForm.getByLabel("Тема разговора").fill(`  ${topic}  `);
  await bookingForm.getByRole("button", { name: "Забронировать" }).click();

  const confirmation = page.getByRole("region", { name: "Бронирование создано" });
  await expect(confirmation).toBeVisible();
  await expect(confirmation.getByText(eventType.title)).toBeVisible();
  await expect(confirmation.getByText(topic)).toBeVisible();

  await page.goto("/admin");
  const ownerBookings = page.getByRole("region", { name: "Предстоящие бронирования" });
  await expect(ownerBookings.getByText(topic)).toBeVisible();
  await expect(ownerBookings.getByText("Илья")).toBeVisible();
});

test("Гость видит сообщение о занятом слоте и не теряет имя и тему", async ({ page }) => {
  const topic = "Тема, которая не должна сохраниться";
  const eventType = await createEventType({
    title: "Консультация",
    description: "Разбор конкретной задачи",
    durationMinutes: 45,
  });

  // Гость открыл страницу записи и выбрал тип: список свободных слотов у него в руках.
  await page.goto("/book");
  await page
    .getByRole("listitem")
    .filter({ has: page.getByRole("heading", { level: 2, name: eventType.title }) })
    .getByRole("button", { name: "Выбрать" })
    .click();

  const availabilities = page.getByRole("region", { name: "Свободные слоты" });
  const firstSlotButton = availabilities.getByRole("button").first();

  // Первый слот в UI — первый слот ответа /api/availabilities: сервер отдаёт
  // дни и слоты по возрастанию, UI рендерит их в том же порядке.
  const days = await listAvailabilities(eventType.id);
  const occupiedSlot = days.at(0)?.slots.at(0);
  if (occupiedSlot === undefined) {
    throw new Error("В окне записи нет свободных слотов для захвата");
  }

  // Слот занимает другой клиент напрямую через API, минуя UI.
  await createBooking({
    eventTypeId: eventType.id,
    start: occupiedSlot.start,
    guestName: "Другой гость",
  });

  // Гость кликает уже загруженный слот и отправляет форму.
  await firstSlotButton.click();

  const bookingForm = page.getByRole("region", { name: "Бронирование" });
  await bookingForm.getByLabel("Имя").fill("Илья");
  await bookingForm.getByLabel("Тема разговора").fill(topic);
  await bookingForm.getByRole("button", { name: "Забронировать" }).click();

  await expect(page.getByRole("alert")).toHaveText("Это время уже занято, выберите другой слот");
  await expect(bookingForm.getByLabel("Имя")).toHaveValue("Илья");
  await expect(bookingForm.getByLabel("Тема разговора")).toHaveValue(topic);

  // Тема не привязалась к чужому слоту: в списке владельца её нет.
  await page.goto("/admin");
  await expect(page.getByText(topic)).toHaveCount(0);
});

test("Гость записывается без темы: подтверждение и список выглядят как раньше", async ({
  page,
}) => {
  const eventType = await createEventType({
    title: "Быстрая запись",
    description: "Короткий звонок без темы",
    durationMinutes: 30,
  });

  await page.goto("/book");
  await page
    .getByRole("listitem")
    .filter({ has: page.getByRole("heading", { level: 2, name: eventType.title }) })
    .getByRole("button", { name: "Выбрать" })
    .click();

  const availabilities = page.getByRole("region", { name: "Свободные слоты" });
  await availabilities.getByRole("button").first().click();

  const bookingForm = page.getByRole("region", { name: "Бронирование" });
  await bookingForm.getByLabel("Имя").fill("Гость без темы");
  await bookingForm.getByRole("button", { name: "Забронировать" }).click();

  const confirmation = page.getByRole("region", { name: "Бронирование создано" });
  await expect(confirmation).toBeVisible();
  // Подтверждение без темы заканчивается типом встречи, без лишнего текста темы.
  expect((await confirmation.textContent())?.endsWith(eventType.title)).toBe(true);

  await page.goto("/admin");
  const ownerBookings = page.getByRole("region", { name: "Предстоящие бронирования" });
  const bookingItem = ownerBookings.getByRole("listitem").filter({ hasText: "Гость без темы" });
  await expect(bookingItem).toBeVisible();
  // Элемент без темы заканчивается именем гостя, без лишнего текста темы.
  expect((await bookingItem.textContent())?.endsWith("Гость без темы")).toBe(true);
});

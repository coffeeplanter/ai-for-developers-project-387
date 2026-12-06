import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { App } from "./App";

describe("главная страница", () => {
  it("ведёт гостя на страницу записи", () => {
    render(<App />);

    expect(screen.getByRole("heading", { level: 1, name: "Календарь звонков" })).toBeTruthy();

    const bookingLink = screen.getByRole("link", { name: "Записаться на звонок" });
    expect(bookingLink.getAttribute("href")).toBe("/book");

    fireEvent.click(bookingLink);

    expect(screen.getByRole("heading", { level: 1, name: "Запись на звонок" })).toBeTruthy();
  });
});

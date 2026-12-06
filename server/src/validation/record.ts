/**
 * Сужает unknown до Record<string, unknown>: JSON-объект (не массив и не null),
 * иначе undefined. Общая проверка формы тела запроса.
 */
export function asRecord(value: unknown): Record<string, unknown> | undefined {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;
}

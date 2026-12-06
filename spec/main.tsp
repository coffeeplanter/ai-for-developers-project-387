import "@typespec/http";

using TypeSpec.Http;

@service(#{ title: "Календарь звонков" })
namespace CallCalendar;

/**
 * Тип встречи — формат звонка, который публикует Владелец.
 */
model EventType {
  /**
   * Идентификатор типа встречи; генерируется сервером.
   */
  @format("uuid")
  @visibility(Lifecycle.Read)
  id: string;

  /**
   * Название типа встречи.
   */
  title: string;

  /**
   * Описание типа встречи; может быть пустым.
   */
  description: string;

  /**
   * Длительность встречи в минутах.
   */
  durationMinutes: int32;
}

/**
 * Данные для создания типа встречи; идентификатор назначает сервер.
 */
model CreateEventTypeRequest {
  /**
   * Название типа встречи: от 1 до 200 символов после обрезки пробелов.
   */
  title: string;

  /**
   * Описание типа встречи: можно опустить, пустая строка допустима.
   */
  description?: string;

  /**
   * Длительность встречи в минутах: целое число от 15 до 540.
   */
  durationMinutes: int32;
}

/**
 * Тело любой ошибки API: человекочитаемое сообщение.
 */
model ApiError {
  /**
   * Человекочитаемое описание ошибки.
   */
  message: string;
}

/**
 * Успешное создание: 201 с созданным типом встречи.
 */
model CreatedEventType {
  @statusCode
  statusCode: 201;

  @body
  body: EventType;
}

/**
 * Нарушены правила полей запроса: 400 с сообщением об ошибке.
 */
@error
model BadRequest {
  @statusCode
  statusCode: 400;

  @body
  body: ApiError;
}

/**
 * Возвращает список типов встреч; на чистом состоянии — пустой массив.
 */
@route("/api/event-types")
@get
op listEventTypes(): EventType[];

/**
 * Создаёт тип встречи и возвращает созданную сущность с серверным идентификатором.
 */
@route("/api/event-types")
@post
op createEventType(@body body: CreateEventTypeRequest): CreatedEventType | BadRequest;

/**
 * Свободный слот: интервал рабочего дня, на который Гость может записаться.
 */
model Slot {
  /**
   * Начало слота: UTC, ISO 8601 без миллисекунд (09:00 Europe/Moscow = 06:00Z).
   */
  start: utcDateTime;

  /**
   * Конец слота: UTC, ISO 8601 без миллисекунд.
   */
  end: utcDateTime;
}

/**
 * День окна записи и его свободные слоты.
 */
model AvailabilityDay {
  /**
   * Календарная дата в Europe/Moscow, формат YYYY-MM-DD.
   */
  @format("date")
  date: string;

  /**
   * Свободные слоты дня: старты от начала рабочих часов с шагом длительности
   * выбранного типа встречи; слот целиком помещается в рабочие часы.
   */
  slots: Slot[];
}

/**
 * Тип встречи не найден: 404 с сообщением об ошибке.
 */
@error
model NotFound {
  @statusCode
  statusCode: 404;

  @body
  body: ApiError;
}

/**
 * Возвращает свободные слоты на окно записи: 14 календарных дней, начиная
 * с завтрашнего, по рабочим часам 09:00–18:00 Europe/Moscow. Дни без
 * свободных слотов в ответ не включаются.
 */
@route("/api/availabilities")
@get
op listAvailabilities(
  @doc("Идентификатор выбранного типа встречи; несуществующий — 404.")
  @format("uuid")
  @query
  eventTypeId: string
): AvailabilityDay[] | NotFound;

/**
 * Бронирование: занятый Гостем слот с выбранным типом встречи. Интервалы
 * двух бронирований не пересекаются, даже для разных типов встреч.
 */
model Booking {
  /**
   * Идентификатор бронирования; генерируется сервером.
   */
  @format("uuid")
  @visibility(Lifecycle.Read)
  id: string;

  /**
   * Идентификатор типа встречи, на который записался Гость.
   */
  @format("uuid")
  eventTypeId: string;

  /**
   * Начало бронирования: UTC, ISO 8601 без миллисекунд (09:00 Europe/Moscow
   * = 06:00Z).
   */
  start: utcDateTime;

  /**
   * Конец бронирования: UTC, ISO 8601 без миллисекунд; начало плюс
   * длительность типа встречи.
   */
  end: utcDateTime;

  /**
   * Имя Гостя.
   */
  guestName: string;

  /**
   * Тема разговора — атрибут конкретной брони; пустая строка, если тема не
   * задана.
   */
  topic: string;
}

/**
 * Бронирование в списке владельца: данные Booking плюс денормализованный
 * заголовок типа встречи, чтобы список можно было показать одним запросом.
 */
model BookingListItem {
  /**
   * Идентификатор бронирования; генерируется сервером.
   */
  @format("uuid")
  @visibility(Lifecycle.Read)
  id: string;

  /**
   * Идентификатор типа встречи, на который записался Гость.
   */
  @format("uuid")
  eventTypeId: string;

  /**
   * Название типа встречи; денормализованная копия его title.
   */
  eventTypeTitle: string;

  /**
   * Начало бронирования: UTC, ISO 8601 без миллисекунд (09:00 Europe/Moscow
   * = 06:00Z).
   */
  start: utcDateTime;

  /**
   * Конец бронирования: UTC, ISO 8601 без миллисекунд; начало плюс
   * длительность типа встречи.
   */
  end: utcDateTime;

  /**
   * Имя Гостя.
   */
  guestName: string;

  /**
   * Тема разговора; денормализованная копия темы брони, пустая строка, если
   * тема не задана.
   */
  topic: string;
}

/**
 * Данные для создания бронирования; идентификатор и конец интервала
 * назначает сервер.
 */
model CreateBookingRequest {
  /**
   * Идентификатор выбранного типа встречи; несуществующий — 404.
   */
  @format("uuid")
  eventTypeId: string;

  /**
   * Начало бронируемого слота: UTC, ISO 8601 без миллисекунд (09:00
   * Europe/Moscow = 06:00Z).
   */
  start: utcDateTime;

  /**
   * Имя Гостя: от 1 до 100 символов после обрезки пробелов.
   */
  guestName: string;

  /**
   * Тема разговора: опциональный однострочный текст от 0 до 200 символов
   * после обрезки пробелов; отсутствие или пустая строка означают «без темы».
   */
  topic?: string;
}

/**
 * Успешное создание: 201 с созданным бронированием.
 */
model CreatedBooking {
  @statusCode
  statusCode: 201;

  @body
  body: Booking;
}

/**
 * Выбранное время уже занято другим бронированием: 409 с сообщением об ошибке.
 */
@error
model Conflict {
  @statusCode
  statusCode: 409;

  @body
  body: ApiError;
}

/**
 * Создаёт бронирование на слот выбранного типа встречи: слот должен быть
 * из календаря доступных слотов этого типа, а интервал не должен
 * пересекаться с существующими бронированиями.
 */
@route("/api/bookings")
@post
op createBooking(@body body: CreateBookingRequest): CreatedBooking | BadRequest | NotFound | Conflict;

/**
 * Возвращает все бронирования одним списком, отсортированным по началу
 * по возрастанию; заголовок типа встречи денормализован в каждый элемент.
 * Брони не фильтруются по времени: окно записи начинается с завтрашнего
 * дня, поэтому все существующие брони предстоящие.
 */
@route("/api/bookings")
@get
op listBookings(): BookingListItem[];

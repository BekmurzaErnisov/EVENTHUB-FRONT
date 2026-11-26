import { apiRequest, fetchWithAuth, readErrorMessage } from "./apiClient";
import type { Category, EventItem, EventPayload, EventsQuery } from "../types/event";

// Все запросы, связанные с мероприятиями.
// Страницы не вызывают fetch сами — только методы этого сервиса.
// Токен, обновление токена и разбор ошибок делает apiClient,
// поэтому здесь каждый метод занимает несколько строк.
export const eventService = {
  async getEvents(query: EventsQuery): Promise<{ events: EventItem[]; hasMore: boolean }> {
    const params = new URLSearchParams({
      page: String(query.page),
      limit: String(query.limit),
      sort: query.sort,
    });
    if (query.search) params.set("search", query.search);
    if (query.categoryId) params.set("categoryId", query.categoryId);

    // Здесь нужен сам Response: признак "есть ещё" бэкенд отдаёт в заголовке X-Has-More
    const response = await fetchWithAuth(`/events?${params.toString()}`);
    if (!response.ok) {
      throw new Error(await readErrorMessage(response, "Не удалось загрузить мероприятия"));
    }
    const events = await response.json();
    return {
      events: Array.isArray(events) ? events : [],
      hasMore: response.headers.get("X-Has-More") === "true",
    };
  },

  getCategories(): Promise<Category[]> {
    return apiRequest<Category[]>("/categories", {}, "Не удалось загрузить категории");
  },

  getEventById(id: string): Promise<EventItem> {
    return apiRequest<EventItem>(`/events/${id}`, {}, "Не удалось загрузить мероприятие");
  },

  async uploadImage(file: File): Promise<string> {
    const formData = new FormData();
    formData.append("file", file);

    const data = await apiRequest<{ imageUrl?: string }>(
      "/events/upload",
      { method: "POST", body: formData },
      "Не удалось загрузить изображение",
    );
    if (!data?.imageUrl) {
      throw new Error("Сервер не вернул адрес изображения");
    }
    return data.imageUrl;
  },

  createEvent(payload: EventPayload): Promise<EventItem> {
    return apiRequest<EventItem>(
      "/events",
      { method: "POST", body: JSON.stringify(payload) },
      "Ошибка при создании мероприятия",
    );
  },

  updateEvent(id: string, payload: Partial<EventPayload>): Promise<EventItem> {
    return apiRequest<EventItem>(
      `/events/${id}`,
      { method: "PATCH", body: JSON.stringify(payload) },
      "Ошибка при обновлении мероприятия",
    );
  },

  deleteEvent(id: string): Promise<void> {
    return apiRequest<void>(`/events/${id}`, { method: "DELETE" }, "Ошибка при удалении");
  },

  getMyEvents(): Promise<EventItem[]> {
    return apiRequest<EventItem[]>("/events/my", {}, "Ошибка загрузки ваших мероприятий");
  },

  getMyRegistrations(): Promise<EventItem[]> {
    return apiRequest<EventItem[]>(
      "/events/my/registrations",
      {},
      "Ошибка загрузки ваших регистраций",
    );
  },

  register(id: string): Promise<void> {
    return apiRequest<void>(
      `/events/${id}/register`,
      { method: "POST" },
      "Не удалось записаться на мероприятие",
    );
  },

  unregister(id: string): Promise<void> {
    return apiRequest<void>(
      `/events/${id}/register`,
      { method: "DELETE" },
      "Не удалось отменить запись",
    );
  },
};

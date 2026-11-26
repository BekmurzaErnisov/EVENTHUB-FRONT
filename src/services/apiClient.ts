import { API_URL } from "../config/api";
import { STORAGE_KEYS } from "../config/storage";

// Единственное место, где очищается сессия.
// Раньше то же самое было написано в трёх файлах.
export const clearSession = () => {
  localStorage.removeItem(STORAGE_KEYS.accessToken);
  localStorage.removeItem(STORAGE_KEYS.refreshToken);
  localStorage.removeItem(STORAGE_KEYS.user);
  // AuthContext слушает это событие и сбрасывает user в null
  window.dispatchEvent(new Event("auth:logout"));
};

const handleLogout = (redirect: boolean) => {
  clearSession();
  if (redirect) {
    window.location.href = "/login";
  }
};

const buildHeaders = (options: RequestInit, accessToken: string | null) => {
  const headers: Record<string, string> = {
    // Для FormData браузер сам ставит Content-Type с boundary
    ...(options.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
    ...((options.headers as Record<string, string>) || {}),
  };
  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }
  return headers;
};

const refreshAccessToken = async (): Promise<string | null> => {
  const refreshToken = localStorage.getItem(STORAGE_KEYS.refreshToken);
  if (!refreshToken) return null;

  try {
    const response = await fetch(`${API_URL}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
    });
    if (!response.ok) return null;

    const data = await response.json();
    localStorage.setItem(STORAGE_KEYS.accessToken, data.access_token);
    if (data.refresh_token) {
      localStorage.setItem(STORAGE_KEYS.refreshToken, data.refresh_token);
    }
    return data.access_token;
  } catch {
    return null;
  }
};

// Если несколько запросов одновременно получили 401, обновляем токен ОДИН раз,
// а остальные ждут тот же промис. Иначе второй запрос отправит уже использованный
// refresh-токен, бэкенд его отклонит (403), и пользователя выкинет из аккаунта.
let refreshPromise: Promise<string | null> | null = null;

const refreshAccessTokenOnce = (): Promise<string | null> => {
  if (!refreshPromise) {
    refreshPromise = refreshAccessToken().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
};

// fetch + токен + автоматическое обновление токена при 401.
// Работает и для публичных запросов: если токена нет, заголовок просто не ставится.
export const fetchWithAuth = async (
  endpoint: string,
  options: RequestInit = {},
  redirectOnFail = true,
): Promise<Response> => {
  const accessToken = localStorage.getItem(STORAGE_KEYS.accessToken);
  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: buildHeaders(options, accessToken),
  });

  // 401 без токена — это обычная ошибка (например, неверный пароль), ничего не обновляем
  if (response.status !== 401 || !accessToken) {
    return response;
  }

  const newToken = await refreshAccessTokenOnce();
  if (!newToken) {
    handleLogout(redirectOnFail);
    return response;
  }

  // Повторяем исходный запрос уже с новым токеном
  return fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: buildHeaders(options, newToken),
  });
};

// Достаёт сообщение об ошибке из ответа NestJS (message может быть массивом)
export const readErrorMessage = async (response: Response, fallback: string) => {
  const data = await response.json().catch(() => null);
  const message = data?.message;
  if (Array.isArray(message)) return message.join(", ");
  if (typeof message === "string" && message) return message;
  return fallback;
};

// Обёртка для большинства запросов: при ошибке бросает Error с текстом от бэкенда,
// при успехе возвращает JSON (или null, если тело пустое, например у 204).
export const apiRequest = async <T>(
  endpoint: string,
  options: RequestInit = {},
  errorMessage = "Ошибка запроса",
): Promise<T> => {
  const response = await fetchWithAuth(endpoint, options);
  if (!response.ok) {
    throw new Error(await readErrorMessage(response, errorMessage));
  }
  const text = await response.text();
  return (text ? JSON.parse(text) : null) as T;
};

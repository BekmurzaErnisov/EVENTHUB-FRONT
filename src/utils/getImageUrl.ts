import { API_URL } from "../config/api";

// Бэкенд хранит путь вида "/uploads/file.png", а браузеру нужен полный адрес.
// Внешние ссылки (http/https), base64 (data:) и превью файла (blob:) не трогаем.
export function getImageUrl(url?: string | null): string | null {
  if (!url) return null;
  if (/^(https?:|data:|blob:)/.test(url)) return url;
  return `${API_URL}${url.startsWith("/") ? "" : "/"}${url}`;
}

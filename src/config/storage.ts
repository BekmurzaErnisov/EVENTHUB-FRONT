// Все ключи localStorage в одном месте.
// Раньше строка "userToken" была написана руками в 11 местах —
// одна опечатка ломала бы авторизацию, и её было бы трудно найти.
export const STORAGE_KEYS = {
  accessToken: "userToken",
  refreshToken: "refreshToken",
  user: "userData",
} as const;

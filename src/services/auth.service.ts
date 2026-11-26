import { apiRequest } from "./apiClient";
import type { User } from "../context/authContext";

export interface LoginDto {
  email: string;
  password: string;
}

export interface RegisterDto {
  name: string;
  email: string;
  password: string;
}

export interface AuthResponse {
  access_token?: string;
  refresh_token?: string;
  user?: User;
}

// Запросы авторизации и профиля.
// Сохранением токенов занимается только AuthContext (функция login),
// поэтому здесь методы просто отправляют запрос и возвращают ответ.
export const authService = {
  login(credentials: LoginDto): Promise<AuthResponse> {
    return apiRequest<AuthResponse>(
      "/auth/login",
      { method: "POST", body: JSON.stringify(credentials) },
      "Неверный email или пароль",
    );
  },

  register(credentials: RegisterDto): Promise<AuthResponse> {
    return apiRequest<AuthResponse>(
      "/users/register",
      { method: "POST", body: JSON.stringify(credentials) },
      "Не удалось зарегистрироваться",
    );
  },

  logout(): Promise<void> {
    return apiRequest<void>("/auth/logout", { method: "POST" }, "Ошибка выхода");
  },

  getProfile(): Promise<User> {
    return apiRequest<User>("/users/me", {}, "Профиль недоступен");
  },

  updateProfile(data: { name: string; email: string }): Promise<User> {
    return apiRequest<User>(
      "/users/me",
      { method: "PATCH", body: JSON.stringify(data) },
      "Ошибка обновления профиля",
    );
  },

  changePassword(dto: { oldPassword: string; newPassword: string }): Promise<void> {
    return apiRequest<void>(
      "/users/me/password",
      { method: "PATCH", body: JSON.stringify(dto) },
      "Ошибка смены пароля",
    );
  },

  uploadAvatar(file: File): Promise<User> {
    const formData = new FormData();
    formData.append("file", file);
    return apiRequest<User>(
      "/users/avatar",
      { method: "POST", body: formData },
      "Ошибка загрузки аватара",
    );
  },

  deleteAvatar(): Promise<void> {
    return apiRequest<void>("/users/avatar", { method: "DELETE" }, "Ошибка при удалении аватара");
  },

  deleteAccount(): Promise<void> {
    return apiRequest<void>("/users/me", { method: "DELETE" }, "Не удалось удалить аккаунт");
  },
};

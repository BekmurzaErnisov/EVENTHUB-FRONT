import React, { useEffect, useState } from "react";
import { AuthContext, type User } from "./authContext";
import { authService } from "../services/auth.service";
import { clearSession } from "../services/apiClient";
import { STORAGE_KEYS } from "../config/storage";

const readSavedUser = (): User | null => {
  const savedUser = localStorage.getItem(STORAGE_KEYS.user);
  return savedUser ? (JSON.parse(savedUser) as User) : null;
};

const hasToken = () => Boolean(localStorage.getItem(STORAGE_KEYS.accessToken));

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(readSavedUser);
  const [isAuthenticated, setIsAuthenticated] = useState(hasToken);
  // Если токен есть, сначала проверяем его запросом /users/me — до этого показываем загрузку
  const [loading, setLoading] = useState(hasToken);

  // clearSession() из apiClient шлёт событие auth:logout — сбрасываем состояние React
  useEffect(() => {
    const handleAuthLogout = () => {
      setUser(null);
      setIsAuthenticated(false);
      setLoading(false);
    };
    window.addEventListener("auth:logout", handleAuthLogout);
    return () => window.removeEventListener("auth:logout", handleAuthLogout);
  }, []);

  useEffect(() => {
    // Без токена проверять нечего: loading уже false из начального состояния
    if (!hasToken()) return;

    let cancelled = false;
    authService
      .getProfile()
      .then((profile) => {
        if (cancelled) return;
        const nextUser: User = {
          id: profile.id,
          name: profile.name,
          email: profile.email,
          avatarUrl: profile.avatarUrl,
        };
        localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(nextUser));
        setUser(nextUser);
        setIsAuthenticated(true);
      })
      .catch(() => {
        if (!cancelled) clearSession();
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const login = (token: string, refreshToken: string | undefined, userData: User) => {
    localStorage.setItem(STORAGE_KEYS.accessToken, token);
    if (refreshToken) {
      localStorage.setItem(STORAGE_KEYS.refreshToken, refreshToken);
    }
    localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(userData));
    setUser(userData);
    setIsAuthenticated(true);
  };

  // Обновить данные профиля без повторного входа (после сохранения настроек)
  const updateUser = (userData: User) => {
    localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(userData));
    setUser(userData);
  };

  const logout = () => {
    // Сообщаем бэкенду, чтобы он отозвал refresh-токен; ошибку игнорируем —
    // локально выходим в любом случае
    authService.logout().catch(() => undefined);
    clearSession();
  };

  const deleteAccount = async () => {
    await authService.deleteAccount();
    clearSession();
  };

  return (
    <AuthContext.Provider
      value={{ isAuthenticated, user, loading, login, updateUser, logout, deleteAccount }}
    >
      {children}
    </AuthContext.Provider>
  );
};

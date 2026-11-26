import { createContext } from "react";

// Контекст и типы лежат отдельно от компонента AuthProvider:
// Vite Fast Refresh (горячая перезагрузка) работает, только когда
// файл с компонентом экспортирует одни компоненты.

export interface User {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string | null;
}

export interface AuthContextType {
  isAuthenticated: boolean;
  user: User | null;
  loading: boolean;
  login: (token: string, refreshToken: string | undefined, userData: User) => void;
  updateUser: (userData: User) => void;
  logout: () => void;
  deleteAccount: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

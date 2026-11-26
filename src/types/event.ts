// Типы мероприятий и категорий. Раньше EventItem и Category
// объявлялись заново в нескольких страницах и немного отличались.

export interface Category {
  id: number;
  name: string;
}

export interface EventItem {
  id: string;
  title: string;
  description: string;
  date: string;
  location: string;
  price?: number | null;
  capacity?: number | null;
  registeredCount?: number | null;
  availableSeats?: number | null;
  imageUrl?: string | null;
  category?: Category | null;
  organizer?: { id: string; name: string; avatarUrl?: string | null } | null;
  isJoined?: boolean;
}

// То, что отправляем на бэкенд при создании/редактировании
export interface EventPayload {
  title: string;
  description: string;
  date: string;
  location: string;
  price: number;
  capacity: number;
  categoryId?: number;
  imageUrl?: string;
}

export interface EventsQuery {
  page: number;
  limit: number;
  sort: string;
  search?: string;
  categoryId?: string;
}

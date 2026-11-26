import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import {
  CalendarDays,
  CircleDollarSign,
  MapPin,
  ShieldCheck,
  UserRound,
  UsersRound,
  Ticket,
} from "lucide-react";
import styles from "./DetailPage.module.css";
import { eventService } from "../services/event.service";
import { useAuth } from "../context/useAuth";
import { formatDate } from "../utils/formatDate";
import { getImageUrl } from "../utils/getImageUrl";
import type { EventItem } from "../types/event";

function DetailPage() {
  const { id } = useParams();
  const { isAuthenticated } = useAuth();
  const [event, setEvent] = useState<EventItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState("");

  // Записан ли пользователь — бэкенд присылает это в поле isJoined,
  // поэтому отдельное состояние не нужно
  const isRegistered = Boolean(event?.isJoined);

  // Перезагружаем мероприятие после записи/отмены, чтобы обновилось число свободных мест
  const reloadEvent = async () => {
    if (!id) return;
    setEvent(await eventService.getEventById(id));
  };

  useEffect(() => {
    if (!id) return;
    // setState вызываем в .then/.catch — когда ответ пришёл, а не сразу в теле эффекта
    eventService
      .getEventById(id)
      .then(setEvent)
      .catch((requestError) =>
        setError(requestError instanceof Error ? requestError.message : "Ошибка загрузки"),
      )
      .finally(() => setLoading(false));
  }, [id]);

  const handleRegister = async () => {
    if (!id) return;
    if (!isAuthenticated) {
      setError("Нужно войти в аккаунт, чтобы записаться на мероприятие");
      return;
    }

    try {
      setError("");
      setActionLoading(true);
      await eventService.register(id);
      await reloadEvent();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Ошибка записи");
    } finally {
      setActionLoading(false);
    }
  };

  const handleUnregister = async () => {
    if (!id) return;

    try {
      setError("");
      setActionLoading(true);
      await eventService.unregister(id);
      await reloadEvent();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Ошибка отмены записи");
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) return <div>Загрузка мероприятия...</div>;
  if (error && !event) return <div>{error}</div>;
  if (!event) return <div>Мероприятие не найдено</div>;

  const imageSrc = getImageUrl(event.imageUrl);

  // Вычисление оставшихся мест
  const getSeatsDisplay = () => {
    if (event.availableSeats !== undefined && event.availableSeats !== null) {
      if (event.availableSeats <= 0) return "Мест нет";
      return `Осталось мест: ${event.availableSeats}`;
    }
    if (event.capacity && event.registeredCount != null) {
      const remainingSeats = Math.max(0, event.capacity - event.registeredCount);
      return remainingSeats > 0 ? `Осталось мест: ${remainingSeats}` : "Мест нет";
    }
    return `Мест всего: ${event.capacity}`;
  };

  // Считаем один раз, а не вызываем функцию три раза в разметке
  const seatsText = getSeatsDisplay();
  const isSoldOut = seatsText === "Мест нет";

  return (
    <div className={styles.eventPage}>
      <div className={styles.mainContent}>
        {imageSrc ? (
          <img
            src={imageSrc}
            alt={event.title}
            className={styles.bannerImage}
          />
        ) : (
          <div className={styles.bannerPlaceholder}>
            <Ticket size={48} className={styles.placeholderIcon} />
            <span>EventHub</span>
          </div>
        )}
        <div className={styles.descriptionBlock}>
          <h2>О мероприятии</h2>
          <p>{event.description}</p>
        </div>
      </div>

      <div className={styles.eventDetails}>
        <span className={styles.eventDetailsDesc}>
          {event.category?.name || "Мероприятие"}
        </span>
        <h1>{event.title}</h1>
        <div>
          <CalendarDays className={styles.detailIcon} size={20} />
          <p>{formatDate(event.date)}</p>
        </div>
        <div>
          <MapPin className={styles.detailIcon} size={20} />
          <div className={styles.addressContent}>
            <span>{event.location}</span>
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(event.location)}`}
              target="_blank"
              rel="noreferrer"
            >
              Показать на карте
            </a>
          </div>
        </div>
        <div>
          <CircleDollarSign className={styles.detailIcon} size={20} />
          <span>
            {Number(event.price) > 0
              ? <>{`от ${new Intl.NumberFormat('ru-RU').format(Number(event.price))} `}<span className={styles.currencyBadge}>сом</span></>
              : 'Бесплатно'}
          </span>
        </div>
        <div>
          <UsersRound className={styles.detailIcon} size={20} />
          <span>{seatsText}</span>
        </div>
        <div>
          <UserRound className={styles.detailIcon} size={20} />
          <span>{event.organizer?.name || "Организатор"}</span>
        </div>

        {isRegistered ? (
          <button
            onClick={handleUnregister}
            disabled={actionLoading}
            className={styles.leaveButton}
          >
            {actionLoading ? "Отмена..." : "Отменить запись"}
          </button>
        ) : (
          <button
            onClick={handleRegister}
            disabled={actionLoading || isSoldOut}
            className={styles.joinButton}
          >
            {actionLoading ? "Запись..." : isSoldOut ? "Мест нет" : "Записаться"}
          </button>
        )}

        {error && <p className={styles.errorMessage}>{error}</p>}

        <div className={styles.protectionNotice}>
          <ShieldCheck className={styles.detailIcon} size={20} />
          <span>
            Ваши данные защищены. Запись поможет организатору подготовить
            мероприятие.
          </span>
        </div>
      </div>
    </div>
  );
}

export default DetailPage;
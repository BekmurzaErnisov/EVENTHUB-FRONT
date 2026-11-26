import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CalendarDays, MapPin, Edit2, Trash2, LogOut } from "lucide-react";
import { eventService } from "../services/event.service";
import { getImageUrl } from "../utils/getImageUrl";
import type { EventItem } from "../types/event";
import styles from "./MyEventsPage.module.css";

// Страница доступна только через ProtectedRoute, поэтому пользователь здесь всегда залогинен
function MyEventsPage() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<"created" | "joined">("created");
  const [createdEvents, setCreatedEvents] = useState<EventItem[]>([]);
  const [joinedEvents, setJoinedEvents] = useState<EventItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    // Два независимых запроса параллельно; allSettled — чтобы ошибка одного
    // не скрыла результат другого
    Promise.allSettled([eventService.getMyEvents(), eventService.getMyRegistrations()])
      .then(([createdRes, joinedRes]) => {
        if (createdRes.status === "fulfilled") setCreatedEvents(createdRes.value);
        if (joinedRes.status === "fulfilled") setJoinedEvents(joinedRes.value);

        if (createdRes.status === "rejected" && joinedRes.status === "rejected") {
          const reason = createdRes.reason;
          setError(reason instanceof Error ? reason.message : "Ошибка загрузки данных");
        }
      })
      .finally(() => setIsLoading(false));
  }, []);

  const handleDeleteCreated = async (id: string) => {
    if (!window.confirm("Вы уверены, что хотите удалить это мероприятие?")) return;

    try {
      await eventService.deleteEvent(id);
      setCreatedEvents((events) => events.filter((event) => event.id !== id));
    } catch (requestError) {
      setError(
        requestError instanceof Error ? requestError.message : "Не удалось удалить мероприятие",
      );
    }
  };

  const handleCancelJoined = async (id: string) => {
    try {
      await eventService.unregister(id);
      setJoinedEvents((events) => events.filter((event) => event.id !== id));
    } catch (requestError) {
      setError(
        requestError instanceof Error ? requestError.message : "Не удалось отменить запись",
      );
    }
  };

  if (isLoading)
    return (
      <div className={styles.container}>
        <p>Загрузка...</p>
      </div>
    );

  if (error && !createdEvents.length && !joinedEvents.length) {
    return (
      <div className={styles.container}>
        <div className={styles.emptyState}>
          <p>{error}</p>
        </div>
      </div>
    );
  }

  const currentEvents = activeTab === "created" ? createdEvents : joinedEvents;

  return (
    <main className={styles.container}>
      <header className={styles.header}>
        <h1 className={styles.title}>Мои мероприятия</h1>
        <p className={styles.subtitle}>Управляйте созданными событиями и своими записями</p>
      </header>

      <div className={styles.tabsContainer}>
        <button
          className={`${styles.tabButton} ${activeTab === "created" ? styles.activeTab : ""}`}
          onClick={() => setActiveTab("created")}
        >
          Созданные мной ({createdEvents.length})
        </button>
        <button
          className={`${styles.tabButton} ${activeTab === "joined" ? styles.activeTab : ""}`}
          onClick={() => setActiveTab("joined")}
        >
          Я записан ({joinedEvents.length})
        </button>
      </div>

      {error && <p>{error}</p>}

      {!currentEvents.length ? (
        <div className={styles.emptyState}>
          <p>
            {activeTab === "created"
              ? "Вы ещё не создали ни одного мероприятия."
              : "Вы пока не записаны ни на одно мероприятие."}
          </p>
          {activeTab === "created" && (
            <button className={styles.createBtn} onClick={() => navigate("/create-event")}>
              Создать мероприятие
            </button>
          )}
        </div>
      ) : (
        <div className={styles.grid}>
          {currentEvents.map((event) => {
            const imageSrc = getImageUrl(event.imageUrl);
            return (
              <article key={event.id} className={styles.card}>
                <div className={styles.imageWrapper}>
                  {imageSrc ? (
                    <img src={imageSrc} alt={event.title} className={styles.image} />
                  ) : (
                    <div className={styles.placeholderImage}>Нет обложки</div>
                  )}
                  <span className={styles.categoryBadge}>
                    {event.category?.name || "Мероприятие"}
                  </span>
                </div>
                <div className={styles.cardBody}>
                  <h2 className={styles.eventTitle}>{event.title}</h2>
                  <div className={styles.infoRow}>
                    <CalendarDays size={16} className={styles.icon} />
                    <span>{new Date(event.date).toLocaleString("ru-RU")}</span>
                  </div>
                  <div className={styles.infoRow}>
                    <MapPin size={16} className={styles.icon} />
                    <span className={styles.locationText}>{event.location}</span>
                  </div>
                  <div className={styles.priceRow}>
                    <span className={styles.price}>
                      {event.price ? (
                        <>
                          {new Intl.NumberFormat("ru-RU").format(event.price)}{" "}
                          <span className={styles.currencyBadge}>сом</span>
                        </>
                      ) : (
                        "Бесплатно"
                      )}
                    </span>
                  </div>
                  <div className={styles.actions}>
                    {activeTab === "created" ? (
                      <>
                        <button
                          className={styles.editBtn}
                          onClick={() => navigate(`/events/${event.id}/edit`)}
                        >
                          <Edit2 size={16} />
                          Редактировать
                        </button>
                        <button
                          className={styles.deleteBtn}
                          onClick={() => handleDeleteCreated(event.id)}
                          aria-label="Удалить мероприятие"
                        >
                          <Trash2 size={16} />
                        </button>
                      </>
                    ) : (
                      <button
                        className={styles.cancelBtn}
                        onClick={() => handleCancelJoined(event.id)}
                      >
                        <LogOut size={16} />
                        Отменить запись
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}

export default MyEventsPage;

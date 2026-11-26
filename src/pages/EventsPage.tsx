import styles from './EventsPage.module.css';
import { CalendarDays, MapPin, Search, CircleDollarSign, UserCheck } from 'lucide-react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { eventService } from '../services/event.service';
import { getImageUrl } from '../utils/getImageUrl';
import type { Category, EventItem, EventsQuery } from '../types/event';

const PAGE_SIZE = 12;

function EventsPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [sort, setSort] = useState('nearest');
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState('');

  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  // Строка поиска живёт только в URL (?search=...). Раньше она хранилась ещё и в useState
  // и синхронизировалась эффектом — два источника правды для одного значения.
  // Теперь поиск из шапки сайта и поле на этой странице всегда совпадают.
  const search = searchParams.get('search') || '';
  const setSearch = (value: string) => {
    setSearchParams(value ? { search: value } : {}, { replace: true });
  };

  // Параметры запроса собираются в одном месте — раньше этот код был скопирован дважды
  const buildQuery = (pageNumber: number): EventsQuery => ({
    page: pageNumber,
    limit: PAGE_SIZE,
    sort,
    search: search.trim() || undefined,
    categoryId: selectedCategory !== 'all' ? selectedCategory : undefined,
  });

  useEffect(() => {
    const loadEvents = async () => {
      try {
        setLoading(true);
        setError('');
        const result = await eventService.getEvents(buildQuery(1));
        setEvents(result.events);
        setHasMore(result.hasMore);
        setPage(1);
      } catch (requestError) {
        setError(requestError instanceof Error ? requestError.message : 'Ошибка загрузки');
      } finally {
        setLoading(false);
      }
    };

    // Debounce: пока пользователь печатает, ждём 300 мс и не шлём запрос на каждую букву
    const timer = window.setTimeout(loadEvents, search ? 300 : 0);
    return () => window.clearTimeout(timer);
    // buildQuery зависит ровно от search/selectedCategory/sort;
    // location.key — чтобы повторный клик по «Афише» обновлял список
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, selectedCategory, sort, location.key]);

  const loadMore = async () => {
    if (loadingMore || !hasMore) return;

    try {
      setLoadingMore(true);
      const result = await eventService.getEvents(buildQuery(page + 1));
      setEvents((currentEvents) => [...currentEvents, ...result.events]);
      setHasMore(result.hasMore);
      setPage((currentPage) => currentPage + 1);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Ошибка загрузки');
    } finally {
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    eventService
      .getCategories()
      .then(setCategories)
      .catch(() => setCategories([]));
  }, []);

  const showAll = () => {
    setSelectedCategory('all');
    setSort('nearest');
    navigate('/events');
  };

  const emptyMessage = search.trim() || selectedCategory !== 'all'
    ? 'По вашему запросу ничего не найдено.'
    : 'Мероприятий пока нет.';

  const formatPrice = (price?: number | string | null) => {
    const numericPrice = Number(price);
    if (!Number.isFinite(numericPrice) || numericPrice <= 0) return 'Бесплатно';
    return (
      <>
        от {new Intl.NumberFormat('ru-RU').format(numericPrice)}{' '}
        <span className={styles.currencyBadge}>сом</span>
      </>
    );
  };

  const getSeatsText = (event: EventItem) => {
    if (event.availableSeats !== undefined && event.availableSeats !== null) {
      if (event.availableSeats <= 0) return 'Мест нет';
      return `Осталось ${event.availableSeats} мест`;
    }
    if (event.capacity !== undefined && event.capacity !== null) {
      const registered = event.registeredCount || 0;
      const left = Math.max(0, event.capacity - registered);
      if (left <= 0) return 'Мест нет';
      return `Осталось ${left} мест`;
    }
    return 'Места есть';
  };

  return (
    <main className={styles.page}>
      <section className={styles.hero}>
        <h1>Афиша мероприятий</h1>
        <p>Открывайте интересные события рядом с вами</p>

        <div className={styles.filters}>
          <label className={styles.searchField}>
            <Search className={styles.searchIcon} aria-hidden="true" />
            <input
              type="search"
              placeholder="Поиск мероприятий по названию..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </label>
          <select
            value={selectedCategory}
            onChange={(event) => setSelectedCategory(event.target.value)}
            aria-label="Категория мероприятия"
          >
            <option value="all">Все категории</option>
            {categories.map((category) => (
              <option value={String(category.id)} key={category.id}>{category.name}</option>
            ))}
          </select>
          <select value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Сортировка мероприятий">
            <option value="nearest">Сначала ближайшие</option>
            <option value="oldest">Сначала старые</option>
            <option value="added">По дате добавления</option>
            <option value="newest">Сначала новые</option>
            <option value="title">По названию</option>
          </select>
        </div>
      </section>

      <section className={styles.eventsSection}>
        <h2>Ближайшие мероприятия</h2>
        <button type="button" className={styles.showAll} onClick={showAll}>Показать все</button>
      </section>

      {loading && <p className={styles.status}>Загрузка мероприятий...</p>}
      {!loading && error && <p className={styles.status}>{error}</p>}
      {!loading && !error && events.length === 0 && (
        <p className={styles.status}>{emptyMessage}</p>
      )}
      {!loading && !error && events.length > 0 && (
        <section className={styles.eventsGrid} aria-label="Список мероприятий">
          {events.map((event) => {
            const imageSrc = getImageUrl(event.imageUrl);

            return (
              <article className={styles.eventCard} key={event.id}>
                <div className={styles.imageWrapper}>
                  {imageSrc ? (
                    <img
                      src={imageSrc}
                      alt={event.title}
                      className={styles.eventImage}
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                  ) : (
                    <div className={styles.imagePlaceholder} aria-hidden="true">
                      {event.category?.name?.slice(0, 1) || 'М'}
                    </div>
                  )}
                  <span className={styles.category}>{event.category?.name || 'Мероприятие'}</span>
                </div>
                <div className={styles.cardContent}>
                  <h3>{event.title}</h3>
                  <ul className={styles.eventMeta}>
                    <li>
                      <CalendarDays aria-hidden="true" />
                      {new Date(event.date).toLocaleString('ru-RU', { dateStyle: 'medium', timeStyle: 'short' })}
                    </li>
                    <li>
                      <MapPin aria-hidden="true" />
                      {event.location}
                    </li>
                    <li>
                      <CircleDollarSign aria-hidden="true" />
                      {formatPrice(event.price)}
                    </li>
                    <li>
                      <UserCheck aria-hidden="true" />
                      {getSeatsText(event)}
                    </li>
                  </ul>
                  <Link to={`/events/${event.id}`} className={styles.detailsLink}>Подробнее</Link>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {!loading && !error && events.length > 0 && hasMore && (
        <button type="button" className={styles.loadMoreButton} onClick={loadMore} disabled={loadingMore}>
          {loadingMore ? 'Загрузка...' : 'Загрузить ещё'}
        </button>
      )}
    </main>
  );
}

export default EventsPage;
import { useEffect, useState } from 'react';
import { collection, query, where, orderBy, limit, getDocs, onSnapshot } from 'firebase/firestore';
import { db } from '@/services/firebase/config';
import { useAuth } from '@/contexts/AuthContext';
import { formatDate, formatCurrency } from '@/utils/format';
import type { Project, Task, Request, CalendarEvent } from '@/types';
import { PROJECT_STATUS_LABELS } from '@/types';
import {
  FolderKanban,
  Inbox,
  ListChecks,
  CalendarDays,
  Package,
  ArrowRight,
} from 'lucide-react';
import { Link } from 'react-router-dom';

export function DashboardPage() {
  const { user, hasPermission } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [requests, setRequests] = useState<Request[]>([]);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    setLoading(true);

    const unsubs: (() => void)[] = [];

    // Active projects
    const pq = query(
      collection(db, 'projects'),
      where('status', 'in', ['confirme', 'en_preparation', 'en_cours', 'en_etude']),
      orderBy('updatedAt', 'desc'),
      limit(8)
    );
    unsubs.push(
      onSnapshot(
        pq,
        (snap) => {
          setProjects(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Project)));
        },
        () => setProjects([])
      )
    );

    // Pending tasks for user
    const tq = query(
      collection(db, 'tasks'),
      where('status', 'in', ['todo', 'in_progress', 'waiting']),
      orderBy('dueDate', 'asc'),
      limit(6)
    );
    unsubs.push(
      onSnapshot(
        tq,
        (snap) => {
          setTasks(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Task)));
        },
        () => setTasks([])
      )
    );

    // New requests
    if (hasPermission('requests.view')) {
      const rq = query(
        collection(db, 'requests'),
        where('status', '==', 'new'),
        orderBy('createdAt', 'desc'),
        limit(5)
      );
      unsubs.push(
        onSnapshot(
          rq,
          (snap) => {
            setRequests(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Request)));
          },
          () => setRequests([])
        )
      );
    }

    // Upcoming events
    const now = new Date().toISOString();
    const eq = query(
      collection(db, 'events'),
      where('start', '>=', now),
      orderBy('start', 'asc'),
      limit(5)
    );
    unsubs.push(
      onSnapshot(
        eq,
        (snap) => {
          setEvents(snap.docs.map((d) => ({ id: d.id, ...d.data() } as CalendarEvent)));
        },
        () => setEvents([])
      )
    );

    setLoading(false);
    return () => unsubs.forEach((u) => u());
  }, [user, hasPermission]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-display font-semibold">
          Bonjour{user?.firstName ? `, ${user.firstName}` : ''}
        </h1>
        <p className="text-hexid-muted text-sm mt-1">
          Voici un aperçu de l'activité HEXID Mapping
        </p>
      </div>

      {/* Stats cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          icon={FolderKanban}
          label="Projets actifs"
          value={projects.length}
          to="/projects"
        />
        <StatCard
          icon={Inbox}
          label="Nouvelles demandes"
          value={requests.length}
          to="/requests"
        />
        <StatCard
          icon={ListChecks}
          label="Tâches en cours"
          value={tasks.length}
          to="/tasks"
        />
        <StatCard
          icon={CalendarDays}
          label="Événements à venir"
          value={events.length}
          to="/calendar"
        />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Projects */}
        <section className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-medium">Projets en cours</h2>
            <Link to="/projects" className="text-xs text-hexid-muted hover:text-hexid-text flex items-center gap-1">
              Voir tout <ArrowRight size={12} />
            </Link>
          </div>
          {projects.length === 0 ? (
            <EmptyState message="Aucun projet actif" />
          ) : (
            <ul className="space-y-3">
              {projects.map((p) => (
                <li key={p.id}>
                  <Link
                    to={`/projects/${p.id}`}
                    className="flex items-start justify-between gap-3 p-2 -mx-2 rounded-md hover:bg-hexid-bg transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="font-medium text-sm truncate">{p.name}</div>
                      <div className="text-xs text-hexid-muted">
                        {p.reference} · {PROJECT_STATUS_LABELS[p.status]}
                      </div>
                    </div>
                    <div className="text-xs text-hexid-muted whitespace-nowrap">
                      {formatDate(p.dateStart)}
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Tasks */}
        <section className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-medium">Tâches en attente</h2>
            <Link to="/tasks" className="text-xs text-hexid-muted hover:text-hexid-text flex items-center gap-1">
              Voir tout <ArrowRight size={12} />
            </Link>
          </div>
          {tasks.length === 0 ? (
            <EmptyState message="Aucune tâche en cours" />
          ) : (
            <ul className="space-y-3">
              {tasks.map((t) => (
                <li key={t.id} className="flex items-start justify-between gap-3 p-2 -mx-2">
                  <div className="min-w-0">
                    <div className="font-medium text-sm truncate">{t.title}</div>
                    <div className="text-xs text-hexid-muted capitalize">{t.status.replace('_', ' ')}</div>
                  </div>
                  <div className="text-xs text-hexid-muted whitespace-nowrap">
                    {formatDate(t.dueDate)}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Requests */}
        {hasPermission('requests.view') && (
          <section className="card p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-medium">Demandes récentes</h2>
              <Link to="/requests" className="text-xs text-hexid-muted hover:text-hexid-text flex items-center gap-1">
                Voir tout <ArrowRight size={12} />
              </Link>
            </div>
            {requests.length === 0 ? (
              <EmptyState message="Aucune nouvelle demande" />
            ) : (
              <ul className="space-y-3">
                {requests.map((r) => (
                  <li key={r.id}>
                    <Link
                      to={`/requests/${r.id}`}
                      className="block p-2 -mx-2 rounded-md hover:bg-hexid-bg"
                    >
                      <div className="font-medium text-sm">{r.requesterName}</div>
                      <div className="text-xs text-hexid-muted truncate">{r.description}</div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {/* Events */}
        <section className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-medium">Prochains événements</h2>
            <Link to="/calendar" className="text-xs text-hexid-muted hover:text-hexid-text flex items-center gap-1">
              Calendrier <ArrowRight size={12} />
            </Link>
          </div>
          {events.length === 0 ? (
            <EmptyState message="Aucun événement à venir" />
          ) : (
            <ul className="space-y-3">
              {events.map((e) => (
                <li key={e.id} className="flex items-start justify-between gap-3 p-2 -mx-2">
                  <div className="min-w-0">
                    <div className="font-medium text-sm truncate">{e.title}</div>
                    <div className="text-xs text-hexid-muted">{e.location || e.type}</div>
                  </div>
                  <div className="text-xs text-hexid-muted whitespace-nowrap">
                    {formatDate(e.start, 'dd MMM HH:mm')}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  to,
}: {
  icon: React.ElementType;
  label: string;
  value: number;
  to: string;
}) {
  return (
    <Link to={to} className="card p-4 hover:shadow-card-hover transition-shadow">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-md bg-hexid-bg flex items-center justify-center text-hexid-muted">
          <Icon size={18} strokeWidth={1.75} />
        </div>
        <div>
          <div className="text-2xl font-semibold leading-none">{value}</div>
          <div className="text-xs text-hexid-muted mt-1">{label}</div>
        </div>
      </div>
    </Link>
  );
}

function EmptyState({ message }: { message: string }) {
  return <p className="text-sm text-hexid-muted py-6 text-center">{message}</p>;
}

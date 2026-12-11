import { useEffect, useState, useRef } from 'react';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import listPlugin from '@fullcalendar/list';
import interactionPlugin from '@fullcalendar/interaction';
import { collection, query, onSnapshot, addDoc } from 'firebase/firestore';
import { db } from '@/services/firebase/config';
import { useAuth } from '@/contexts/AuthContext';
import type { CalendarEvent } from '@/types';
import frLocale from '@fullcalendar/core/locales/fr';

export function CalendarPage() {
  const { user, hasPermission } = useAuth();
  const [events, setEvents] = useState<any[]>([]);
  const calRef = useRef<FullCalendar>(null);

  useEffect(() => {
    const q = query(collection(db, 'events'));
    return onSnapshot(q, (snap) => {
      setEvents(
        snap.docs.map((d) => {
          const data = d.data() as CalendarEvent;
          return {
            id: d.id,
            title: data.title,
            start: data.start,
            end: data.end,
            allDay: data.allDay,
            backgroundColor: data.color || '#1a1a1a',
            borderColor: data.color || '#1a1a1a',
            extendedProps: data,
          };
        })
      );
    }, () => setEvents([]));
  }, []);

  const handleDateSelect = async (selectInfo: any) => {
    if (!hasPermission('calendar.edit') || !user) return;
    const title = prompt('Titre de l\'événement :');
    if (!title) return;
    await addDoc(collection(db, 'events'), {
      title,
      start: selectInfo.startStr,
      end: selectInfo.endStr,
      allDay: selectInfo.allDay,
      memberIds: [user.uid],
      type: 'other',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      createdBy: user.uid,
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-display font-semibold">Calendrier</h1>
        <p className="text-sm text-hexid-muted mt-1">Vue interactive — cliquez pour créer un événement</p>
      </div>
      <div className="card p-4">
        <FullCalendar
          ref={calRef}
          plugins={[dayGridPlugin, timeGridPlugin, listPlugin, interactionPlugin]}
          initialView="dayGridMonth"
          headerToolbar={{
            left: 'prev,next today',
            center: 'title',
            right: 'dayGridMonth,timeGridWeek,timeGridDay,listWeek',
          }}
          locale={frLocale}
          events={events}
          selectable={hasPermission('calendar.edit')}
          select={handleDateSelect}
          height="auto"
          editable={hasPermission('calendar.edit')}
        />
      </div>
    </div>
  );
}

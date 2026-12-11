import { useEffect, useState, useRef } from 'react';
import {
  collection, query, orderBy, onSnapshot, addDoc, where, limit, doc, updateDoc,
} from 'firebase/firestore';
import { db } from '@/services/firebase/config';
import { useAuth } from '@/contexts/AuthContext';
import type { Conversation, Message } from '@/types';
import { formatDateTime } from '@/utils/format';
import { MessagesSquare, Send, Hash, Users, User } from 'lucide-react';
import { cn } from '@/utils/cn';

export function MessagesPage() {
  const { user } = useAuth();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!user) return;
    // Public + groups where member + directs where member
    const q = query(collection(db, 'conversations'), orderBy('updatedAt', 'desc'));
    return onSnapshot(q, (snap) => {
      const all = snap.docs.map((d) => ({ id: d.id, ...d.data() } as Conversation));
      const mine = all.filter(
        (c) => c.type === 'public' || c.memberIds?.includes(user.uid)
      );
      setConversations(mine);
      if (!activeId && mine.length) setActiveId(mine[0].id);
    }, () => setConversations([]));
  }, [user]);

  useEffect(() => {
    if (!activeId) return;
    const q = query(
      collection(db, 'conversations', activeId, 'messages'),
      orderBy('createdAt', 'asc'),
      limit(200)
    );
    return onSnapshot(q, (snap) => {
      setMessages(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Message)));
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
    }, () => setMessages([]));
  }, [activeId]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || !activeId || !user) return;
    const payload = {
      conversationId: activeId,
      senderId: user.uid,
      senderName: user.displayName || user.username,
      senderPhoto: user.photoURL,
      text: text.trim(),
      createdAt: new Date().toISOString(),
    };
    await addDoc(collection(db, 'conversations', activeId, 'messages'), payload);
    await updateDoc(doc(db, 'conversations', activeId), {
      lastMessage: { text: payload.text, senderId: user.uid, senderName: payload.senderName, createdAt: payload.createdAt },
      updatedAt: payload.createdAt,
    });
    setText('');
  };

  const active = conversations.find((c) => c.id === activeId);

  return (
    <div className="h-[calc(100vh-8rem)] flex card overflow-hidden">
      {/* Sidebar conversations */}
      <div className="w-64 border-r border-hexid-border flex flex-col bg-white shrink-0">
        <div className="p-3 border-b border-hexid-border font-medium text-sm">Conversations</div>
        <div className="flex-1 overflow-y-auto">
          {conversations.map((c) => (
            <button
              key={c.id}
              onClick={() => setActiveId(c.id)}
              className={cn(
                'w-full text-left px-3 py-2.5 flex items-center gap-2 text-sm hover:bg-hexid-bg transition-colors',
                activeId === c.id && 'bg-hexid-bg'
              )}
            >
              {c.type === 'public' ? <Hash size={16} /> : c.type === 'group' ? <Users size={16} /> : <User size={16} />}
              <span className="truncate">{c.name || (c.type === 'direct' ? 'Message privé' : 'Salon')}</span>
            </button>
          ))}
          {conversations.length === 0 && (
            <p className="p-4 text-xs text-hexid-muted">Aucune conversation. Créez le salon #general depuis l'administration.</p>
          )}
        </div>
      </div>

      {/* Chat area */}
      <div className="flex-1 flex flex-col min-w-0">
        <div className="h-12 border-b border-hexid-border flex items-center px-4 font-medium text-sm">
          {active?.name || 'Messagerie'}
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {messages.map((m) => (
            <div key={m.id} className={cn('flex', m.senderId === user?.uid ? 'justify-end' : 'justify-start')}>
              <div className={cn(
                'max-w-[70%] rounded-lg px-3 py-2 text-sm',
                m.senderId === user?.uid ? 'bg-hexid-sidebar text-white' : 'bg-hexid-bg'
              )}>
                {m.senderId !== user?.uid && (
                  <div className="text-[11px] opacity-70 mb-0.5">{m.senderName}</div>
                )}
                <div>{m.text}</div>
                <div className={cn('text-[10px] mt-1', m.senderId === user?.uid ? 'text-white/60' : 'text-hexid-muted')}>
                  {formatDateTime(m.createdAt)}
                </div>
              </div>
            </div>
          ))}
          <div ref={bottomRef} />
        </div>
        <form onSubmit={send} className="p-3 border-t border-hexid-border flex gap-2">
          <input
            className="input flex-1"
            placeholder="Écrire un message..."
            value={text}
            onChange={(e) => setText(e.target.value)}
            disabled={!activeId}
          />
          <button type="submit" className="btn-primary" disabled={!text.trim() || !activeId}>
            <Send size={16} />
          </button>
        </form>
      </div>
    </div>
  );
}

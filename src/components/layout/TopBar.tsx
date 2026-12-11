import { Bell, Search } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Link } from 'react-router-dom';

export function TopBar() {
  const { user } = useAuth();

  return (
    <header className="h-14 border-b border-hexid-border bg-white/80 backdrop-blur-sm flex items-center justify-between px-4 md:px-6 shrink-0">
      <div className="flex items-center gap-3 flex-1 max-w-md">
        <div className="relative w-full">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-hexid-muted" />
          <input
            type="search"
            placeholder="Rechercher projets, clients, matériel..."
            className="w-full h-9 pl-9 pr-3 rounded-md border border-hexid-border bg-hexid-bg/50 text-sm placeholder:text-hexid-muted focus:outline-none focus:ring-1 focus:ring-hexid-accent"
          />
        </div>
      </div>
      <div className="flex items-center gap-2">
        <Link
          to="/messages"
          className="relative p-2 rounded-md hover:bg-hexid-bg text-hexid-muted hover:text-hexid-text transition-colors"
          title="Notifications"
        >
          <Bell size={18} strokeWidth={1.75} />
        </Link>
        <div className="hidden sm:flex items-center gap-2 ml-2 pl-3 border-l border-hexid-border">
          {user?.photoURL ? (
            <img src={user.photoURL} alt="" className="w-8 h-8 rounded-full object-cover" />
          ) : (
            <div className="w-8 h-8 rounded-full bg-hexid-sidebar text-white flex items-center justify-center text-xs font-medium">
              {(user?.displayName || user?.username || 'U').slice(0, 2).toUpperCase()}
            </div>
          )}
          <div className="text-sm">
            <div className="font-medium leading-tight">{user?.displayName}</div>
            <div className="text-[11px] text-hexid-muted capitalize">{user?.role}</div>
          </div>
        </div>
      </div>
    </header>
  );
}

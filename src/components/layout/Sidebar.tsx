import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  CalendarDays,
  FolderKanban,
  Inbox,
  ContactRound,
  Package,
  ClipboardCheck,
  FileText,
  Wallet,
  Users,
  ListChecks,
  Settings,
  Shield,
  Scale,
  MessagesSquare,
  Bell,
  UserRound,
  LogOut,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/utils/cn';
import { useState } from 'react';

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'Tableau de bord', perm: null },
  { to: '/calendar', icon: CalendarDays, label: 'Calendrier', perm: 'calendar.view' },
  { to: '/projects', icon: FolderKanban, label: 'Projets', perm: 'projects.view' },
  { to: '/requests', icon: Inbox, label: 'Demandes', perm: 'requests.view' },
  { to: '/clients', icon: ContactRound, label: 'Clients', perm: 'clients.view' },
  { to: '/equipment', icon: Package, label: 'Matériel', perm: 'equipment.view' },
  { to: '/movements', icon: ClipboardCheck, label: 'Sorties / Retours', perm: 'equipment.checkout' },
  { to: '/documents', icon: FileText, label: 'Documents', perm: 'documents.view' },
  { to: '/finance', icon: Wallet, label: 'Finances', perm: 'finance.view' },
  { to: '/team', icon: Users, label: 'Équipe', perm: 'users.view' },
  { to: '/tasks', icon: ListChecks, label: 'Tâches', perm: 'tasks.view' },
  { to: '/messages', icon: MessagesSquare, label: 'Messagerie', perm: 'messages.view' },
  { to: '/admin', icon: Shield,
  Scale, label: 'Administration', perm: 'users.manage' },
  { to: '/settings', icon: Settings, label: 'Paramètres', perm: 'settings.manage' },
  { to: '/legal', icon: Scale, label: 'Mentions légales', perm: null },
];

export function Sidebar() {
  const { user, logout, hasPermission } = useAuth();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);

  const visible = navItems.filter((item) => !item.perm || hasPermission(item.perm));

  return (
    <aside
      className={cn(
        'flex flex-col h-screen bg-hexid-sidebar text-white transition-all duration-300 shrink-0',
        collapsed ? 'w-[68px]' : 'w-60'
      )}
    >
      <div className="flex items-center gap-3 px-4 py-5 border-b border-white/10">
        {!collapsed && (
          <div className="flex-1 min-w-0">
            <div className="font-display font-semibold text-lg tracking-tight truncate">HEXID</div>
            <div className="text-[11px] text-white/50 truncate">Mapping</div>
          </div>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="p-1.5 rounded hover:bg-white/10 text-white/70 hover:text-white"
          title={collapsed ? 'Étendre' : 'Réduire'}
        >
          {collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto py-3 space-y-0.5 px-2">
        {visible.map((item) => {
          const Icon = item.icon;
          const active = location.pathname === item.to || (item.to !== '/' && location.pathname.startsWith(item.to));
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={cn(
                'flex items-center gap-3 rounded-md px-3 py-2.5 text-sm transition-colors',
                active
                  ? 'bg-white/15 text-white'
                  : 'text-white/70 hover:bg-white/10 hover:text-white'
              )}
              title={item.label}
            >
              <Icon size={18} strokeWidth={1.75} className="shrink-0" />
              {!collapsed && <span className="truncate">{item.label}</span>}
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-white/10 p-3 space-y-1">
        <NavLink
          to="/profile"
          className="flex items-center gap-3 rounded-md px-3 py-2 text-sm text-white/70 hover:bg-white/10 hover:text-white"
        >
          <UserRound size={18} strokeWidth={1.75} className="shrink-0" />
          {!collapsed && (
            <span className="truncate text-xs">
              {user?.displayName || user?.username}
            </span>
          )}
        </NavLink>
        <button
          onClick={() => logout()}
          className="w-full flex items-center gap-3 rounded-md px-3 py-2 text-sm text-white/70 hover:bg-white/10 hover:text-white"
        >
          <LogOut size={18} strokeWidth={1.75} className="shrink-0" />
          {!collapsed && <span>Déconnexion</span>}
        </button>
      </div>
    </aside>
  );
}

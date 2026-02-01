import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { 
  LayoutDashboard, 
  FileText, 
  History, 
  Key, 
  Users, 
  ScrollText,
  Activity,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  Upload,
  ClipboardList,
  Printer
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useState } from 'react';
import { Button } from '@/components/ui/button';

interface NavItem {
  label: string;
  path: string;
  icon: React.ElementType;
  roles: ('ADMIN' | 'USER')[];
}

const navItems: NavItem[] = [
  { 
    label: 'Tableau de bord', 
    path: '/dashboard', 
    icon: LayoutDashboard, 
    roles: ['ADMIN'] 
  },
  { 
    label: 'Espace de travail', 
    path: '/user/workspace', 
    icon: Printer, 
    roles: ['USER'] 
  },
  { 
    label: 'Historique personnel', 
    path: '/history/personal', 
    icon: History, 
    roles: ['USER'] 
  },
  { 
    label: 'Changer mon mot de passe', 
    path: '/settings/password', 
    icon: Key, 
    roles: ['USER'] 
  },
  { 
    label: 'Gestion des documents', 
    path: '/admin/documents', 
    icon: Upload, 
    roles: ['ADMIN'] 
  },
  { 
    label: 'Gestion des utilisateurs', 
    path: '/admin/users', 
    icon: Users, 
    roles: ['ADMIN'] 
  },
  { 
    label: 'Historique impressions', 
    path: '/admin/history', 
    icon: ScrollText, 
    roles: ['ADMIN'] 
  },
  { 
    label: 'Journal des actions', 
    path: '/admin/actions', 
    icon: ClipboardList, 
    roles: ['ADMIN'] 
  },
  { 
    label: 'Journal des connexions', 
    path: '/admin/connections', 
    icon: Activity, 
    roles: ['ADMIN'] 
  },
  { 
    label: 'Réinitialisation système', 
    path: '/admin/reset', 
    icon: RotateCcw, 
    roles: ['ADMIN'] 
  },
];

export function Sidebar() {
  const { user } = useAuth();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);

  if (!user) return null;

  const filteredItems = navItems.filter(item => item.roles.includes(user.role));

  return (
    <aside 
      className={cn(
        "bg-sidebar text-sidebar-foreground min-h-screen transition-all duration-300 flex flex-col",
        collapsed ? "w-16" : "w-64"
      )}
    >
      <div className="flex-1 py-4">
        <nav className="space-y-1 px-2">
          {filteredItems.map((item) => {
            const isActive = location.pathname === item.path || 
                           location.pathname.startsWith(item.path + '/');
            const Icon = item.icon;
            
            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-md transition-all text-sm font-medium",
                  isActive 
                    ? "bg-sidebar-accent text-sidebar-primary" 
                    : "text-sidebar-foreground/80 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
                )}
                title={collapsed ? item.label : undefined}
              >
                <Icon className="w-5 h-5 flex-shrink-0" />
                {!collapsed && <span>{item.label}</span>}
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="p-2 border-t border-sidebar-border">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setCollapsed(!collapsed)}
          className="w-full justify-center text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground"
        >
          {collapsed ? (
            <ChevronRight className="w-4 h-4" />
          ) : (
            <>
              <ChevronLeft className="w-4 h-4 mr-2" />
              <span className="text-xs">Réduire</span>
            </>
          )}
        </Button>
      </div>
    </aside>
  );
}

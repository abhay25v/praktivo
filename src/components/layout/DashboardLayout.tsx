import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Award,
  Bell,
  BookOpen,
  Briefcase,
  CheckSquare,
  ClipboardCheck,
  FileText,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  Megaphone,
  Shield,
  User,
  Users,
  X,
  Compass,
  ScrollText,
} from 'lucide-react';
import { BrandLogo } from '@/components/layout/BrandLogo';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useAuth } from '@/context/AuthContext';
import { fetchNotifications, markNotificationRead } from '@/services/api';
import { cn, formatDate, getInitials } from '@/lib/utils';
import type { UserRole } from '@/types/database';

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  end?: boolean;
}

const ROLE_NAV: Record<UserRole, NavItem[]> = {
  student: [
    { to: '/student', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/internships', label: 'Explore Internships', icon: Compass },
    { to: '/student/internships', label: 'My Internships', icon: BookOpen },
    { to: '/student/applications', label: 'Applications', icon: FileText },
    { to: '/student/certificates', label: 'Certificates', icon: Award },
    { to: '/student/profile', label: 'Profile & Resume', icon: User },
  ],
  mentor: [
    { to: '/mentor', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/mentor/reviews', label: 'Submission Reviews', icon: ClipboardCheck },
    { to: '/mentor/students', label: 'Assigned Students', icon: Users },
  ],
  admin: [
    { to: '/admin', label: 'Analytics', icon: LayoutDashboard, end: true },
    { to: '/admin/internships', label: 'Internships & Tasks', icon: Briefcase },
    { to: '/admin/applications', label: 'Applications', icon: FolderKanban },
    { to: '/admin/mentors', label: 'Mentors', icon: Users },
    { to: '/admin/completions', label: 'Completions & Certs', icon: Award },
    { to: '/admin/users', label: 'Users & Entitlements', icon: Shield },
    { to: '/admin/content', label: 'Content & Pricing', icon: Megaphone },
    { to: '/admin/audit-logs', label: 'Audit Logs', icon: ScrollText },
  ],
};

export function DashboardLayout({ role }: { role: UserRole }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { profile, planTier, signOut } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: notifications = [] } = useQuery({
    queryKey: ['notifications', profile?.id],
    queryFn: () => fetchNotifications(profile!.id),
    enabled: Boolean(profile?.id),
  });

  const markReadMutation = useMutation({
    mutationFn: markNotificationRead,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications', profile?.id] });
    },
  });

  const unreadCount = notifications.filter((n) => !n.is_read).length;
  const navItems = ROLE_NAV[role];

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  const renderNav = (onSelect?: () => void) => (
    <nav aria-label={`${role} navigation`} className="flex-1 space-y-1 px-3 py-4">
      {navItems.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onSelect}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-accent text-accent-foreground'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              )
            }
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span>{item.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-background">
      <a href="#dashboard-main" className="skip-link">
        Skip to main content
      </a>

      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-border bg-card lg:flex">
        <div className="flex h-16 items-center justify-between border-b border-border px-5">
          <BrandLogo to="/" />
          <Badge variant="outline" className="capitalize">
            {role}
          </Badge>
        </div>

        {renderNav()}

        <div className="border-t border-border p-4">
          {role === 'student' && (
            <div className="mb-3 rounded-md border border-border bg-muted/40 p-3">
              <div className="flex items-center justify-between text-xs font-medium">
                <span className="text-muted-foreground">Current Plan</span>
                <Badge variant={planTier === 'premium' ? 'premium' : 'success'} className="capitalize">
                  {planTier}
                </Badge>
              </div>
              {planTier === 'free' && (
                <Link
                  to="/pricing"
                  className="mt-2 inline-block text-xs font-medium text-primary hover:underline"
                >
                  View Premium features &rarr;
                </Link>
              )}
            </div>
          )}
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start text-muted-foreground hover:text-foreground"
            onClick={handleSignOut}
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </Button>
        </div>
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/50"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col bg-card shadow-elevated">
            <div className="flex h-16 items-center justify-between border-b border-border px-5">
              <BrandLogo to="/" />
              <button
                type="button"
                aria-label="Close sidebar"
                onClick={() => setSidebarOpen(false)}
                className="rounded-md p-1.5 text-muted-foreground hover:bg-muted"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderNav(() => setSidebarOpen(false))}
            <div className="border-t border-border p-4">
              <Button variant="outline" size="sm" className="w-full" onClick={handleSignOut}>
                <LogOut className="h-4 w-4" />
                Sign Out
              </Button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-border bg-card/95 px-4 backdrop-blur lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-border lg:hidden"
              aria-label="Open navigation menu"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-sm font-medium capitalize text-muted-foreground">
              {role} Workspace
            </span>
          </div>

          <div className="flex items-center gap-3">
            {/* Notifications */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="relative" aria-label="Notifications">
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute right-1.5 top-1.5 flex h-2 w-2 rounded-full bg-primary" />
                  )}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-80">
                <DropdownMenuLabel className="flex items-center justify-between">
                  <span>Notifications</span>
                  {unreadCount > 0 && <Badge variant="default">{unreadCount} new</Badge>}
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                {notifications.length === 0 ? (
                  <div className="px-3 py-6 text-center text-xs text-muted-foreground">
                    No notifications yet.
                  </div>
                ) : (
                  <div className="max-h-72 overflow-y-auto">
                    {notifications.slice(0, 8).map((n) => (
                      <DropdownMenuItem
                        key={n.id}
                        className={cn(
                          'flex flex-col items-start gap-1 py-2.5',
                          !n.is_read && 'bg-accent/50'
                        )}
                        onClick={() => {
                          if (!n.is_read) markReadMutation.mutate(n.id);
                          if (n.link) navigate(n.link);
                        }}
                      >
                        <div className="flex w-full items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-foreground">{n.title}</span>
                          <span className="text-[11px] text-muted-foreground">
                            {formatDate(n.created_at)}
                          </span>
                        </div>
                        <p className="line-clamp-2 text-xs text-muted-foreground">{n.message}</p>
                      </DropdownMenuItem>
                    ))}
                  </div>
                )}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* User Menu */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="flex items-center gap-2.5 rounded-full border border-border bg-card py-1 pl-1.5 pr-3 text-sm transition-colors hover:bg-muted"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                    {getInitials(profile?.full_name || profile?.email)}
                  </span>
                  <span className="hidden max-w-[140px] truncate font-medium sm:inline">
                    {profile?.full_name || profile?.email}
                  </span>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>
                  <div className="truncate font-semibold text-foreground">
                    {profile?.full_name || 'User'}
                  </div>
                  <div className="truncate text-xs font-normal text-muted-foreground">
                    {profile?.email}
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                {role === 'student' && (
                  <DropdownMenuItem onClick={() => navigate('/student/profile')}>
                    <User className="h-4 w-4" />
                    Profile & Resume
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem onClick={() => navigate('/verify')}>
                  <CheckSquare className="h-4 w-4" />
                  Verify a Certificate
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleSignOut} className="text-destructive">
                  <LogOut className="h-4 w-4" />
                  Sign Out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <main id="dashboard-main" className="flex-1 p-4 lg:p-8">
          <div className="mx-auto max-w-6xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}

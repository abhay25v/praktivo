import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { Menu, X, ShieldCheck, AlertCircle, LayoutDashboard } from 'lucide-react';
import { BrandLogo } from '@/components/layout/BrandLogo';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/context/AuthContext';
import { BRAND } from '@/config/brand';
import { cn } from '@/lib/utils';

const NAV_ITEMS = [
  { to: '/internships', label: 'Internships' },
  { to: '/pricing', label: 'Plans' },
  { to: '/verify', label: 'Verify Certificate' },
  { to: '/become-mentor', label: 'Become a Mentor' },
];

export function PublicLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, profile, isConfigured } = useAuth();

  const dashboardHref =
    profile?.role === 'admin'
      ? '/admin'
      : profile?.role === 'mentor'
        ? '/mentor'
        : '/student';

  const visibleNavItems = user
    ? NAV_ITEMS.filter((item) => item.to !== '/become-mentor')
    : NAV_ITEMS;

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      {!isConfigured && (
        <div
          role="status"
          className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-center text-xs text-amber-900"
        >
          <span className="inline-flex items-center gap-1.5 font-medium">
            <AlertCircle className="h-3.5 w-3.5" />
            Supabase credentials not configured yet. Copy <code>.env.example</code> to{' '}
            <code>.env</code> and add your Supabase project URL and anon key to enable live data and
            authentication.
          </span>
        </div>
      )}

      <header className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/85">
        <div className="container flex h-16 items-center justify-between gap-4">
          <div className="flex items-center gap-8">
            <BrandLogo to={user ? dashboardHref : '/'} />
            <nav aria-label="Main navigation" className="hidden items-center gap-1 md:flex">
              {visibleNavItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    cn(
                      'rounded-md px-3 py-2 text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-accent text-accent-foreground'
                        : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                    )
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="hidden items-center gap-2.5 md:flex">
            {user ? (
              <Button asChild size="sm">
                <Link to={dashboardHref}>
                  <LayoutDashboard className="h-4 w-4" />
                  Dashboard
                </Link>
              </Button>
            ) : (
              <>
                <Button asChild variant="ghost" size="sm">
                  <Link to="/auth/login">Sign In</Link>
                </Button>
                <Button asChild size="sm">
                  <Link to="/auth/register">Get Started Free</Link>
                </Button>
              </>
            )}
          </div>

          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-border text-foreground md:hidden"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((v) => !v)}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="border-t border-border bg-card px-4 py-4 md:hidden">
            <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
              {visibleNavItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    cn(
                      'rounded-md px-3 py-2.5 text-sm font-medium',
                      isActive ? 'bg-accent text-accent-foreground' : 'text-foreground hover:bg-muted'
                    )
                  }
                >
                  {item.label}
                </NavLink>
              ))}
              <div className="mt-3 flex flex-col gap-2 border-t border-border pt-3">
                {user ? (
                  <Button asChild onClick={() => setMobileOpen(false)}>
                    <Link to={dashboardHref}>Open Dashboard</Link>
                  </Button>
                ) : (
                  <>
                    <Button asChild variant="outline" onClick={() => setMobileOpen(false)}>
                      <Link to="/auth/login">Sign In</Link>
                    </Button>
                    <Button asChild onClick={() => setMobileOpen(false)}>
                      <Link to="/auth/register">Create Free Account</Link>
                    </Button>
                  </>
                )}
              </div>
            </nav>
          </div>
        )}
      </header>

      <main id="main-content" className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-border bg-card">
        <div className="container py-12">
          <div className="grid gap-8 md:grid-cols-4">
            <div className="md:col-span-2">
              <BrandLogo />
              <p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
                {BRAND.shortDescription} Certificates are issued exclusively by {BRAND.issuerName}{' '}
                after verified task completion and mentor/admin approval.
              </p>
              <div className="mt-4 inline-flex items-center gap-2 rounded-md border border-border bg-muted/40 px-3 py-1.5 text-xs text-muted-foreground">
                <ShieldCheck className="h-4 w-4 text-success" />
                Public QR & URL Certificate Verification
              </div>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-foreground">
                Platform
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
                <li>
                  <Link to="/internships" className="hover:text-foreground">
                    Explore Internships
                  </Link>
                </li>
                <li>
                  <Link to="/pricing" className="hover:text-foreground">
                    Free vs Premium
                  </Link>
                </li>
                <li>
                  <Link to="/verify" className="hover:text-foreground">
                    Verify Certificate
                  </Link>
                </li>
                {!user && (
                  <li>
                    <Link to="/become-mentor" className="hover:text-foreground">
                      Become a Mentor
                    </Link>
                  </li>
                )}
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-foreground">
                Company & Legal
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
                <li>
                  <Link to="/about" className="hover:text-foreground">
                    About {BRAND.name}
                  </Link>
                </li>
                <li>
                  <Link to="/contact" className="hover:text-foreground">
                    Contact
                  </Link>
                </li>
                <li>
                  <Link to="/privacy" className="hover:text-foreground">
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link to="/terms" className="hover:text-foreground">
                    Terms of Service
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row">
            <p>
              &copy; {BRAND.copyrightYear} {BRAND.legalEntity}. All rights reserved.
            </p>
            <p>Issued independently by {BRAND.issuerName}.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}

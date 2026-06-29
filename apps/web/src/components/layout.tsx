import { ReactNode } from 'react';
import { Link, useLocation } from 'wouter';

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const [location] = useLocation();

  const navItems = [
    { path: '/dashboard', label: 'Komuta Merkezi' },
    { path: '/companies', label: 'Sponsorlar' },
    { path: '/participants', label: 'Katılımcılar' },
    { path: '/finance', label: 'Finans' },
    { path: '/templates', label: 'Mail Taslakları' },
    { path: '/campaigns', label: 'Kampanyalar' },
  ];

  const handleLogout = () => {
    localStorage.removeItem('token');
    window.location.href = '/';
  };

  return (
    <div className="min-h-screen flex">
      {/* Sidebar */}
      <aside className="w-64 bg-black/30 backdrop-blur-sm border-r border-border fixed h-full">
        <div className="p-6">
          <h1 className="text-2xl font-bold text-primary">NEXUS</h1>
        </div>
        <nav className="mt-4">
          {navItems.map((item) => (
            <Link
              key={item.path}
              href={item.path}
              className={`block px-6 py-3 text-sm transition-colors ${
                location === item.path
                  ? 'bg-primary/20 text-primary border-r-2 border-primary'
                  : 'text-muted-foreground hover:bg-white/5 hover:text-foreground'
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="absolute bottom-6 left-6 right-6">
          <button
            onClick={handleLogout}
            className="w-full px-4 py-2 text-sm text-destructive hover:bg-destructive/10 rounded-md transition-colors"
          >
            Çıkış Yap
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 ml-64">
        {children}
      </main>
    </div>
  );
}

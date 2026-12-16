import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Link, useLocation, useNavigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query';
import {
  Menu,
  Moon,
  Search,
  Sun,
} from 'lucide-react';
import {
  BookBookmark,
  Fingerprint,
  FlowArrow,
  Gauge,
  HardDrives,
  Pulse,
  SlidersHorizontal,
  TerminalWindow,
} from '@phosphor-icons/react';

// Views
import { Overview } from './views/Overview';
import { WorkflowsList } from './views/WorkflowsList';
import { WorkflowDetail } from './views/WorkflowDetail';
import { RunDetail } from './views/RunDetail';
import { Settings } from './views/Settings';
import { ApiKeys } from './views/ApiKeys';
import { RunsList } from './views/RunsList';
import { WorkersList } from './views/WorkersList';
import { DevTools } from './views/DevTools';
import { Docs } from './views/Docs';
import { AuthModal } from './components/AuthModal';
import { CommandPalette } from './components/CommandPalette';
import { Badge } from './components/ui/Badge';
import { Button } from './components/ui/Button';
import SmoothSidebar, {
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from './components/smoothui/sidebar';
import Switch from './components/smoothui/switch';
import FaviconSearch, { type FaviconSearchResult } from './components/smoothui/favicon-search';
import { api } from './api';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchInterval: (q) => {
        const data = q.state.data as any;
        if (data?.status === 'running' || data?.status === 'pending') return 3000;
        return false;
      }
    }
  }
});

const HeaderFaviconSearch = () => {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

  const { data: workflows = [] } = useQuery({
    queryKey: ['workflows'],
    queryFn: api.getWorkflows,
  });

  const { data: runsResponse } = useQuery({
    queryKey: ['runs'],
    queryFn: () => api.getRuns(undefined, 15),
  });

  const runs = runsResponse?.data || [];

  const AXIOM_FAVICON =
    'data:image/svg+xml,' +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 28" fill="none"><path d="M14 2L3 24H8.5L15 11L19 19H14L11.5 24H21.5L17.5 16L14 2Z" fill="#2563EB"/></svg>'
    );

  const staticResults: FaviconSearchResult[] = [
    { id: 'nav-overview', title: 'Overview', description: 'Runtime status & KPI strip', url: `${window.location.origin}/`, favicon: AXIOM_FAVICON },
    { id: 'nav-workflows', title: 'Workflows', description: 'Definitions & version management', url: `${window.location.origin}/workflows`, favicon: AXIOM_FAVICON },
    { id: 'nav-runs', title: 'Executions', description: 'Run histories & execution events', url: `${window.location.origin}/runs`, favicon: AXIOM_FAVICON },
    { id: 'nav-workers', title: 'Workers', description: 'Registered nodes & heartbeat monitor', url: `${window.location.origin}/workers`, favicon: AXIOM_FAVICON },
    { id: 'nav-devtools', title: 'Development Tools', description: 'Isolated test workload dispatchers', url: `${window.location.origin}/dev-tools`, favicon: AXIOM_FAVICON },
    { id: 'nav-docs', title: 'Documentation', description: 'Architecture, getting started & diagnostics', url: `${window.location.origin}/docs`, favicon: AXIOM_FAVICON },
    { id: 'nav-apikeys', title: 'API Keys', description: 'Scoped Bearer credentials', url: `${window.location.origin}/api-keys`, favicon: AXIOM_FAVICON },
    { id: 'nav-settings', title: 'Settings', description: 'Connection endpoints & theme preferences', url: `${window.location.origin}/settings`, favicon: AXIOM_FAVICON },
  ];

  const workflowResults: FaviconSearchResult[] = workflows.map((wf: any) => ({
    id: `wf-${wf.id}`,
    title: wf.name,
    description: `Workflow v${wf.version}${wf.description ? ` — ${wf.description}` : ''}`,
    url: `${window.location.origin}/workflows/${wf.id}`,
    favicon: AXIOM_FAVICON,
  }));

  const runResults: FaviconSearchResult[] = runs.slice(0, 8).map((run: any) => ({
    id: `run-${run.id}`,
    title: `${run.workflow_name || 'Execution'} (${run.status})`,
    description: `Run ${run.id.slice(0, 12)}…`,
    url: `${window.location.origin}/runs/${run.id}`,
    favicon: AXIOM_FAVICON,
  }));

  const allResults = [...staticResults, ...workflowResults, ...runResults];
  const filteredResults = query.trim()
    ? allResults.filter((item) => {
        const term = query.toLowerCase();
        return (
          item.title.toLowerCase().includes(term) ||
          (item.description?.toLowerCase().includes(term) ?? false)
        );
      })
    : allResults;

  return (
    <div className="hidden sm:block w-72">
      <FaviconSearch
        results={filteredResults}
        value={query}
        onValueChange={setQuery}
        onSelect={(result) => {
          const parsed = new URL(result.url);
          navigate(parsed.pathname + parsed.hash);
          setQuery('');
        }}
        hotkey="k"
        showShortcut
        maxResults={8}
        groupLabel="Quick Jump"
        emptyMessage="No matching pages, workflows, or runs"
      />
    </div>
  );
};

const AppSidebar = ({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { collapsed } = useSidebar();

  const navItems = [
    { name: 'Overview', path: '/', icon: <Gauge size={16} weight="duotone" /> },
    { name: 'Workflows', path: '/workflows', icon: <FlowArrow size={16} weight="duotone" /> },
    { name: 'Runs', path: '/runs', icon: <Pulse size={16} weight="duotone" /> },
    { name: 'Workers', path: '/workers', icon: <HardDrives size={16} weight="duotone" /> },
    { name: 'Dev Tools', path: '/dev-tools', badge: 'Dev', icon: <TerminalWindow size={16} weight="duotone" /> },
    { name: 'Documentation', path: '/docs', icon: <BookBookmark size={16} weight="duotone" /> },
    { name: 'API Keys', path: '/api-keys', icon: <Fingerprint size={16} weight="duotone" /> },
    { name: 'Settings', path: '/settings', icon: <SlidersHorizontal size={16} weight="duotone" /> },
  ];

  return (
    <>
      {isOpen && (
        <div
          className="modal-overlay"
          style={{ zIndex: 35 }}
          onClick={onClose}
        />
      )}
      <SmoothSidebar className={`sidebar ${isOpen ? 'open' : ''}`}>
        <SidebarHeader className={collapsed ? 'sidebar-header justify-center px-2' : 'sidebar-header'}>
          {!collapsed && (
            <Link to="/" className="brand-title" style={{ gap: '0.5rem', textDecoration: 'none' }} onClick={onClose}>
              <svg width="20" height="20" viewBox="0 0 32 28" fill="none" aria-hidden="true">
                <path d="M14 2L3 24H8.5L15 11L19 19H14L11.5 24H21.5L17.5 16L14 2Z" fill="var(--accent)" />
                <path d="M16.5 16L21.5 26H26.5L29.5 20L24.5 20L22 23L19 16H16.5Z" fill="currentColor" />
              </svg>
              <span style={{ fontWeight: 600, fontSize: '15px', letterSpacing: '-0.01em', whiteSpace: 'nowrap' }}>
                Axiom Engine
              </span>
            </Link>
          )}
          <SidebarTrigger className="hidden md:inline-flex" />
        </SidebarHeader>

        <SidebarContent className="sidebar-nav">
          <SidebarMenu>
            {navItems.map((item) => {
              const isActive =
                location.pathname === item.path ||
                (item.path !== '/' && location.pathname.startsWith(item.path));

              return (
                <SidebarMenuItem key={item.name}>
                  <SidebarMenuButton
                    active={isActive}
                    aria-label={item.name}
                    icon={item.icon}
                    onClick={() => {
                      navigate(item.path);
                      onClose();
                    }}
                  >
                    <span className="flex flex-1 items-center justify-between gap-2">
                      <span>{item.name}</span>
                      {item.badge && (
                        <Badge variant="neutral" withDot={false} style={{ fontSize: '10px', padding: '1px 5px' }}>
                          {item.badge}
                        </Badge>
                      )}
                    </span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              );
            })}
          </SidebarMenu>
        </SidebarContent>

        <SidebarFooter className="sidebar-footer">
          <div style={{
            fontSize: '11px',
            color: 'var(--text-muted)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            width: '100%',
          }}>
            <span>v2.0-alpha</span>
            <a
              href="https://github.com/anshulyadavv/axiom-engine"
              target="_blank"
              rel="noopener noreferrer"
              style={{
                color: 'var(--text-muted)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '4px',
                borderRadius: 'var(--radius-sm)',
                textDecoration: 'none',
                transition: 'color 0.15s ease'
              }}
              className="github-link"
              title="GitHub: anshulyadavv/axiom-engine"
              aria-label="GitHub Repository"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
                <path fillRule="evenodd" clipRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"/>
              </svg>
            </a>
          </div>
        </SidebarFooter>
      </SmoothSidebar>
    </>
  );
};

const TopBar = ({
  sidebarOpen,
  onToggleSidebar,
  onOpenPalette,
}: {
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
  onOpenPalette: () => void;
}) => {
  const location = useLocation();
  const [theme, setTheme] = useState(localStorage.getItem('theme') || 'dark');
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const { data: user } = useQuery({
    queryKey: ['auth_me'],
    queryFn: api.getMe,
  });

  const getPageTitle = () => {
    if (location.pathname === '/') return 'Overview';
    if (location.pathname.startsWith('/workflows')) return 'Workflows';
    if (location.pathname.startsWith('/runs')) return 'Executions';
    if (location.pathname.startsWith('/workers')) return 'Workers';
    if (location.pathname.startsWith('/dev-tools')) return 'Development Tools';
    if (location.pathname.startsWith('/docs')) return 'Documentation';
    if (location.pathname.startsWith('/api-keys')) return 'API Keys';
    if (location.pathname.startsWith('/settings')) return 'Settings';
    return '';
  };

  const applyTheme = (t: string, notify = true) => {
    setTheme(t);
    localStorage.setItem('theme', t);
    if (t === 'dark' || (t === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    if (notify) {
      window.dispatchEvent(new CustomEvent('axiom-theme-change', { detail: t }));
    }
  };

  useEffect(() => {
    applyTheme(theme, false);
  }, [theme]);

  useEffect(() => {
    const onThemeChange = (e: Event) => {
      const next = (e as CustomEvent<string>).detail;
      if (next && next !== theme) {
        setTheme(next);
      }
    };
    window.addEventListener('axiom-theme-change', onThemeChange);
    return () => window.removeEventListener('axiom-theme-change', onThemeChange);
  }, [theme]);

  const isDark =
    theme === 'dark' ||
    (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);

  return (
    <header className="top-bar">
      <div className="top-bar-left">
        <button
          type="button"
          className="mobile-menu-btn"
          onClick={onToggleSidebar}
          aria-label="Toggle Navigation"
          aria-expanded={sidebarOpen}
        >
          <Menu size={18} />
        </button>
        <span className="top-bar-title">{getPageTitle()}</span>
      </div>

      <div className="top-bar-right">
        <HeaderFaviconSearch />
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="sm:hidden"
          onClick={onOpenPalette}
          aria-label="Open search"
          icon={<Search size={15} />}
        />

        {user ? (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => setAuthModalOpen(true)}
            style={{ maxWidth: '180px' }}
            title={`${user.email} (${user.role})`}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.375rem', minWidth: 0, overflow: 'hidden' }}>
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: 'var(--font-size-xs)' }}>
                {user.email.split('@')[0]}
              </span>
              <Badge variant="neutral" withDot={false} style={{ fontSize: '10px', padding: '0 4px', flexShrink: 0 }}>
                {user.role}
              </Badge>
            </span>
          </Button>
        ) : null}

        <div className="flex items-center gap-1.5" title={`Switch to ${isDark ? 'Light' : 'Dark'} mode`}>
          <Sun size={13} style={{ color: isDark ? 'var(--text-muted)' : 'var(--accent)' }} />
          <Switch
            aria-label="Toggle dark mode"
            checked={isDark}
            onCheckedChange={(checked) => applyTheme(checked ? 'dark' : 'light')}
          />
          <Moon size={13} style={{ color: isDark ? 'var(--accent)' : 'var(--text-muted)' }} />
        </div>
      </div>

      <AuthModal isOpen={authModalOpen} onClose={() => setAuthModalOpen(false)} />
    </header>
  );
};

export default function App() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && sidebarOpen) {
        setSidebarOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [sidebarOpen]);

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <SidebarProvider>
          <div className="dashboard-layout">
            <AppSidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
            <div className="main-content">
              <TopBar
                sidebarOpen={sidebarOpen}
                onToggleSidebar={() => setSidebarOpen(prev => !prev)}
                onOpenPalette={() => setPaletteOpen(true)}
              />
              <Routes>
                <Route path="/" element={<Overview />} />
                <Route path="/workflows" element={<WorkflowsList />} />
                <Route path="/workflows/:id" element={<WorkflowDetail />} />
                <Route path="/runs" element={<RunsList />} />
                <Route path="/runs/:id" element={<RunDetail />} />
                <Route path="/workers" element={<WorkersList />} />
                <Route path="/dev-tools" element={<DevTools />} />
                <Route path="/docs" element={<Docs />} />
                <Route path="/api-keys" element={<ApiKeys />} />
                <Route path="/settings" element={<Settings />} />
              </Routes>
            </div>
            <CommandPalette isOpen={paletteOpen} onClose={() => setPaletteOpen(false)} />
          </div>
        </SidebarProvider>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

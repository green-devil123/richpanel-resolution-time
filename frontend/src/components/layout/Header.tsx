import { useLocation } from 'react-router-dom';
import { ExternalLink, Menu } from 'lucide-react';
import { NAV_ITEMS } from './navigation';
import { iconButtonClasses } from '../ui/Button';
import { API_BASE_URL } from '../../services/apiClient';

interface HeaderProps {
  onOpenMobileNav: () => void;
}

const API_DOCS_URL = API_BASE_URL.replace(/\/api\/?$/, '') + '/api-docs';

export function Header({ onOpenMobileNav }: HeaderProps) {
  const location = useLocation();
  const activeItem = NAV_ITEMS.find((item) => location.pathname.startsWith(item.to));

  return (
    <header className="flex h-16 shrink-0 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileNav}
          className={`${iconButtonClasses} md:hidden`}
          aria-label="Open navigation"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-slate-900">{activeItem?.label ?? 'Richpanel'}</p>
          <p className="hidden truncate text-xs text-slate-400 sm:block">{activeItem?.description}</p>
        </div>
      </div>

      <a
        href={API_DOCS_URL}
        target="_blank"
        rel="noreferrer"
        className="inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-slate-500 transition-colors duration-150 hover:bg-slate-100 hover:text-slate-900"
      >
        <span className="hidden sm:inline">API Docs</span>
        <ExternalLink className="h-4 w-4" aria-hidden="true" />
      </a>
    </header>
  );
}

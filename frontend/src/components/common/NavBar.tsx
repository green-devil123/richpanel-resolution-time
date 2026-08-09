import { NavLink } from 'react-router-dom';

const linkClasses = ({ isActive }: { isActive: boolean }): string =>
  `px-4 py-2 rounded-md text-sm font-medium transition-colors ${
    isActive ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
  }`;

export function NavBar() {
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
        <span className="text-lg font-bold text-slate-900">Richpanel</span>
        <nav className="flex gap-2">
          <NavLink to="/schedules" className={linkClasses}>
            Schedules
          </NavLink>
          <NavLink to="/reports" className={linkClasses}>
            Reports
          </NavLink>
        </nav>
      </div>
    </header>
  );
}

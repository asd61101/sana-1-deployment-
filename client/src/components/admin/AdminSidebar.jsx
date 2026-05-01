import {
  LayoutDashboard,
  Package,
  Receipt,
  Ship,
  TestTube2,
  Wallet,
  Upload,
} from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';

const sidebarItems = [
  { label: 'Overview', icon: LayoutDashboard, route: '/dashboard' },
  { label: 'Products', icon: Package, route: '/products' },
  { label: 'Expenses', icon: Receipt, route: '/expenses' },
  { label: 'Partner Payments', icon: Wallet, route: '/partner-payments' },
  { label: 'Sourcing & Shipping', icon: Ship, route: '/sourcing-shipping' },
  { label: 'Testing Lab', icon: TestTube2, route: '/testing-lab' },
  { label: 'Data Migration', icon: Upload, route: '/migration' },
];

export default function AdminSidebar({ isDark }) {
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <aside
      className={`hidden w-72 shrink-0 border-r xl:flex xl:flex-col ${
        isDark ? 'border-slate-800/80 bg-slate-950/80' : 'border-slate-200 bg-white'
      }`}
    >
      <div className="border-b border-inherit px-6 py-6">
        <h1 className="text-xl font-semibold">Admin Panel</h1>
      </div>

      <nav className="flex-1 space-y-1 p-3">
        {sidebarItems.map(({ label, icon: Icon, route }) => {
          const isActive = route ? location.pathname === route : false;

          return (
            <button
              key={label}
              type="button"
              onClick={() => route && navigate(route)}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition ${
                isActive
                  ? isDark
                    ? 'bg-violet-500/15 text-violet-200'
                    : 'bg-violet-50 text-violet-700'
                  : isDark
                    ? 'text-slate-300 hover:bg-slate-900 hover:text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              } ${route ? '' : 'opacity-70'}`}
            >
              <Icon className="h-4 w-4" />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>
    </aside>
  );
}

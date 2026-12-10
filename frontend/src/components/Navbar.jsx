import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { LogOut, Menu as MenuIcon, Moon, ShoppingCart, Sun, UserCircle, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useStaffOrders } from '../context/StaffOrdersContext';
import { useTheme } from '../context/ThemeContext';

const LINKS = {
  customer: [['/menu', 'Menu'], ['/orders', 'My Orders']],
  staff: [['/staff/orders', 'Orders'], ['/staff/menu', 'Menu & Stock'], ['/reports', 'Reports'], ['/feedback', 'Feedback']],
  admin: [['/reports', 'Dashboard'], ['/staff/orders', 'Orders'], ['/staff/menu', 'Menu & Stock'], ['/admin/orders', 'Transactions'], ['/feedback', 'Feedback'], ['/admin/staff', 'Staff'], ['/admin/settings', 'Settings']],
};

export default function Navbar() {
  const { user, college, logout } = useAuth();
  const { theme, toggle } = useTheme();
  const { count } = useCart();
  const { pendingCount } = useStaffOrders();
  const [open, setOpen] = useState(false);
  const nav = useNavigate();

  const group = ['student', 'faculty'].includes(user.role) ? 'customer' : user.role;
  const isCustomer = group === 'customer';
  const doLogout = () => { logout(); nav('/'); };

  const linkCls = ({ isActive }) =>
    `relative whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium ${isActive ? 'bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-300' : 'hover:bg-slate-100 dark:hover:bg-slate-800'}`;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur dark:border-slate-800 dark:bg-slate-900/90">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2.5">
        <Link to="/home" className="flex min-w-0 items-center gap-2 font-bold">
          {college?.logo ? <img src={college.logo} alt="" className="h-8 w-8 rounded object-cover" /> : <span className="text-2xl">🍽️</span>}
          <span className="truncate">{college?.name || 'Food Court'}</span>
        </Link>

        <nav className="ml-4 hidden flex-1 items-center gap-1 overflow-x-auto lg:flex">
          {LINKS[group].map(([to, label]) => (
            <NavLink key={to} to={to} className={linkCls}>
              {label}
              {label === 'Orders' && pendingCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-red-500 px-1 text-[11px] font-bold text-white">{pendingCount}</span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-1">
          {isCustomer && (
            <Link to="/cart" className="relative rounded-lg p-2 hover:bg-slate-100 dark:hover:bg-slate-800" title="Cart">
              <ShoppingCart className="h-5 w-5" />
              {count > 0 && <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-orange-500 px-1 text-[11px] font-bold text-white">{count}</span>}
            </Link>
          )}
          <button onClick={toggle} className="rounded-lg p-2 hover:bg-slate-100 dark:hover:bg-slate-800" title="Toggle theme">
            {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button>
          <Link to="/profile" className="rounded-lg p-2 hover:bg-slate-100 dark:hover:bg-slate-800" title="Profile"><UserCircle className="h-5 w-5" /></Link>
          <button onClick={doLogout} className="rounded-lg p-2 hover:bg-slate-100 dark:hover:bg-slate-800" title="Log out"><LogOut className="h-5 w-5" /></button>
          <button onClick={() => setOpen((o) => !o)} className="rounded-lg p-2 hover:bg-slate-100 dark:hover:bg-slate-800 lg:hidden">
            {open ? <X className="h-5 w-5" /> : <MenuIcon className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open && (
        <nav className="flex flex-col gap-1 border-t border-slate-200 p-3 dark:border-slate-800 lg:hidden" onClick={() => setOpen(false)}>
          {LINKS[group].map(([to, label]) => (
            <NavLink key={to} to={to} className={linkCls}>
              {label}{label === 'Orders' && pendingCount > 0 ? ` (${pendingCount} new)` : ''}
            </NavLink>
          ))}
        </nav>
      )}
    </header>
  );
}

import { Link } from 'react-router-dom';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

export default function AuthShell({ title, subtitle, children }) {
  const { theme, toggle } = useTheme();
  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <button onClick={toggle} className="absolute right-4 top-4 rounded-lg p-2 hover:bg-slate-200 dark:hover:bg-slate-800">
        {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
      </button>
      <div className="w-full max-w-md">
        <Link to="/" className="mb-6 block text-center text-3xl">🍽️</Link>
        <div className="card p-6">
          <h1 className="text-xl font-bold">{title}</h1>
          {subtitle && <p className="mb-4 mt-1 text-sm text-slate-500">{subtitle}</p>}
          {children}
        </div>
      </div>
    </div>
  );
}

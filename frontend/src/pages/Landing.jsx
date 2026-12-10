import { Link, Navigate } from 'react-router-dom';
import { Bell, Clock, Moon, ShieldCheck, Sun, Utensils } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

const features = [
  [Clock, 'Skip the queue', 'Order from your seat, pay online and get an estimated pick-up time.'],
  [Bell, 'Live updates', 'Your order moves from Pending to Preparing to Ready in real time.'],
  [ShieldCheck, 'Staff confirms', 'When the timer ends, the food court confirms the food is truly ready.'],
  [Utensils, 'Any college', 'Each college gets its own menu, staff and email-domain based access.'],
];

export default function Landing() {
  const { user } = useAuth();
  const { theme, toggle } = useTheme();
  if (user) return <Navigate to="/home" replace />;
  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
        <span className="text-lg font-bold">🍽️ Campus Food Court</span>
        <button onClick={toggle} className="rounded-lg p-2 hover:bg-slate-200 dark:hover:bg-slate-800">
          {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
        </button>
      </header>
      <section className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">Order. Wait less. <span className="text-orange-500">Collect on time.</span></h1>
        <p className="mx-auto mt-4 max-w-xl text-slate-600 dark:text-slate-400">
          A food ordering platform for college food courts. Students and faculty order ahead; the in-charge confirms every order before pick-up.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link to="/login" className="btn-primary px-6 py-3">Log in</Link>
          <Link to="/signup" className="btn-outline px-6 py-3">Student / Faculty sign up</Link>
          <Link to="/register-college" className="btn-outline px-6 py-3">Register your college</Link>
        </div>
      </section>
      <section className="mx-auto grid max-w-5xl gap-4 px-4 pb-16 sm:grid-cols-2 lg:grid-cols-4">
        {features.map(([Icon, t, d]) => (
          <div key={t} className="card">
            <Icon className="mb-2 h-6 w-6 text-orange-500" />
            <h3 className="font-semibold">{t}</h3>
            <p className="mt-1 text-sm text-slate-500">{d}</p>
          </div>
        ))}
      </section>
    </div>
  );
}

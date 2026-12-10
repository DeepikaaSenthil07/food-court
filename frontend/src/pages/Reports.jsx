import { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { PageTitle, Spinner } from '../components/ui';
import api from '../api';
import { money } from '../utils';

const COLORS = ['#f97316', '#3b82f6', '#22c55e', '#a855f7', '#ef4444', '#eab308'];
const STATUS_COLOR = { pending: '#f59e0b', preparing: '#3b82f6', ready: '#22c55e', collected: '#94a3b8', cancelled: '#ef4444' };
const axis = { stroke: '#94a3b8', fontSize: 12 };

const Panel = ({ title, children }) => (
  <div className="card"><h3 className="mb-3 font-semibold">{title}</h3><div className="h-64">{children}</div></div>
);
const NoData = () => <div className="flex h-full items-center justify-center text-sm text-slate-500">No data for this period</div>;

export default function Reports() {
  const [days, setDays] = useState(30);
  const [d, setD] = useState(null);

  useEffect(() => {
    setD(null);
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    api.get('/reports/summary', { params: { days, tz } }).then((r) => setD(r.data)).catch(() => {});
  }, [days]);

  if (!d) return <Spinner />;
  const hours = Array.from({ length: 24 }, (_, h) => ({ hour: `${h}:00`, orders: d.byHour.find((x) => x.hour === h)?.orders || 0 }));
  const peak = hours.reduce((a, b) => (b.orders > a.orders ? b : a), hours[0]);
  const t = d.totals;
  const kpis = [
    ['Orders', t.orders], ['Revenue', money(t.revenue)], ['Avg order value', money(t.avgOrderValue)],
    ['Active customers', t.activeCustomers], ['Registered students', t.students], ['Registered faculty', t.faculty],
    ['Failed payments', t.failedPayments], ['Avg rating', d.feedback.count ? `${d.feedback.avg.toFixed(1)} ★` : '-'],
  ];
  const tip = { contentStyle: { borderRadius: 8, fontSize: 12 } };

  return (
    <>
      <PageTitle right={
        <select className="input w-auto" value={days} onChange={(e) => setDays(Number(e.target.value))}>
          <option value={7}>Last 7 days</option><option value={30}>Last 30 days</option><option value={90}>Last 90 days</option>
        </select>
      }>Reports & analytics</PageTitle>

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {kpis.map(([k, v]) => <div key={k} className="card"><p className="text-xs text-slate-500">{k}</p><p className="text-2xl font-bold">{v}</p></div>)}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Orders & revenue per day">
          {d.byDay.length ? (
            <ResponsiveContainer><LineChart data={d.byDay}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.3} /><XAxis dataKey="date" {...axis} /><YAxis yAxisId="o" allowDecimals={false} {...axis} /><YAxis yAxisId="r" orientation="right" {...axis} />
              <Tooltip {...tip} /><Legend />
              <Line yAxisId="o" type="monotone" dataKey="orders" stroke="#f97316" strokeWidth={2} />
              <Line yAxisId="r" type="monotone" dataKey="revenue" stroke="#3b82f6" strokeWidth={2} />
            </LineChart></ResponsiveContainer>
          ) : <NoData />}
        </Panel>

        <Panel title={`Peak hours${t.orders ? ` (busiest: ${peak.hour})` : ''}`}>
          {t.orders ? (
            <ResponsiveContainer><BarChart data={hours}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.3} /><XAxis dataKey="hour" interval={2} {...axis} /><YAxis allowDecimals={false} {...axis} /><Tooltip {...tip} />
              <Bar dataKey="orders" fill="#f97316" radius={[4, 4, 0, 0]} />
            </BarChart></ResponsiveContainer>
          ) : <NoData />}
        </Panel>

        <Panel title="Top items (quantity sold)">
          {d.topItems.length ? (
            <ResponsiveContainer><BarChart data={d.topItems} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" opacity={0.3} /><XAxis type="number" allowDecimals={false} {...axis} /><YAxis type="category" dataKey="name" width={110} {...axis} /><Tooltip {...tip} />
              <Bar dataKey="qty" fill="#22c55e" radius={[0, 4, 4, 0]} />
            </BarChart></ResponsiveContainer>
          ) : <NoData />}
        </Panel>

        <div className="grid gap-4 sm:grid-cols-2">
          <Panel title="Veg vs non-veg">
            {d.veg.length ? (
              <ResponsiveContainer><PieChart><Pie data={d.veg} dataKey="value" nameKey="name" outerRadius={70} label>
                {d.veg.map((v, i) => <Cell key={i} fill={v.name === 'Veg' ? '#22c55e' : '#ef4444'} />)}
              </Pie><Tooltip {...tip} /><Legend /></PieChart></ResponsiveContainer>
            ) : <NoData />}
          </Panel>
          <Panel title="Order status">
            {d.byStatus.length ? (
              <ResponsiveContainer><PieChart><Pie data={d.byStatus} dataKey="value" nameKey="name" outerRadius={70} label>
                {d.byStatus.map((s, i) => <Cell key={i} fill={STATUS_COLOR[s.name] || COLORS[i % COLORS.length]} />)}
              </Pie><Tooltip {...tip} /><Legend /></PieChart></ResponsiveContainer>
            ) : <NoData />}
          </Panel>
        </div>
      </div>
      <p className="mt-4 text-xs text-slate-500">Dashboards are built in-app with Recharts. A live Power BI embed needs a Microsoft Power BI licence.</p>
    </>
  );
}

import { useEffect, useState } from 'react';
import { Empty, PageTitle, Spinner, Stars } from '../components/ui';
import api from '../api';
import { dt } from '../utils';

export default function Feedback() {
  const [type, setType] = useState('');
  const [data, setData] = useState(null);

  useEffect(() => {
    setData(null);
    api.get('/feedback', { params: { type } }).then((r) => setData(r.data)).catch(() => setData({ list: [], summary: {} }));
  }, [type]);

  return (
    <>
      <PageTitle right={
        <select className="input w-auto" value={type} onChange={(e) => setType(e.target.value)}>
          <option value="">All feedback</option>
          <option value="positive">Positive (4-5★)</option>
          <option value="negative">Negative (1-2★)</option>
        </select>
      }>Customer feedback</PageTitle>
      {!data ? <Spinner /> : (
        <>
          <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[['Average rating', data.summary.count ? data.summary.avg.toFixed(1) : '-'], ['Total reviews', data.summary.count ?? 0], ['Positive', data.summary.positive ?? 0], ['Negative', data.summary.negative ?? 0]].map(([k, v]) => (
              <div key={k} className="card"><p className="text-xs text-slate-500">{k}</p><p className="text-2xl font-bold">{v}</p></div>
            ))}
          </div>
          {!data.list.length ? <Empty>No feedback yet.</Empty> : (
            <div className="space-y-3">
              {data.list.map((f) => (
                <div key={f._id} className="card">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Stars value={f.rating} size="h-4 w-4" />
                    <span className="text-xs text-slate-500">Order #{f.orderNumber} · {f.customerName} · {dt(f.createdAt)}</span>
                  </div>
                  {f.comment && <p className="mt-2 text-sm">{f.comment}</p>}
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </>
  );
}

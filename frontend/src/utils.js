import { useEffect, useState } from 'react';

export const money = (n) => `₹${Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
export const dt = (d) => new Date(d).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
export const mmss = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
export const unitPrice = (l) => l.price + (l.addOns || []).reduce((a, x) => a + x.price, 0);
export const lineTotal = (l) => unitPrice(l) * l.qty;

export function beep() {
  try {
    const C = window.AudioContext || window.webkitAudioContext;
    const ctx = new C();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.connect(g); g.connect(ctx.destination);
    o.frequency.value = 880; g.gain.value = 0.1;
    o.start(); o.stop(ctx.currentTime + 0.25);
  } catch { /* audio blocked until user interacts */ }
}

// Seconds remaining until an ISO timestamp (never below 0)
export function useCountdown(target) {
  const calc = () => (target ? Math.max(0, Math.ceil((new Date(target) - Date.now()) / 1000)) : 0);
  const [s, setS] = useState(calc);
  useEffect(() => {
    setS(calc());
    const id = setInterval(() => setS(calc()), 1000);
    return () => clearInterval(id);
  }, [target]);
  return s;
}

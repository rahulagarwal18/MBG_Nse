// Day-by-day P&L of the automated paper desk (net of charges). Public, read-only, CORS-enabled
// so the projects hub can show every desk on one board.
import { loadState, dailyPnl } from '../lib/engine.js';
import { getClock } from '../lib/market.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') return res.status(204).end();
  try {
    const [state, clock] = await Promise.all([loadState(), getClock().catch(() => null)]);
    const fx = state.fx || 1;
    const days = dailyPnl(state);
    let eq = state.cash, open = 0;
    for (const p of state.positions) { const q = p.qty ?? p.shares, px = p.last ?? p.entry; eq += q * px; open += (px - p.entry) * q; }
    const today = clock?.sessionDate || null;
    const d = days.find(x => x.date === today);
    const r2 = n => Math.round(n * 100) / 100;
    return res.status(200).json({
      desk: state.market === 'NSE' ? 'NSE' : 'US', currency: state.currency || 'USD', fx,
      mode: 'auto', paused: !!state.paused, marketOpen: !!clock?.isOpen,
      startUsd: state.startUsd || state.startCash / fx, equityUsd: r2(eq / fx), totalUsd: r2((eq - state.startCash) / fx),
      today: { date: today, realized: d?.net || 0, open: r2(open), net: r2((d?.net || 0) + open), netUsd: r2(((d?.net || 0) + open) / fx), trades: d?.trades || 0, wins: d?.wins || 0, openPositions: state.positions.length },
      days, lastTick: state.lastTick, createdAt: state.createdAt,
    });
  } catch (e) {
    return res.status(500).json({ error: String(e?.message || e) });
  }
}

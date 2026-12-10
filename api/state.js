import { loadState, publicState, CONFIG } from '../lib/engine.js';
import { getClock } from '../lib/market.js';

import daily from '../lib/daily-api.js';
import control from '../lib/control-api.js';

// /api/daily and /api/control are rewritten here (Hobby plan: max 12 functions per deployment).
export default async function handler(req, res) {
  if (req.query?.view === 'daily') return daily(req, res);
  if (req.query?.view === 'control') return control(req, res);
  try {
    const [state, clock] = await Promise.all([loadState(), getClock().catch(() => null)]);
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json({ state: publicState(state), clock, config: CONFIG });
  } catch (e) {
    return res.status(500).json({ error: String(e?.message || e) });
  }
}

// Minimal fake Supabase (auth + REST) for local end-to-end testing only.
const http = require('http');
const log = [];
const user = { id: '11111111-1111-4111-8111-111111111111', aud: 'authenticated', role: 'authenticated', email: 'ada@example.com', user_metadata: { name: 'Ada' }, app_metadata: {}, created_at: new Date().toISOString() };
const tables = { user_preferences: process.env.RETURNING ? [{ data: { name: 'Ada', closingTime: '18:00', workdays: [1,2,3,4,5], budget: null, dislikes: [], favourites: [], usualIngredients: [], remindersEnabled: false, timezone: 'Africa/Lagos', updatedAt: '2026-12-01T00:00:00.000Z' }, updated_at: '2026-12-01T00:00:00.000Z' }] : [], dinner_decisions: [], user_profiles: [] };
http.createServer((req, res) => {
  let body = ''; req.on('data', c => body += c); req.on('end', () => {
    const url = new URL(req.url, 'http://x');
    res.setHeader('Access-Control-Allow-Origin', '*'); res.setHeader('Access-Control-Allow-Headers', '*'); res.setHeader('Access-Control-Allow-Methods', '*');
    res.setHeader('Content-Type', 'application/json');
    if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
    log.push(`${req.method} ${url.pathname}${url.search} ${body.slice(0, 200)}`);
    if (url.pathname === '/__log') return res.end(JSON.stringify(log));
    if (url.pathname === '/auth/v1/otp') {
      const b = JSON.parse(body || '{}');
      if (b.create_user === false && b.email !== 'ada@example.com') { res.writeHead(422); return res.end(JSON.stringify({ code: 'otp_disabled', msg: 'Signups not allowed for otp', error_code: 'otp_disabled' })); }
      return res.end('{}');
    }
    if (url.pathname === '/auth/v1/user') return res.end(JSON.stringify(user));
    if (url.pathname === '/auth/v1/logout') { res.writeHead(204); return res.end(); }
    const m = url.pathname.match(/^\/rest\/v1\/(\w+)/);
    if (m) {
      const t = tables[m[1]] || [];
      if (req.method === 'GET') { const acceptsObj = (req.headers.accept || '').includes('vnd.pgrst.object'); return res.end(JSON.stringify(acceptsObj ? (t[0] || null) : t)); }
      if (req.method === 'POST' || req.method === 'PATCH') { res.writeHead(201); return res.end('[]'); }
    }
    res.writeHead(404); res.end('{}');
  });
}).listen(54321, '127.0.0.1', () => console.log('mock on 54321'));

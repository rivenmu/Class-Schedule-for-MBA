// 用户偏好：登录后跨设备记忆（目前只有「所在班级」）。整份 JSON 覆盖，4KB 上限。
// ponytail: 一张表一行一用户，不做字段级合并；前端读整份、写整份。
const { Router } = require('express');

const MAX_PREFS_BYTES = 4096;

function byteLength(value) {
  return Buffer.byteLength(JSON.stringify(value), 'utf8');
}

function makePrefsRouter(pool) {
  const r = Router();
  const ah = (fn) => (req, res, next) => fn(req, res, next).catch(next);

  r.get('/', ah(async (req, res) => {
    const { rows } = await pool.query(
      'SELECT data, updated_at FROM user_prefs WHERE user_sub=$1', [req.userSub]);
    res.set('Cache-Control', 'no-store, max-age=0');
    if (!rows.length) return res.json({ ok: true, data: null, updated_at: null });
    res.json({ ok: true, data: rows[0].data, updated_at: rows[0].updated_at });
  }));

  r.put('/', ah(async (req, res) => {
    const data = req.body && req.body.data;
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      return res.status(400).json({ ok: false, error: 'bad_request' });
    }
    if (byteLength(data) > MAX_PREFS_BYTES) {
      return res.status(413).json({ ok: false, error: 'too_large' });
    }
    const { rows } = await pool.query(
      `INSERT INTO user_prefs(user_sub, data, updated_at) VALUES ($1, $2::jsonb, now())
       ON CONFLICT (user_sub) DO UPDATE SET data=EXCLUDED.data, updated_at=now()
       RETURNING updated_at`,
      [req.userSub, JSON.stringify(data)]);
    res.json({ ok: true, updated_at: rows[0].updated_at });
  }));

  return r;
}

module.exports = { makePrefsRouter, MAX_PREFS_BYTES };

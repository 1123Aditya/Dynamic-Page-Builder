import express from 'express';
import { db } from '../utils/db.js';
import { ensureAuth } from '../middleware/auth.js';
import { validatePayload } from '../services/validationService.js';

const router = express.Router();

router.use(ensureAuth);

router.get('/dashboard', async (req, res) => {
  const [pages] = await db.query('SELECT * FROM pages WHERE is_visible=1 ORDER BY page_name ASC');
  res.render('user/dashboard', { pages });
});

router.get('/p/:route', async (req, res) => {
  const route = '/' + req.params.route;
  const [[page]] = await db.query('SELECT * FROM pages WHERE route=?', [route]);
  if (!page) return res.status(404).send('Page not found');
  const [fields] = await db.query('SELECT * FROM fields WHERE page_id=? ORDER BY id ASC', [page.id]);
  const [rows] = await db.query(`SELECT * FROM \`${page.table_name}\` ORDER BY 1 DESC`).catch(()=>[[]]);
  res.render('user/page_view', { page, fields, rows });
});

router.post('/p/:route', async (req, res) => {
  const route = '/' + req.params.route;
  const [[page]] = await db.query('SELECT * FROM pages WHERE route=?', [route]);
  if (!page) return res.status(404).send('Page not found');
  const [fields] = await db.query('SELECT * FROM fields WHERE page_id=? ORDER BY id ASC', [page.id]);

  const { ok, errors } = validatePayload(fields, req.body);
  if (!ok) {
    req.flash('error', Object.values(errors).join(', '));
    return res.redirect(`/p${route}`);
  }

  // Buield inert
  const cols = [];
  const vals = [];
  const qs = [];
  for (const f of fields) {
    if (f.is_primary_key) continue; 
    let v = req.body[f.field_name];
    if (f.field_type === 'checkbox') v = v ? 1 : 0;
    cols.push('`'+f.field_name+'`');
    vals.push(v ?? null);
    qs.push('?');
  }
  await db.query(`INSERT INTO \`${page.table_name}\` (${cols.join(',')}) VALUES (${qs.join(',')})`, vals);
  req.flash('success', 'Record created');
  res.redirect(`/p${route}`);
});

router.post('/p/:route/:id/delete', async (req, res) => {
  const route = '/' + req.params.route;
  const [[page]] = await db.query('SELECT * FROM pages WHERE route=?', [route]);
  const id = req.params.id;
  try {
    await db.query(`DELETE FROM \`${page.table_name}\` WHERE id=?`, [id]);
    req.flash('success','Record deleted');
  } catch (e) {
    req.flash('error','Delete failed');
  }
  res.redirect(`/p${req.params.route}`);
});

export default router;

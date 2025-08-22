import express from 'express';
import slugify from 'slugify';
import { db } from '../utils/db.js';
import { ensureAdmin } from '../middleware/auth.js';
import { createOrUpdatePhysicalTable } from '../services/schemaService.js';

const router = express.Router();

router.use(ensureAdmin);

router.get('/', async (req, res) => {
  const [pages] = await db.query('SELECT * FROM pages ORDER BY id DESC');
  res.render('admin/index', { pages });
});

router.post('/pages', async (req, res) => {
  const { page_name, page_description } = req.body;
  const route = '/' + slugify(page_name, { lower: true });
  const table_name = slugify(page_name, { lower: true, strict: true }).replace(/-/g,'_');
  try {
    const [dup] = await db.query('SELECT id FROM pages WHERE route=? OR table_name=?', [route, table_name]);
    let tn = table_name, rt = route;
    let i = 1;
    while (dup.length) {
      tn = `${table_name}_${i}`;
      rt = `${route}_${i}`;
      const [d2] = await db.query('SELECT id FROM pages WHERE route=? OR table_name=?', [rt, tn]);
      if (!d2.length) break;
      i++;
    }
    const [result] = await db.query('INSERT INTO pages(page_name,page_description,route,table_name) VALUES (?,?,?,?)',
      [page_name, page_description, rt, tn]);
    req.flash('success', 'Page created. Now add fields.');
    res.redirect(`/admin/pages/${result.insertId}`);
  } catch (e) {
    req.flash('error', e.message);
    res.redirect('/admin');
  }
});

router.get('/pages/:id', async (req, res) => {
  const id = req.params.id;
  const [[page]] = await db.query('SELECT * FROM pages WHERE id=?', [id]);
  const [fields] = await db.query('SELECT * FROM fields WHERE page_id=? ORDER BY id ASC', [id]);
  res.render('admin/page_edit', { page, fields });
});

router.post('/pages/:id/fields', async (req, res) => {
  const page_id = req.params.id;
  const f = req.body;
  const validation_rules = f.validation_rules ? JSON.parse(f.validation_rules) : null;
  await db.query(`INSERT INTO fields(page_id,field_name,field_label,field_type,default_value,is_primary_key,is_foreign_key,ref_table,ref_column,is_indexed,is_used_for_stats,is_used_for_search,is_required,validation_rules,success_message,failure_message,field_description)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    [page_id, f.field_name, f.field_label, f.field_type, f.default_value || null, f.is_primary_key?1:0, f.is_foreign_key?1:0,
      f.ref_table||null, f.ref_column||null, f.is_indexed?1:0, f.is_used_for_stats?1:0, f.is_used_for_search?1:0, f.is_required?1:0,
      validation_rules, f.success_message||null, f.failure_message||null, f.field_description||null]);
  await createOrUpdatePhysicalTable(page_id);
  req.flash('success','Field added and table synced');
  res.redirect(`/admin/pages/${page_id}`);
});

router.post('/pages/:id/sync', async (req, res) => {
  await createOrUpdatePhysicalTable(req.params.id);
  req.flash('success','Table synchronized with fields');
  res.redirect(`/admin/pages/${req.params.id}`);
});

router.post('/pages/:id/visibility', async (req, res) => {
  const { is_visible } = req.body;
  await db.query('UPDATE pages SET is_visible=? WHERE id=?', [is_visible ? 1 : 0, req.params.id]);
  res.redirect(`/admin/pages/${req.params.id}`);
});

export default router;

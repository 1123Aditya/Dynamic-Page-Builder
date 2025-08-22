import express from 'express';
import bcrypt from 'bcryptjs';
import { db } from '../utils/db.js';

const router = express.Router();

router.get('/login', (req, res) => {
  res.render('auth/login');
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  const [rows] = await db.query('SELECT * FROM users WHERE email=?', [email]);
  const user = rows[0];
  if (!user) { req.flash('error', 'Invalid credentials'); return res.redirect('/login'); }
  const ok = await bcrypt.compare(password, user.password_hash);
  if (!ok) { req.flash('error', 'Invalid credentials'); return res.redirect('/login'); }
  req.session.user = { id: user.id, name: user.name, role: user.role, email: user.email };
  res.redirect(user.role === 'admin' ? '/admin' : '/dashboard');
});

router.get('/logout', (req, res) => {
  req.session.destroy(() => res.redirect('/login'));
});

export default router;

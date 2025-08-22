import bcrypt from 'bcryptjs';
import { db } from '../src/utils/db.js';

async function seed() {
  await db.query("INSERT IGNORE INTO users(name,email,password_hash,role) VALUES (?,?,?,?)",
    ['Admin','admin@example.com', await bcrypt.hash('Admin@123', 10), 'admin']);
  await db.query("INSERT IGNORE INTO users(name,email,password_hash,role) VALUES (?,?,?,?)",
    ['User','user@example.com', await bcrypt.hash('User@123', 10), 'user']);
  console.log('Seeded users: admin@example.com / Admin@123, user@example.com / User@123');
  process.exit(0);
}

seed().catch(e => { console.error(e); process.exit(1); });

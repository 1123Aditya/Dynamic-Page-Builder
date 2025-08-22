import { db } from '../utils/db.js';

function sqlTypeFor(field) {
  switch (field.field_type) {
    case 'number': return 'INT';
    case 'date': return 'DATE';
    case 'textarea': return 'TEXT';
    case 'checkbox': return 'TINYINT(1)';
    case 'email': return 'VARCHAR(160)';
    case 'select': return 'VARCHAR(120)';
    case 'text':
    default: return 'VARCHAR(255)';
  }
}

export async function createOrUpdatePhysicalTable(pageId) {
  const [[page]] = await db.query('SELECT * FROM pages WHERE id=?', [pageId]);
  const [fields] = await db.query('SELECT * FROM fields WHERE page_id=?', [pageId]);
  if (!page) throw new Error('Page not found');
  const table = page.table_name;

  
  const hasPK = fields.some(f => f.is_primary_key === 1);
  let createCols = [];
  if (!hasPK) {
    createCols.push('id INT AUTO_INCREMENT PRIMARY KEY');
  }
  for (const f of fields) {
    let col = `\`${f.field_name}\` ${sqlTypeFor(f)} ${f.is_required ? 'NOT NULL' : 'NULL'}`;
    if (f.default_value != null && f.default_value !== '') {
      col += ` DEFAULT ${['INT','TINYINT(1)'].includes(sqlTypeFor(f)) ? f.default_value : db.escape(f.default_value)}`;
    }
    if (f.is_primary_key) col += ' PRIMARY KEY';
    createCols.push(col);
  }
  await db.query(`CREATE TABLE IF NOT EXISTS \`${table}\` (${createCols.join(',')}) ENGINE=InnoDB;`);

 
  const [cols] = await db.query(`SHOW COLUMNS FROM \`${table}\``);
  const existing = new Set(cols.map(c => c.Field));
  for (const f of fields) {
    if (!existing.has(f.field_name)) {
      await db.query(`ALTER TABLE \`${table}\` ADD COLUMN \`${f.field_name}\` ${sqlTypeFor(f)} ${f.is_required ? 'NOT NULL' : 'NULL'}`);
    }
    if (f.is_indexed && !cols.find(c => c.Field === f.field_name && c.Key in ('MUL','PRI','UNI'))) {
      await db.query(`CREATE INDEX idx_${table}_${f.field_name} ON \`${table}\`(\`${f.field_name}\`)`);
    }
  }
}

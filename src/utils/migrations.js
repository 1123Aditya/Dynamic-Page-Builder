import { db } from './db.js';

export async function ensureCoreTables() {
  await db.query(`
    CREATE TABLE IF NOT EXISTS users (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      email VARCHAR(120) NOT NULL UNIQUE,
      password_hash VARCHAR(255) NOT NULL,
      role ENUM('admin','user') NOT NULL DEFAULT 'user',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS pages (
      id INT AUTO_INCREMENT PRIMARY KEY,
      page_name VARCHAR(120) NOT NULL,
      page_description TEXT,
      route VARCHAR(120) NOT NULL UNIQUE,
      table_name VARCHAR(120) NOT NULL UNIQUE,
      is_visible TINYINT(1) NOT NULL DEFAULT 1,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS fields (
      id INT AUTO_INCREMENT PRIMARY KEY,
      page_id INT NOT NULL,
      field_name VARCHAR(120) NOT NULL,
      field_label VARCHAR(120) NOT NULL,
      field_type ENUM('text','textarea','number','date','select','checkbox','email') NOT NULL DEFAULT 'text',
      default_value VARCHAR(255) NULL,
      is_primary_key TINYINT(1) NOT NULL DEFAULT 0,
      is_foreign_key TINYINT(1) NOT NULL DEFAULT 0,
      ref_table VARCHAR(120) NULL,
      ref_column VARCHAR(120) NULL,
      is_indexed TINYINT(1) NOT NULL DEFAULT 0,
      is_used_for_stats TINYINT(1) NOT NULL DEFAULT 0,
      is_used_for_search TINYINT(1) NOT NULL DEFAULT 1,
      is_required TINYINT(1) NOT NULL DEFAULT 0,
      validation_rules JSON NULL,
      success_message VARCHAR(255) NULL,
      failure_message VARCHAR(255) NULL,
      field_description VARCHAR(255) NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
    );
  `);
}

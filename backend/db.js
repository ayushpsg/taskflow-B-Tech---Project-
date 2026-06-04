require('dotenv').config();
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

// Parse DATABASE_URL or use individual env vars
const DATABASE_URL = process.env.DATABASE_URL || 'mysql://root:ayush@127.0.0.1:3306/taskflow';

function parseDbUrl(url) {
  try {
    const u = new URL(url);
    return {
      host: u.hostname || '127.0.0.1',
      port: parseInt(u.port) || 3306,
      user: u.username || 'root',
      password: u.password || 'ayush',
      database: u.pathname.replace('/', '') || 'taskflow',
    };
  } catch {
    return {
      host: '127.0.0.1',
      port: 3306,
      user: 'root',
      password: 'ayush',
      database: 'taskflow',
    };
  }
}

const dbConfig = parseDbUrl(DATABASE_URL);

let pool;

async function getPool() {
  if (pool) return pool;

  // First try connecting without a database to auto-create it
  try {
    const tempConn = await mysql.createConnection({
      host: dbConfig.host,
      port: dbConfig.port,
      user: dbConfig.user,
      password: dbConfig.password,
    });
    await tempConn.query(`CREATE DATABASE IF NOT EXISTS \`${dbConfig.database}\``);
    await tempConn.end();
    console.log(`[db] Database \`${dbConfig.database}\` ensured.`);
  } catch (err) {
    console.error('[db] Could not auto-create database:', err.message);
    throw err;
  }

  // Now create the real pool connected to the database
  pool = mysql.createPool({
    host: dbConfig.host,
    port: dbConfig.port,
    user: dbConfig.user,
    password: dbConfig.password,
    database: dbConfig.database,
    multipleStatements: true,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
  });

  return pool;
}

const db = {
  async execute({ sql, args }) {
    const p = await getPool();
    const [rows] = await p.query(sql, args || []);
    return { rows };
  },
  async executeMultiple(sql) {
    const p = await getPool();
    await p.query(sql);
  },
};

const DEMO_EMAIL = 'ayush123@gmail.com';
const DEMO_PASSWORD = 'ayush';
const DEMO_NAME = 'Ayush';

async function ensureDemoUser() {
  const normalizedEmail = DEMO_EMAIL.toLowerCase().trim();
  const existing = await db.execute({
    sql: 'SELECT id, password, name FROM users WHERE email = ?',
    args: [normalizedEmail],
  });

  const hashedPassword = await bcrypt.hash(DEMO_PASSWORD, 12);

  if (existing.rows.length === 0) {
    await db.execute({
      sql: 'INSERT INTO users (id, name, email, password) VALUES (?, ?, ?, ?)',
      args: [uuidv4(), DEMO_NAME, normalizedEmail, hashedPassword],
    });
    console.log(`[auth] demo user created: ${normalizedEmail}`);
    return;
  }

  const demoUser = existing.rows[0];
  const hasExpectedPassword = await bcrypt.compare(DEMO_PASSWORD, demoUser.password);

  if (!hasExpectedPassword || demoUser.name !== DEMO_NAME) {
    await db.execute({
      sql: 'UPDATE users SET name = ?, password = ? WHERE id = ?',
      args: [DEMO_NAME, hashedPassword, demoUser.id],
    });
    console.log(`[auth] demo user password reset: ${normalizedEmail}`);
  }
}

async function initDB() {
  await db.executeMultiple(`
    CREATE TABLE IF NOT EXISTS users (
      id VARCHAR(255) PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      email VARCHAR(255) UNIQUE NOT NULL,
      password VARCHAR(255) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS projects (
      id VARCHAR(255) PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      description TEXT,
      admin_id VARCHAR(255) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (admin_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS project_members (
      project_id VARCHAR(255) NOT NULL,
      user_id VARCHAR(255) NOT NULL,
      role VARCHAR(50) DEFAULT 'member',
      joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (project_id, user_id),
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS tasks (
      id VARCHAR(255) PRIMARY KEY,
      project_id VARCHAR(255) NOT NULL,
      title VARCHAR(255) NOT NULL,
      description TEXT,
      due_date VARCHAR(255),
      priority VARCHAR(50) DEFAULT 'medium',
      status VARCHAR(50) DEFAULT 'todo',
      assignee_id VARCHAR(255),
      created_by VARCHAR(255) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
      FOREIGN KEY (assignee_id) REFERENCES users(id),
      FOREIGN KEY (created_by) REFERENCES users(id)
    );
  `);
  await ensureDemoUser();
  console.log('[db] Database initialized successfully.');
}

module.exports = { db, initDB };

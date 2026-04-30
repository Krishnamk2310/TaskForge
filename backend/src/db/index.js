import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pg;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

export default {
  async connect() {
    await pool.query('SELECT 1');
    console.log('Database connected');
  },
  query: (text, params) => pool.query(text, params),
  getClient: () => pool.connect(),
};

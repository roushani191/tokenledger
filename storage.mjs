import { DatabaseSync } from 'node:sqlite';
import pg from 'pg';

const tables = [
  'CREATE TABLE IF NOT EXISTS reports (id TEXT PRIMARY KEY, payload TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS leads (report_id TEXT NOT NULL REFERENCES reports(id), email TEXT NOT NULL, company TEXT NOT NULL, role TEXT NOT NULL, band TEXT NOT NULL, alerts INTEGER NOT NULL, call_requested INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(report_id, email))',
  'CREATE TABLE IF NOT EXISTS counters (scope TEXT NOT NULL, bucket TEXT NOT NULL, count INTEGER NOT NULL, PRIMARY KEY(scope, bucket))'
];

export async function openStorage(url, filename) {
  const pool = url ? new pg.Pool({connectionString:url,max:8,connectionTimeoutMillis:5000}) : null;
  const local = pool ? null : new DatabaseSync(filename);
  if (local) local.exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL;');
  async function query(sql, parameters = []) {
    if (pool) return (await pool.query(sql,parameters)).rows;
    return local.prepare(sql.replace(/\$\d+/g,'?')).all(...parameters);
  }
  for (const sql of tables) {
    if (pool) await pool.query(sql);
    else local.exec(sql);
  }
  return {
    async increment(scope,bucket,limit) {
      const rows = await query(
        'INSERT INTO counters (scope,bucket,count) VALUES ($1,$2,1) ON CONFLICT (scope,bucket) DO UPDATE SET count=counters.count+1 WHERE counters.count < $3 RETURNING count',
        [scope,bucket,limit]);
      return rows.length === 1;
    },
    async saveReport(id,report) {
      await query('INSERT INTO reports (id,payload) VALUES ($1,$2) RETURNING id',[id,JSON.stringify(report)]);
    },
    async findReport(id) {
      const [row] = await query('SELECT payload FROM reports WHERE id=$1',[id]);
      return row ? JSON.parse(row.payload) : null;
    },
    async saveLead(id,lead) {
      await query('INSERT INTO leads (report_id,email,company,role,band,alerts,call_requested) VALUES ($1,$2,$3,$4,$5,$6,$7) ON CONFLICT (report_id,email) DO UPDATE SET company=excluded.company, role=excluded.role, band=excluded.band, alerts=excluded.alerts, call_requested=excluded.call_requested RETURNING report_id',
        [id,lead.email,lead.company,lead.role,lead.band,Number(lead.alerts),Number(lead.call)]);
    },
    async close() {
      if (pool) await pool.end();
      else local.close();
    }
  };
}

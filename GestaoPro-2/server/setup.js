import { pool } from './db.js'
import { hashPassword } from './auth.js'
import { readFile } from 'node:fs/promises'
const email=process.env.ADMIN_EMAIL?.trim().toLowerCase(), senha=process.env.ADMIN_PASSWORD
try {
 if(!email || !senha || senha.length<12 || senha.includes('ALTERE_')) throw Error('Configure ADMIN_EMAIL e ADMIN_PASSWORD (12+ caracteres, sem placeholder).')
 const c=await pool.connect()
 try { await c.query('BEGIN'); await c.query(await readFile(new URL('../database/schema.sql',import.meta.url),'utf8')); await c.query('INSERT INTO usuarios(email,senha_hash) VALUES($1,$2) ON CONFLICT(email) DO NOTHING',[email,hashPassword(senha)]); await c.query('COMMIT'); console.log('Banco e administrador preparados. Senha existente preservada.') } catch(e){await c.query('ROLLBACK');throw e} finally{c.release()}
} catch(e){console.error(e.message);process.exitCode=1} finally{await pool.end()}

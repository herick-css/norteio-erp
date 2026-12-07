import 'dotenv/config'
import pg from 'pg'
// Datas sem conversão de fuso; valores NUMERIC permanecem strings exatas.
pg.types.setTypeParser(1082, v => v)
export const pool = new pg.Pool({host:process.env.DB_HOST||'localhost',port:Number(process.env.DB_PORT||5432),database:process.env.DB_NAME||'gestaopro',user:process.env.DB_USER||'gestaopro',password:process.env.DB_PASSWORD,max:5,connectionTimeoutMillis:5000,idleTimeoutMillis:30000})
pool.on('error', e => console.error('Conexão ociosa:', e.message))

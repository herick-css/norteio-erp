import express from 'express'
import helmet from 'helmet'
import cookieParser from 'cookie-parser'
import rateLimit from 'express-rate-limit'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import {pool} from './db.js'
import {digest,newToken,verifyPassword,hashPassword} from './auth.js'
const app=express(), production=process.env.NODE_ENV==='production'
if(process.env.TRUST_PROXY==='1') app.set('trust proxy',1)
app.disable('x-powered-by')
app.use(helmet({contentSecurityPolicy:{directives:{styleSrc:["'self'","'unsafe-inline'"],scriptSrc:["'self'"],upgradeInsecureRequests:production?[]:null}},strictTransportSecurity:production?undefined:false}))
app.use(express.json({limit:'64kb'}),cookieParser())
const wrap=fn=>(req,res,next)=>Promise.resolve(fn(req,res,next)).catch(next)
const fail=(status,message)=>{throw Object.assign(new Error(message),{status})}
const q=(sql,params=[])=>pool.query(sql,params)
const cookie={httpOnly:true,secure:production,sameSite:'strict',path:'/',maxAge:8*3600000}
// Rejeita requisições de escrita de outras origens; JSON não aceita formulários cross-site.
app.use('/api',(req,res,next)=>{res.set('Cache-Control','no-store');if(!['GET','HEAD','OPTIONS'].includes(req.method)){if(req.get('sec-fetch-site')==='cross-site') return res.status(403).json({erro:'Origem não permitida'});if(!req.is('application/json'))return res.status(415).json({erro:'Use JSON'});}next()})
app.get('/api/health',wrap(async(req,res)=>{await q('SELECT 1');res.json({ok:true})}))
const dummy=hashPassword('senha-inexistente')
app.post('/api/login',rateLimit({windowMs:15*60000,limit:10,standardHeaders:true,legacyHeaders:false,message:{erro:'Muitas tentativas. Tente novamente mais tarde.'}}),wrap(async(req,res)=>{
 const {email,senha}=req.body||{};if(typeof email!=='string'||typeof senha!=='string'||senha.length>256)fail(400,'Credenciais inválidas');
 const {rows:[u]}=await q('SELECT * FROM usuarios WHERE email=$1',[email.trim().toLowerCase()]);if(!verifyPassword(senha,u?.senha_hash||dummy)||!u)fail(401,'E-mail ou senha incorretos');
 const token=newToken();await q('DELETE FROM sessoes WHERE expira<=now()');await q("INSERT INTO sessoes(token_hash,usuario_id,expira) VALUES($1,$2,now()+interval '8 hours')",[digest(token),u.id]);res.cookie('gp_session',token,cookie).json({ok:true})
}))
app.use('/api',wrap(async(req,res,next)=>{const token=req.cookies.gp_session;if(typeof token!=='string'||!/^[a-f0-9]{64}$/.test(token))fail(401,'Faça login');const {rowCount}=await q('SELECT 1 FROM sessoes WHERE token_hash=$1 AND expira>now()',[digest(token)]);if(!rowCount)fail(401,'Sessão expirada');req.token=token;next()}))
app.get('/api/session',(req,res)=>res.json({ok:true}))
app.post('/api/logout',wrap(async(req,res)=>{await q('DELETE FROM sessoes WHERE token_hash=$1',[digest(req.token)]);const {maxAge,...opts}=cookie;res.clearCookie('gp_session',opts).json({ok:true})}))
const txt=(v,max=255,optional=false)=>{if(typeof v!=='string'||v.trim().length>max||(!optional&&!v.trim()))fail(400,'Campo de texto inválido');return v.trim()}
const int=(v,min=0)=>{if(typeof v!=='number'||!Number.isSafeInteger(v)||v<min||v>2147483647)fail(400,'Número inteiro inválido');return v}
const id=v=>int(Number(v),1)
const money=v=>{if(typeof v!=='number'||!Number.isFinite(v)||v<0||v>9999999999.99||Math.abs(v*100-Math.round(v*100))>0.0002)fail(400,'Valor monetário inválido');return v.toFixed(2)}
const date=v=>{if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v)||!Number.isFinite(Date.parse(v))||new Date(v).toISOString().slice(0,10)!==v)fail(400,'Data inválida');return v}
const found=r=>{if(!r.rowCount)fail(404,'Registro não encontrado');return r.rows[0]}
const produto=b=>[txt(b.nome),txt(b.sku,100),txt(b.categoria,100),money(b.preco),money(b.custo),int(b.estoque),int(b.estoque_minimo)]
app.get('/api/produtos',wrap(async(req,res)=>res.json((await q('SELECT p.*,COALESCE((SELECT SUM(v.total) FROM vendas v WHERE v.produto_id=p.id),0) receita FROM produtos p ORDER BY id DESC')).rows)))
app.post('/api/produtos',wrap(async(req,res)=>res.status(201).json(found(await q('INSERT INTO produtos(nome,sku,categoria,preco,custo,estoque,estoque_minimo) VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING id',produto(req.body))))))
app.put('/api/produtos/:id',wrap(async(req,res)=>{found(await q('UPDATE produtos SET nome=$1,sku=$2,categoria=$3,preco=$4,custo=$5,estoque=$6,estoque_minimo=$7 WHERE id=$8 RETURNING id',[...produto(req.body),id(req.params.id)]));res.json({ok:true})}))
app.delete('/api/produtos/:id',wrap(async(req,res)=>{found(await q('DELETE FROM produtos WHERE id=$1 RETURNING id',[id(req.params.id)]));res.json({ok:true})}))
app.get('/api/vendas',wrap(async(req,res)=>res.json((await q('SELECT v.*,p.nome produto_nome FROM vendas v JOIN produtos p ON p.id=v.produto_id ORDER BY v.id DESC')).rows)))
// Edição de venda desfaz a baixa anterior e reaplica a nova dentro da mesma transação.
async function salvarVenda(req,res){const b=req.body,pid=int(b.produto_id,1),qty=int(b.quantidade,1),dia=date(b.data),vid=req.params.id?id(req.params.id):null;const c=await pool.connect();try{await c.query('BEGIN');let old=null;if(vid)old=found(await c.query('SELECT * FROM vendas WHERE id=$1 FOR UPDATE',[vid]));const ids=[pid,...(old?[old.produto_id]:[])];const {rows:ps}=await c.query('SELECT * FROM produtos WHERE id=ANY($1::int[]) ORDER BY id FOR UPDATE',[ids]);const p=ps.find(x=>x.id===pid);if(!p)fail(404,'Produto não encontrado');if(old)await c.query('UPDATE produtos SET estoque=estoque+$1,vendas=vendas-$1 WHERE id=$2',[old.quantidade,old.produto_id]);if(p.estoque+(old?.produto_id===pid?old.quantidade:0)<qty)fail(409,'Estoque insuficiente');const price=old?.produto_id===pid?old.valor_unitario:p.preco;const sale=found(await (vid?c.query('UPDATE vendas SET produto_id=$1,quantidade=$2,valor_unitario=$3,data=$4 WHERE id=$5 RETURNING *',[pid,qty,price,dia,vid]):c.query('INSERT INTO vendas(produto_id,quantidade,valor_unitario,data) VALUES($1,$2,$3,$4) RETURNING *',[pid,qty,price,dia])));await c.query('UPDATE produtos SET estoque=estoque-$1,vendas=vendas+$1 WHERE id=$2',[qty,pid]);await c.query("INSERT INTO transacoes(tipo,descricao,valor,categoria,data,venda_id) VALUES('entrada',$1,$2,'Venda',$3,$4) ON CONFLICT(venda_id) DO UPDATE SET descricao=EXCLUDED.descricao,valor=EXCLUDED.valor,data=EXCLUDED.data",[`Venda - ${p.nome} (${qty}x)`,sale.total,dia,sale.id]);await c.query('COMMIT');res.status(vid?200:201).json({id:sale.id,ok:true})}catch(e){await c.query('ROLLBACK');throw e}finally{c.release()}}
app.post('/api/vendas',wrap(salvarVenda));app.put('/api/vendas/:id',wrap(salvarVenda))
const trans=b=>{if(!['entrada','saida'].includes(b.tipo))fail(400,'Tipo inválido');return [b.tipo,txt(b.descricao),money(b.valor),txt(b.categoria,100),date(b.data)]}
app.get('/api/transacoes',wrap(async(req,res)=>res.json((await q('SELECT * FROM transacoes ORDER BY id DESC')).rows)))
app.post('/api/transacoes',wrap(async(req,res)=>res.status(201).json(found(await q('INSERT INTO transacoes(tipo,descricao,valor,categoria,data) VALUES($1,$2,$3,$4,$5) RETURNING id',trans(req.body))))))
app.put('/api/transacoes/:id',wrap(async(req,res)=>{const r=await q('UPDATE transacoes SET tipo=$1,descricao=$2,valor=$3,categoria=$4,data=$5 WHERE id=$6 AND venda_id IS NULL RETURNING id',[...trans(req.body),id(req.params.id)]);if(!r.rowCount)fail(409,'Movimentação vinculada à venda: edite no módulo Vendas.');res.json({ok:true})}))
app.get('/api/empresa',wrap(async(req,res)=>res.json(found(await q('SELECT * FROM empresa WHERE id=1')))))
app.put('/api/empresa/:id',wrap(async(req,res)=>{if(id(req.params.id)!==1)fail(404,'Empresa não encontrada');const b=req.body;await q('UPDATE empresa SET razao_social=$1,nome_fantasia=$2,cnpj=$3,telefone=$4,email=$5,endereco=$6,cidade=$7,estado=$8,cep=$9 WHERE id=1',[txt(b.razao_social),...['nome_fantasia','cnpj','telefone','email','endereco','cidade','estado','cep'].map(k=>txt(b[k]??'',k==='estado'?2:255,true))]);res.json({ok:true})}))
app.get('/api/notificacoes',wrap(async(req,res)=>res.json((await q("SELECT id,'alerta' tipo,'Estoque baixo' titulo,nome || ' — ' || estoque || ' unidades (mínimo: ' || estoque_minimo || ')' descricao,'🔴' icone,'#fee2e2' cor_bg FROM produtos WHERE estoque<=estoque_minimo ORDER BY estoque,id")).rows)))
app.get('/api/relatorio',wrap(async(req,res)=>{const mes=req.query.mes||new Date().toISOString().slice(0,7);if(typeof mes!=='string'||!/^\d{4}-(0[1-9]|1[0-2])$/.test(mes))fail(400,'Mês inválido');const params=[mes+'-01'];const filtro="data >= $1::date AND data < $1::date + interval '1 month'";const {rows:[tot]}=await q(`SELECT COALESCE(SUM(valor) FILTER(WHERE tipo='entrada'),0) total_entradas,COALESCE(SUM(valor) FILTER(WHERE tipo='saida'),0) total_saidas,COALESCE(SUM(CASE WHEN tipo='entrada' THEN valor ELSE -valor END),0) saldo FROM transacoes WHERE ${filtro}`,params);const {rows:[units]}=await q(`SELECT COALESCE(SUM(quantidade),0) total_vendido FROM vendas WHERE ${filtro}`,params);const ranking=`SELECT p.nome,COALESCE(SUM(v.quantidade),0) vendas,COALESCE(SUM(v.total),0) receita FROM produtos p LEFT JOIN vendas v ON v.produto_id=p.id AND v.${filtro.replace('AND data','AND v.data')} GROUP BY p.id ORDER BY vendas `;const mais=(await q(ranking+'DESC,p.id LIMIT 3',params)).rows,menos=(await q(ranking+'ASC,p.id LIMIT 3',params)).rows;res.json({...tot,...units,mes,mais_vendidos:mais,menos_vendidos:menos})}))
app.use('/api',(req,res)=>res.status(404).json({erro:'Rota não encontrada'}))
const dist=fileURLToPath(new URL('../client/dist/',import.meta.url));app.use(express.static(dist));app.get('*',(req,res)=>res.sendFile(path.join(dist,'index.html')))
app.use((err,req,res,next)=>{if(err.status)return res.status(err.status).json({erro:err.message});if(err.code==='23505')return res.status(409).json({erro:'Registro duplicado'});if(err.code==='23503')return res.status(409).json({erro:'Registro possui vendas vinculadas'});if(['23514','22003','22007','22P02'].includes(err.code))return res.status(400).json({erro:'Dados inválidos'});console.error(err);res.status(500).json({erro:'Erro interno do servidor'})})
const server=app.listen(Number(process.env.PORT||3001),'0.0.0.0',()=>console.log('GestãoPro iniciado'))
process.on('SIGTERM',()=>server.close(()=>pool.end().finally(()=>process.exit(0))))

import { randomBytes, scryptSync, timingSafeEqual, createHash } from 'node:crypto'
export const digest = token => createHash('sha256').update(token).digest('hex')
export function hashPassword(password) { const salt=randomBytes(16).toString('hex'); return salt+':'+scryptSync(password,salt,64).toString('hex') }
export function verifyPassword(password, hash) { const [salt,key]=hash.split(':'); return timingSafeEqual(Buffer.from(key,'hex'),scryptSync(password,salt,64)) }
export const newToken = () => randomBytes(32).toString('hex')

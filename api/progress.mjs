import {createHash,timingSafeEqual} from 'node:crypto'
const hash=value=>createHash('sha256').update(value).digest('hex')
export default function handler(req,res){
 res.setHeader('Cache-Control','private, no-store, max-age=0')
 res.setHeader('Vercel-CDN-Cache-Control','no-store')
 const deny=()=>res.status(401).json({error:'請使用管理員帳號與個人登入碼'})
 if(req.method!=='POST'||req.headers.origin!=='https://'+req.headers.host||!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))return deny()
 const {username,code}=req.body||{}
 if(username!=='tsubin6899'||typeof code!=='string'||!/^[0-9a-f]{64}$/.test(code))return deny()
 if(!timingSafeEqual(Buffer.from(hash('tnua-auth-v2:'+code)),Buffer.from('8364bed63445b09d4e67a75ff5802ad02e14c2e323ab450375bf46b899e509da')))return deny()
 return res.status(200).json({role:'admin',proof:hash('tnua-local-v2:'+code)})
}

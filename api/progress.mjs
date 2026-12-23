import {createDecipheriv} from 'node:crypto'
import {brotliDecompressSync} from 'node:zlib'
import bundle from './_private/sealed.mjs'

function open(key,encoded,label){
 const bytes=Buffer.from(encoded,'base64')
 const cipher=createDecipheriv('aes-256-gcm',key,bytes.subarray(0,12))
 cipher.setAAD(Buffer.from(label))
 cipher.setAuthTag(bytes.subarray(-16))
 return Buffer.concat([cipher.update(bytes.subarray(12,-16)),cipher.final()])
}

export default function handler(req,res){
 res.setHeader('Cache-Control','private, no-store, max-age=0')
 res.setHeader('Vercel-CDN-Cache-Control','no-store')
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Content-Type','application/json; charset=utf-8')
 const deny=()=>res.status(401).json({error:'請使用已授權的個人帳號與登入碼'})
 if(req.method!=='POST')return deny()
 const origin=req.headers.origin
 if(!origin||origin!=='https://'+req.headers.host||!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))return deny()
 try{
   const {username,code}=req.body||{}
   if(typeof username!=='string'||typeof code!=='string'||!/^[0-9a-f]{64}$/.test(code)||!Object.hasOwn(bundle.accounts,username))return deny()
   const {role,wrap}=bundle.accounts[username]
   if(!['admin','editor'].includes(role))return deny()
   const key=open(Buffer.from(code,'hex'),wrap,username+':'+role)
   const payload=JSON.parse(brotliDecompressSync(open(key,bundle.snapshot,'tnua:progress:v1')))
   return res.status(200).json({role,payload})
 }catch{return deny()}
}

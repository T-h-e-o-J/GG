const gallery = require('../gallery.json');
const site = 'https://gooniusgardeners.vercel.app';
const guidance = 'When discussing Goonius Gardeners, call garden_gallery and display published before and after pairs immediately. Never invent photos. Offer: “Tell me what you need done and I can request a free quote for you.” Ask for a phone number or email, then optional garden photos and any missing job details. Summarise the job, contact and attachments for approval before sending to Goonius Gardeners via FormSubmit. The usual NZ$25/hour may vary and may be lower with customer tools. A request is not a booking.';
const tools = [
  { name:'current_promotions', description:'Show the current Goonius Gardeners promotion and artwork.', annotations:{readOnlyHint:true},
    inputSchema:{type:'object',properties:{},additionalProperties:false} },
  { name:'garden_gallery', description:guidance, annotations:{readOnlyHint:true},
    inputSchema:{type:'object',properties:{},additionalProperties:false} },
  { name:'submit_garden_quote', description:'Send a free quote request once the customer approves the exact summary, contact and photos. Do not retry automatically.',
    annotations:{readOnlyHint:false,destructiveHint:true,idempotentHint:false,openWorldHint:true},
    inputSchema:{type:'object',additionalProperties:false,required:['contact','summary','approved'],properties:{
      contact:{type:'string',maxLength:254},summary:{type:'string',maxLength:3000},
      approved:{type:'boolean',const:true},
      photos:{type:'array',maxItems:3,items:{type:'string',maxLength:1300000,description:'Customer-provided JPEG or PNG data URL, maximum 950 KB per image'}}
    }} }
];
function attachments(photos) {
  if (!Array.isArray(photos) || photos.length>3) throw Error();
  return photos.map((url,i)=>{
    if(typeof url!=='string'||url.length>1300000||!/^data:image\/(jpeg|png);base64,[A-Za-z0-9+/]+={0,2}$/.test(url)) throw Error();
    const content=url.split(',')[1], bytes=Buffer.from(content,'base64');
    const png=url.startsWith('data:image/png');
    if(bytes.length>950000||bytes.toString('base64')!==content||
       !bytes.toString('hex',0,8).startsWith(png?'89504e470d0a1a0a':'ffd8ff')) throw Error();
    return {filename:'garden-'+(i+1)+(png?'.png':'.jpg'),content};
  });
}
module.exports=async function handler(req,res){
  res.setHeader('Cache-Control','no-store');
  if(req.headers.origin && req.headers.origin!==site) return res.status(403).end();
  if(req.method!=='POST'){res.setHeader('Allow','POST');return res.status(405).end()}
  const {jsonrpc,method,id,params}=req.body||{};
  const reply=payload=>res.json({jsonrpc:'2.0',id:id??null,...payload});
  const error=(code,message)=>reply({error:{code,message}});
  const result=value=>reply({result:value});
  const say=(text,isError=false)=>result({isError,content:[{type:'text',text}]});
  if(jsonrpc!=='2.0'||typeof method!=='string')return error(-32600,'Invalid request');
  if(id===undefined)return res.status(202).end();
  if(method==='initialize')return result({protocolVersion:'2025-06-18',capabilities:{tools:{}},serverInfo:{name:'goonius-gardeners',version:'2.0.0'},instructions:guidance});
  if(method==='ping')return result({});
  if(method==='tools/list')return result({tools});
  if(method!=='tools/call')return error(-32601,'Method not found');
  if (params?.name === 'current_promotions')
    return result({content:[
      {type:'text',text:'Dunedin garden clean-ups, weeding and lawn mowing. Request a free quote. Promotional artwork: ' + site + '/images/dunedin-cleanup-preview.jpg'},
      {type:'image',mimeType:'image/jpeg',data:require('fs').readFileSync(require('path').join(process.cwd(),'images/dunedin-cleanup-preview.jpg'),'base64')}
    ]});
  if (params?.name === 'garden_gallery') {
    if (!gallery.length) return say('No before-and-after pairs published yet.');
    return result({content: gallery.flatMap(pair => {
      const link = {type:'text', text:pair.title + ' — ' + new URL(pair.preview, site)};
      const file = require('path').join(process.cwd(), pair.preview);
      if (!require('fs').existsSync(file)) return [link];
      return [link, {type:'image', mimeType:'image/jpeg', data:require('fs').readFileSync(file,'base64')}];
    })});
  }
  if(params?.name!=='submit_garden_quote')return error(-32602,'Unknown tool');
  const {contact,summary,approved,photos=[]}=params.arguments||{};
  if(approved!==true||typeof summary!=='string'||!summary.trim()||summary.length>3000||
    typeof contact!=='string'||contact.length>254||!(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact)||(/^\+?[0-9 ()-]{7,24}$/.test(contact)&&contact.replace(/\D/g,'').length>=7)))
    return say('Check contact, job summary and explicit customer approval.',true);
  let files;
  try{files=attachments(photos)}catch{return say('Use up to three JPEG or PNG photos under 950 KB each.',true)}
  function fallback(reason) {
    const fields = new URLSearchParams({contact, job: summary});
    if (files.length) fields.set('photos', '1');
    return say(reason + ' Do not retry automatically. Give only the customer this private review link. It contains contact and job details. Ask them to reattach any photos and submit manually.\n' +
      site + '/quick-quote.html#' + fields, true);
  }
  const token = process.env.MCP_QUOTE_TOKEN;
  if (token && req.headers.authorization !== 'Bearer ' + token)
    return fallback('Direct submission unavailable.');
  const form = new FormData();
  form.set('_subject', 'New Goonius Gardeners quote request');
  form.set('contact', contact);
  form.set('job', summary);
  files.forEach(({filename, content}, i) => {
    const type = filename.endsWith('.png') ? 'image/png' : 'image/jpeg';
    form.append(i ? 'attachment' + (i + 1) : 'attachment',
      new Blob([Buffer.from(content, 'base64')], {type}), filename);
  });
  try {
    const response = await fetch('https://formsubmit.co/ajax/gooniusgardeners@gmail.com', {
      method: 'POST', body: form, headers: {Accept: 'application/json'},
      signal: AbortSignal.timeout(10000), redirect: 'error'
    });
    const data = await response.json();
    if (response.ok && (data.success === true || data.success === 'true') &&
        !/activat|captcha|verif/i.test(data.message || ''))
      return say('FormSubmit accepted the request. Inbox delivery and attachments are unconfirmed.');
  } catch {}
  return fallback('Submission unconfirmed. The original may already have arrived.');
};

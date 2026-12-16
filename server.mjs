import {createServer} from 'node:http';
import {pathToFileURL} from 'node:url';
import {readFile} from 'node:fs/promises';
import {randomUUID,createHash} from 'node:crypto';
import sharp from 'sharp';
import {calculate} from './dist/engine.js';
import {intakePrompt,intakeSchema,record,validateIntake} from './dist/validation.js';
import {openStorage} from './storage.mjs';

const idPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const emailPattern = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;
const assets = {
  '/styles.css':['public/styles.css','text/css'],
  '/app.js':['public/app.js','text/javascript'],
  '/dist/catalog.js':['dist/catalog.js','text/javascript'],
  '/dist/engine.js':['dist/engine.js','text/javascript'],
  '/dist/validation.js':['dist/validation.js','text/javascript']
};
const escape = value => String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);
const dollars = value => new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0}).format(value);
class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
function send(res,status,body,type='application/json',cache='no-store') {
  res.writeHead(status,{'Content-Type':type,'Cache-Control':cache});
  res.end(type === 'application/json' ? JSON.stringify(body) : body);
}
async function json(req) {
  if (!/^application\/json(?:;|$)/i.test(req.headers['content-type'] ?? '')) throw new HttpError(415,'Send JSON.');
  let size = 0;
  const parts = [];
  for await (const chunk of req.iterator({destroyOnReturn:false})) {
    size += chunk.length;
    if (size > 16_384) {
      req.resume();
      throw new HttpError(413,'Request is too large.');
    }
    parts.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(parts).toString());
  } catch {
    throw new HttpError(400,'Invalid JSON.');
  }
}
async function intake(description, key, fetcher) {
  const response = await fetcher('https://api.openai.com/v1/responses',{
    method:'POST',
    headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},
    signal:AbortSignal.timeout(10_000),
    body:JSON.stringify({model:'gpt-6-luna',store:false,max_output_tokens:2000,
      reasoning:{effort:'none'},instructions:intakePrompt,input:description,
      text:{format:{type:'json_schema',name:'workload',strict:true,schema:intakeSchema}}})
  });
  if (!response.ok) throw Error('Intake provider returned an error.');
  const data = await response.json();
  if (data.status !== 'completed') throw Error('Intake did not complete.');
  const output = data.output?.flatMap(item=>item.content ?? []).find(item=>item.type==='output_text')?.text;
  return validateIntake(JSON.parse(output));
}
async function emailReport(base,id,lead,env,fetcher) {
  if (!env.RESEND_API_KEY || !env.REPORT_FROM_EMAIL) return false;
  const signature = createHash('sha256').update(id+':'+lead.email).digest('hex');
  const response = await fetcher('https://api.resend.com/emails',{
    method:'POST',signal:AbortSignal.timeout(8000),
    headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':signature},
    body:JSON.stringify({from:env.REPORT_FROM_EMAIL,to:[lead.email],subject:'Your TokenLedger savings report',
      text:'Your TokenLedger report is available at '+base+'/r/'+id+'\n\nAnyone with the link can read the workload and estimate.'})
  });
  return response.ok;
}
function readLead(body) {
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  if (email.length > 254 || !emailPattern.test(email)) throw new HttpError(400,'Enter a valid email.');
  const lead = {email,alerts:body.alerts === true,call:body.call === true};
  for (const key of ['company','role','band']) {
    const value = body[key] ?? '';
    if (typeof value !== 'string' || value.length > 100) throw new HttpError(400,'Optional fields allow up to 100 characters.');
    lead[key] = value.trim();
  }
  return lead;
}
function ogTags(base,id,report) {
  const title = dollars(report.annual)+' estimated annual savings · TokenLedger';
  const image = base+'/og/'+id+'.png';
  const description = 'Compare model, routing, cache and batch costs for this LLM workload.';
  return '<meta property="og:type" content="website"><meta property="og:url" content="'+escape(base+'/r/'+id)+'">'+
    '<meta property="og:title" content="'+escape(title)+'"><meta property="og:description" content="'+escape(description)+'">'+
    '<meta property="og:image" content="'+escape(image)+'"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="'+escape(title)+'">'+
    '<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="'+escape(title)+'"><meta name="twitter:description" content="'+escape(description)+'"><meta name="twitter:image" content="'+escape(image)+'">';
}
async function ogImage(report) {
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">'+
    '<rect width="1200" height="630" fill="#171f1a"/><rect x="42" y="42" width="1116" height="546" rx="26" fill="#222e25" stroke="#516255"/>'+
    '<text x="96" y="143" fill="#eff4e8" font-family="sans-serif" font-size="42" font-weight="700">TokenLedger</text>'+
    '<text x="96" y="352" fill="#d2f889" font-family="sans-serif" font-size="106" font-weight="700">'+escape(dollars(report.annual))+'</text>'+
    '<text x="100" y="431" fill="#eff4e8" font-family="sans-serif" font-size="42">Estimated annual savings</text></svg>';
  return sharp(Buffer.from(svg)).png().toBuffer();
}

export async function buildServer(env=process.env,fetcher=fetch) {
  if (env.NODE_ENV === 'production' && (!env.DATABASE_URL || !env.PUBLIC_ORIGIN)) {
    throw Error('Production requires DATABASE_URL and PUBLIC_ORIGIN.');
  }
  const port = Number(env.PORT ?? 3000);
  const base = new URL(env.PUBLIC_ORIGIN ?? 'http://localhost:'+port).origin;
  const storage = await openStorage(env.DATABASE_URL,env.SQLITE_PATH ?? 'tokenledger.sqlite');
  const html = await readFile(new URL('./public/index.html',import.meta.url),'utf8');
  const server = createServer(async (req,res)=>{
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
    try {
      const path = new URL(req.url,base).pathname;
      if (req.method === 'GET') {
        const asset = Object.hasOwn(assets,path) ? assets[path] : null;
        if (asset) return send(res,200,await readFile(new URL(asset[0],import.meta.url)),asset[1],'public, max-age=300');
        if (path === '/') return send(res,200,html.replace('<!--REPORT_META-->',''),'text/html; charset=utf-8');
        const match = /^\/(r|api\/report|og)\/([a-f0-9-]+)(\.png)?$/.exec(path);
        if (match && idPattern.test(match[2]) && (match[1] === 'og') === Boolean(match[3])) {
          const [,kind,id] = match;
          const report = await storage.findReport(id);
          if (!report) throw new HttpError(404,'Report not found.');
          if (kind === 'r') return send(res,200,html.replace('<!--REPORT_META-->',ogTags(base,id,report)),'text/html; charset=utf-8');
          if (kind === 'og') return send(res,200,await ogImage(report),'image/png','public, max-age=86400');
          return send(res,200,{id,report});
        }
      }
      if (req.method !== 'POST' || !['/api/intake','/api/report','/api/lead'].includes(path)) {
        throw new HttpError(404,'Page not found.');
      }
      if (req.headers.origin && req.headers.origin !== base) throw new HttpError(403,'Request origin is invalid.');
      let body;
      try {
        body = record(await json(req));
      } catch (error) {
        if (error instanceof HttpError) throw error;
        throw new HttpError(400, 'Expected a JSON object.');
      }
      const day = new Date().toISOString().slice(0,10);
      const forwarded = env.TRUST_PROXY === '1' ? req.headers['x-forwarded-for']?.split(',').at(-1)?.trim() : '';
      const ip = createHash('sha256').update((env.RATE_SALT ?? 'local')+':'+(forwarded || req.socket.remoteAddress)).digest('hex');
      const limit = {'/api/intake':12,'/api/report':100,'/api/lead':8}[path];
      if (!await storage.increment(path+':'+ip,day,limit)) throw new HttpError(429,'Daily limit reached. Try again tomorrow.');
      if (path === '/api/intake') {
        if (typeof body.description !== 'string' || body.description.trim().length < 8 || Buffer.byteLength(body.description) > 2400) {
          throw new HttpError(400,'Describe your workload in 8–2,400 bytes.');
        }
        if (!env.OPENAI_API_KEY) throw new HttpError(503,'AI intake is unavailable. Continue with the manual form.');
        // Reserve one of 500 daily calls before contacting the provider. A $0.01 ceiling per call
        // exceeds standard Luna costs for the bounded request and 2,000 output tokens.
        if (!await storage.increment('global-intake',day,500)) throw new HttpError(429,'AI intake reached its daily budget. Continue manually.');
        try {
          return send(res,200,await intake(body.description,env.OPENAI_API_KEY,fetcher));
        } catch {
          throw new HttpError(502,'AI could not extract your workload. Continue with the manual form.');
        }
      }
      if (path === '/api/report') {
        let report;
        try {
          report = calculate(body.lines);
        } catch (error) {
          throw new HttpError(400,error.message);
        }
        const id = randomUUID();
        await storage.saveReport(id,report);
        return send(res,201,{id,report});
      }
      if (typeof body.id !== 'string' || !idPattern.test(body.id) || !await storage.findReport(body.id)) {
        throw new HttpError(404,'Report not found.');
      }
      const lead = readLead(body);
      await storage.saveLead(body.id,lead);
      const sent = await emailReport(base,body.id,lead,env,fetcher).catch(()=>false);
      return send(res,200,{sent});
    } catch (error) {
      const status = error instanceof HttpError ? error.status : 500;
      send(res,status,{error:status === 500 ? 'Something went wrong. Please try again.' : error.message});
    }
  });
  server.on('close',()=>{void storage.close();});
  return server;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const server = await buildServer();
  server.listen(Number(process.env.PORT ?? 3000),'0.0.0.0',()=>console.log('TokenLedger listening on '+server.address().port));
}

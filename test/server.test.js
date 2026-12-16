import {test} from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {buildServer} from '../server.mjs';
import {openStorage} from '../storage.mjs';

const line = {model:'gpt-6.3-astra',requests:100000,input:4000,output:300,task:0,quality:2,prefix:60,deferred:40};
const environment = {SQLITE_PATH:':memory:',PUBLIC_ORIGIN:'https://example.test'};
async function start(context,env,fetcher) {
  const server = await buildServer({...environment,...env},fetcher);
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  context.after(()=>new Promise(resolve=>server.close(resolve)));
  const base = 'http://127.0.0.1:'+server.address().port;
  return (path,body)=>fetch(base+path,body===undefined ? {} : {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
}
test('report can be shared, has a PNG preview, and keeps lead details private',async context=>{
  let delivery;
  const request = await start(context,{RESEND_API_KEY:'test',REPORT_FROM_EMAIL:'reports@example.test'},
    async (url,options)=>{delivery={url,...JSON.parse(options.body)};return Response.json({id:'mock'});});
  const created = await request('/api/report',{lines:[line]});
  assert.equal(created.status,201);
  const {id} = await created.json();
  const lead = await request('/api/lead',{id,email:'person@example.test',company:'PrivateCo',call:true});
  assert.deepEqual(await lead.json(),{sent:true});
  assert.ok(delivery.text.includes('/r/'+id));
  const page = await (await request('/r/'+id)).text();
  assert.match(page,/og:image/);
  assert.match(page,/twitter:card/);
  const publicData = await (await request('/api/report/'+id)).text();
  assert.doesNotMatch(publicData,/person@example\.test|PrivateCo/);
  const image = await request('/og/'+id+'.png');
  assert.equal(image.headers.get('content-type'),'image/png');
  assert.equal(Buffer.from(await image.arrayBuffer()).subarray(1,4).toString(),'PNG');
});
test('AI intake passes schema, rejects invalid upstream JSON, and limits calls',async context=>{
  let calls=0;
  const request = await start(context,{OPENAI_API_KEY:'mock'},async (url,options)=>{
    calls++;
    const payload=JSON.parse(options.body);
    assert.equal(payload.max_output_tokens,2000);
    assert.equal(payload.text.format.type,'json_schema');
    const workload = calls===1 ? {...line,inferred:['input']} : {...line,requests:-1,inferred:[]};
    return Response.json({status:'completed',output:[{content:[{type:'output_text',text:JSON.stringify({lines:[workload]})}]}]});
  });
  const description='We run a support bot on Astra';
  assert.equal((await request('/api/intake',{description})).status,200);
  assert.equal((await request('/api/intake',{description})).status,502);
  for (let index=0;index<10;index++) assert.equal((await request('/api/intake',{description})).status,502);
  assert.equal((await request('/api/intake',{description})).status,429);
  assert.equal(calls,12);
});
test('manual report works without the LLM or email provider',async context=>{
  const request = await start(context);
  assert.equal((await request('/api/intake',{description:'Support bot on Astra'})).status,503);
  assert.equal((await request('/api/report',{lines:[line]})).status,201);
  assert.equal((await request('/api/report',{lines:[{...line,deferred:101}]})).status,400);
});
test('atomic bucket refuses reservations past its cap',async()=>{
  const store = await openStorage(null,':memory:');
  try {
    const accepted = await Promise.all(Array.from({length:520},()=>store.increment('all','today',500)));
    assert.equal(accepted.filter(Boolean).length,500);
    assert.equal(await store.increment('all','tomorrow',500),true);
  } finally {
    await store.close();
  }
});

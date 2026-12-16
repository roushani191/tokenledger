import {test} from 'node:test';
import assert from 'node:assert/strict';
import {calculate,listCost} from '../dist/engine.js';
import {modelById} from '../dist/catalog.js';
import {validateIntake} from '../dist/validation.js';

const line = {model:'gpt-6.3-astra',requests:100000,input:4000,output:300,task:0,quality:3,prefix:60,deferred:40};
const close = (actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-8, actual+' != '+expected);

test('list cost bills input and output separately',()=>{
  close(listCost(modelById.get(line.model),line),4400);
});
test('switch recommendations respect task and quality tiers',()=>{
  const report = calculate([{...line,quality:1,task:1}]);
  assert.ok(report.lines[0].options.length===3);
  assert.ok(report.contributions[0].value>0);
  assert.ok(calculate([line]).lines[0].options.every(option=>option.tier===3));
});
test('cache and batch apply to disjoint traffic without double counting',()=>{
  const report = calculate([{...line, model:'deepseek-v4-pro'},{...line,model:'gpt-6-luna',quality:2,task:1}]);
  const reportLine = report.lines[1];
  const model = modelById.get('gpt-6-luna');
  assert.equal(reportLine.recommended,model.name);
  const expectedCache = 100000 * .6 * 2400 * (.8 * (.1-.01) - .2 * (.125-.1)) / 1e6;
  close(reportLine.savings[2],expectedCache);
  close(reportLine.savings[3],11);
  const {optimized,current,contributions} = report;
  close(contributions.slice(0,4).reduce((total,lever)=>total+lever.value,0),current-optimized);
  close(report.commitment,optimized*.2);
});
test('selected model cache and batch accounting uses post-switch rates',()=>{
  const report = calculate([{...line,quality:1,task:1,prefix:0,deferred:100}]);
  const chosen = report.lines[0];
  close(chosen.currentCost-chosen.optimized,chosen.savings.slice(0,4).reduce((a,b)=>a+b,0));
  assert.equal(chosen.savings[2],0);
  assert.ok(chosen.savings[0]>0);
  assert.ok(chosen.savings[3]>0);
});
test('no deferred traffic means no batch contribution',()=>{
  const report = calculate([{...line,deferred:0}]);
  assert.equal(report.contributions[3].value,0);
});
test('routing is unavailable for frontier and exposed for supported tasks',()=>{
  assert.equal(calculate([line]).lines[0].routing,null);
  assert.ok(calculate([{...line,quality:2}]).lines[0].routing?.reason.includes('25%'));
});
test('frontier low-volume setup can show $0 savings',()=>{
  const report = calculate([{...line,model:'deepseek-v4-pro',requests:1,input:100,prefix:0,deferred:0}]);
  assert.equal(report.monthly,0);
  assert.equal(report.annual,0);
});
test('intake retains allowed inference flags',()=>{
  assert.deepEqual(validateIntake({lines:[{...line,inferred:['input','model']}]}).lines[0].inferred,['input','model']);
});
test('intake rejects unknown models and impostor rate fields',()=>{
  assert.throws(()=>validateIntake({lines:[{...line,model:'unknown',inferred:[]}]}),/supported model/);
  assert.throws(()=>validateIntake({lines:[{...line,price:0,inferred:[]}]}),/Unexpected/);
});
test('intake rejects fractional requests, invalid percentages and unknown flags',()=>{
  assert.throws(()=>validateIntake({lines:[{...line,requests:2.5,inferred:[]}]}),/requests/);
  assert.throws(()=>validateIntake({lines:[{...line,prefix:103,inferred:[]}]}),/prefix/);
  assert.throws(()=>validateIntake({lines:[{...line,inferred:['spend']}]}),/inferred field/);
});
test('models beyond their output limit are excluded',()=>{
  const report = calculate([{...line,task:1,quality:1,output:50000}]);
  assert.ok(report.lines[0].options.every(option=>!option.name.includes('Ministral')));
});

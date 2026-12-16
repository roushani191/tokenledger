import {models, modelById, tasks, qualities} from '/dist/catalog.js';
import {calculate} from '/dist/engine.js';
import {limits} from '/dist/validation.js';

const $ = selector => document.querySelector(selector);
const html = value => String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);
const money = value => new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:2}).format(value);
const integer = value => new Intl.NumberFormat('en-US').format(value);
const providers = [...new Set(models.map(model=>model.provider))];
const defaultLine = {model:models[0].id,requests:100000,input:3200,output:450,task:0,quality:2,prefix:50,deferred:20};
const storageKey = 'tokenledger-workloads-v1';
const resultArea = $('#results');
let lines = [{...defaultLine}];

try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  if (Array.isArray(saved) && saved.length >= 1 && saved.length <= 8 && saved.every(line=>modelById.has(line.model))) lines = saved;
} catch {
  // The form can run without browser storage.
}

function persist() {
  try {
    localStorage.setItem(storageKey,JSON.stringify(lines));
  } catch {
    // Private browsing and storage quotas are best-effort.
  }
}
function notice(selector,message) {
  const element = $(selector);
  element.textContent = message;
  element.hidden = !message;
}
function option(value,label,selected) {
  return '<option value="'+html(value)+'"'+(String(value)===String(selected)?' selected':'')+'>'+html(label)+'</option>';
}
function renderForm() {
  $('#lines').innerHTML = lines.map((line,index)=>{
    const model = modelById.get(line.model) ?? models[0];
    const id = field => 'line-'+index+'-'+field;
    function field(key,label,control) {
      const inferred = line.inferred?.includes(key) ? '<span class="inferred">Estimated</span>' : '';
      return '<div><label for="'+id(key)+'">'+label+inferred+'</label>'+control+'</div>';
    }
    const select = (key,label,options) => field(key,label,'<select id="'+id(key)+'" data-key="'+key+'">'+options+'</select>');
    const number = (key,label) => field(key,label,'<input id="'+id(key)+'" data-key="'+key+'" type="number" inputmode="numeric" required min="'+limits[key][0]+'" max="'+limits[key][1]+'" step="1" value="'+html(line[key] ?? '')+'">');
    return '<fieldset class="workload" data-index="'+index+'" aria-label="Workload '+(index+1)+'"><div class="workload-head"><h3>Workload '+(index+1)+'</h3>'+
      (lines.length>1?'<button type="button" class="quiet" data-remove="'+index+'" aria-label="Remove workload '+(index+1)+'">Remove</button>':'')+
      '</div><div class="fields">'+
      select('provider','Provider',providers.map(provider=>option(provider,provider,model.provider)).join(''))+
      select('model','Current model',models.filter(item=>item.provider===model.provider).map(item=>option(item.id,item.name,line.model)).join(''))+
      select('task','Task type',tasks.map((task,i)=>option(i,task,line.task)).join(''))+
      number('requests','Requests per month')+number('input','Avg. input tokens')+number('output','Avg. output tokens')+
      select('quality','Quality requirement',qualities.map((quality,i)=>option(i+1,quality,line.quality)).join(''))+
      number('prefix','Repeated input prefix (%)')+number('deferred','Requests that can wait 24h (%)')+
      '</div></fieldset>';
  }).join('');
  $('#add').disabled = lines.length >= 8;
}
$('#lines').addEventListener('input',event=>{
  const key = event.target.dataset.key;
  if (!key) return;
  const index = Number(event.target.closest('[data-index]').dataset.index);
  const line = lines[index];
  if (key === 'provider') {
    line.model = models.find(model=>model.provider===event.target.value).id;
    line.inferred = line.inferred?.filter(item=>item!=='model');
    renderForm();
    $('#line-'+index+'-model').focus();
  } else {
    line[key] = key==='model' ? event.target.value : event.target.value === '' ? '' : Number(event.target.value);
    line.inferred = line.inferred?.filter(item=>item!==key);
    document.querySelector('label[for="'+event.target.id+'"] .inferred')?.remove();
  }
  persist();
});
$('#lines').addEventListener('click',event=>{
  const button = event.target.closest('[data-remove]');
  if (!button || lines.length===1) return;
  lines.splice(Number(button.dataset.remove),1);
  persist();
  renderForm();
  $('#add').focus();
});
$('#add').addEventListener('click',()=>{
  if (lines.length>=8) return;
  lines.push({...defaultLine});
  persist();
  renderForm();
  $('#line-'+(lines.length-1)+'-provider').focus();
});
$('#example').addEventListener('click',()=>{
  lines=[{...defaultLine,requests:250000},{...defaultLine,model:'claude-sonnet-5-5',requests:300000,input:1800,output:90,task:1,quality:1,prefix:20,deferred:100}];
  persist();
  renderForm();
  notice('#workload-status','Example workloads loaded. Adjust any value or calculate savings.');
});

async function api(url,body) {
  const response = await fetch(url,body===undefined ? {} : {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  const data = await response.json();
  if (!response.ok) throw Error(data.error ?? 'Request failed.');
  return data;
}
async function runForm(event,handler) {
  event.preventDefault();
  const button = event.submitter ?? event.currentTarget.querySelector('[type="submit"]');
  if (button.disabled) return;
  button.disabled = true;
  try {
    await handler(event.currentTarget);
  } finally {
    button.disabled = false;
  }
}
$('#intake').addEventListener('submit',event=>void runForm(event,async()=>{
  notice('#intake-status','Extracting your workloads…');
  try {
    const data = await api('/api/intake',{description:$('#description').value});
    lines = data.lines;
    persist();
    renderForm();
    notice('#intake-status','Review and edit the extracted workloads below before calculating. Estimated fields are marked.');
    $('#line-0-provider').focus();
  } catch(error) {
    notice('#intake-status',error.message+' Your current form values are available below.');
  }
}));

const tierNames = ['Outside scope','Economy','Balanced','Frontier'];
function renderReport(report,id,shared=false) {
  const low = report.monthly < 50;
  const high = report.monthly > 1000;
  const heading = '<div class="section-title"><div><h2 tabindex="-1" id="report-title">Savings report</h2><p>Monthly estimates at published rates · '+html(report.pricingDate)+'</p></div>'+
    (id ? '<button type="button" class="quiet" id="share">Copy public link</button>' : '')+'</div>';
  const stats = '<div class="stats">'+[
    ['Current monthly spend',report.current],['Optimized monthly spend',report.optimized],['Estimated annual savings',report.annual]
  ].map(([label,value],i)=>'<div class="stat'+(i===2?' highlight':'')+'"><p>'+label+'</p><strong>'+money(value)+'</strong></div>').join('')+'</div>';
  const chart = '<div class="panel"><h3>Savings by lever</h3>'+
    report.contributions.slice(0,4).map(({name,value})=>'<div class="chart-row"><span>'+name+'</span><progress aria-label="'+name+' share of estimated monthly savings" max="'+Math.max(report.monthly,1)+'" value="'+value+'"></progress><strong>'+money(value)+'</strong></div>').join('')+
    '<p class="muted">Model choice and routing come first. Batch traffic is allocated before caching the live traffic.</p></div>';
  const next = '<div class="panel"><h3>'+(low?'Your estimated savings are under $50/month':high?'Explore committed capacity with Meterline':'Additional commitment scenario')+'</h3>'+
    (low?'<p>Ask for a price-drop alert if you want to revisit this workload later.</p>':'<p>A hypothetical 20% off the post-optimization bill adds <strong>'+money(report.commitment)+'</strong> per month.</p>')+
    (high?'<p>Use the email form to request a capacity call. Meterline is fictional and the request is recorded for this assignment.</p>':'')+
    '<p class="muted">Treat this as a screening estimate. Compare quality on representative inputs before switching.</p></div>';
  const breakdown = report.lines.map((line,i)=>{
    const usage = line.workload;
    const options = line.options.map(item=>'<tr><td><a href="'+html(item.source)+'">'+html(item.name)+'</a><br>'+html(item.provider)+'</td><td>'+money(item.cost)+'</td><td>'+tierNames[item.tier]+'</td><td>'+html(item.tradeOff)+'</td></tr>').join('');
    return '<article class="report-line"><h3>Workload '+(i+1)+' · '+tasks[usage.task]+'</h3><p class="muted">'+integer(usage.requests)+' requests/month · '+integer(usage.input)+' input and '+integer(usage.output)+' output tokens/request</p>'+
      '<p><strong>'+html(line.current)+' · '+money(line.currentCost)+'</strong> → '+html(line.recommended)+' · '+money(line.optimized)+' <strong>('+money(Math.max(0,line.currentCost-line.optimized))+' saved)</strong></p>'+
      '<p>'+html(line.reason)+'</p>'+
      (line.routing ? '<p class="muted">Routing scenario: '+html(line.routing.reason)+' Estimated cost '+money(line.routing.cost)+'/month.</p>' : '')+
      (options ? '<div class="table-wrap" tabindex="0" role="region" aria-label="Model options for workload '+(i+1)+'"><table><thead><tr><th>Model</th><th>Monthly list cost</th><th>Task tier</th><th>Trade-off</th></tr></thead><tbody>'+options+'</tbody></table></div>' : '<p>No catalog models fit this quality and token budget. The estimate retains your current model.</p>')+'</article>';
  }).join('');
  const capture = id ? '<div class="panel"><h3>'+(low?'Get price-drop updates':'Email me this report')+'</h3>'+
    '<form id="lead"><div class="lead-fields"><div><label for="email">Email</label><input id="email" name="email" type="email" autocomplete="email" maxlength="254" required></div>'+
    '<div><label for="company">Company (optional)</label><input id="company" name="company" autocomplete="organization" maxlength="100"></div>'+
    '<div><label for="role">Role (optional)</label><input id="role" name="role" autocomplete="organization-title" maxlength="100"></div>'+
    '<div><label for="band">Spend band (optional)</label><select id="band" name="band"><option value="">Select a band</option><option>Under $500</option><option>$500–$1,999</option><option>$2,000–$9,999</option><option>$10,000+</option></select></div></div>'+
    '<button class="primary" type="submit">'+(low?'Sign up and email report':high?'Request a call and email report':'Send report')+'</button></form></div>' : '';
  resultArea.innerHTML = heading+stats+'<div class="report-columns">'+chart+next+'</div>'+breakdown+capture+'<p id="report-status" role="status" class="notice" hidden></p>';
  resultArea.hidden = false;
  if (shared) {
    $('#hero').hidden = true;
    $('#calculator').hidden = true;
    document.title = 'Savings report | TokenLedger';
  }
  $('#share')?.addEventListener('click',async()=>{
    const link = location.origin+'/r/'+id;
    try {
      await navigator.clipboard.writeText(link);
      notice('#report-status','Public link copied. It includes models and usage volumes.');
    } catch {
      notice('#report-status',link);
    }
  });
  $('#lead')?.addEventListener('submit',event=>void runForm(event,async form=>{
    notice('#report-status','Saving your request…');
    try {
      const response = await api('/api/lead',{...Object.fromEntries(new FormData(form)),id,alerts:low,call:high});
      notice('#report-status',response.sent ? 'Report email accepted for delivery.' : 'Your request was saved. Email is unavailable. Use the public link to open your report.');
    } catch(error) {
      notice('#report-status',error.message);
    }
  }));
}
$('#workloads').addEventListener('submit',event=>void runForm(event,async()=>{
  let local;
  try {
    local = calculate(lines);
  } catch(error) {
    notice('#workload-status',error.message);
    return;
  }
  notice('#workload-status','Creating your report…');
  try {
    const {report,id} = await api('/api/report',{lines});
    renderReport(report,id);
    notice('#workload-status','');
  } catch {
    renderReport(local);
    notice('#workload-status','The estimate is available below. Report sharing and email are temporarily unavailable.');
  }
  $('#report-title').focus();
  resultArea.scrollIntoView();
}));

renderForm();
const shared = /^\/r\/([a-f0-9-]+)$/.exec(location.pathname);
if (shared) {
  try {
    const {report,id} = await api('/api/report/'+shared[1]);
    renderReport(report,id,true);
  } catch(error) {
    notice('#workload-status',error.message);
  }
}

import {modelById, models, type Model} from './catalog.js';
import {validateWorkloads, type Workload} from './validation.js';

const million = 1_000_000;
const routes = [.25, .40, .25, 0, .20, 0];
export const levers = ['Model switch','Routing','Prompt caching','Batch','Commitment'] as const;

export function listCost(model: Model, workload: Workload) {
  return workload.requests * (workload.input * model.input + workload.output * model.output) / million;
}

function trafficCost(model: Model, workload: Workload, portion: number, cache: boolean, batch: boolean) {
  const baseline = listCost(model, workload) * portion;
  const count = workload.requests * portion;
  const prefix = Math.floor(workload.input * workload.prefix / 100);
  const pricing = model.cache;
  const deferred = batch && model.batch ? workload.deferred / 100 : 0;
  // Give batch its own volume. Cache reuse and explicit storage are estimated on live traffic only.
  const live = count * (1 - deferred);
  let cacheSaving = 0;
  if (cache && pricing && prefix >= pricing.minimum && live >= 10) {
    const storedHours = Math.min(720, live * .05);
    const priceDelta = live * .8 * (model.input - pricing.read)
      - live * .2 * ((pricing.write ?? model.input) - model.input)
      - storedHours * (pricing.storage ?? 0);
    cacheSaving = Math.max(0, prefix * priceDelta / million);
  }
  const batchSaving = baseline * deferred * (1 - (model.batch ?? 1));
  return baseline - cacheSaving - batchSaving;
}

function assess(workload: Workload) {
  const current = modelById.get(workload.model)!;
  const currentCost = listCost(current, workload);
  const eligible = models.filter(model => model.tiers[workload.task] >= workload.quality &&
    model.context >= workload.input + workload.output && model.maxOutput >= workload.output);
  const sorted = [...eligible].sort((a,b) => listCost(a,workload)-listCost(b,workload));
  const best = sorted[0];
  const switchTo = best && listCost(best,workload) < currentCost ? best : current;
  const routeModel = workload.quality < 3 && current.tiers[workload.task] >= workload.quality
    ? sorted.find(model => model.tiers[workload.task] < current.tiers[workload.task] &&
        listCost(model,workload) < currentCost) : undefined;
  const split = routes[workload.task];
  const candidates = [
    {name:current.name, reason:'Keep the current model and use eligible billing discounts.', traffic:[{model:current,portion:1}], kind:'keep'},
    {name:switchTo.name, reason:'Switch to a lower list-price model that clears your task quality floor.', traffic:[{model:switchTo,portion:1}],kind:'switch'},
  ];
  if (routeModel && split) candidates.push({
    name:current.name+' + '+routeModel.name,
    reason:'Route '+(split*100)+'% of routine requests to a smaller eligible model and keep complex traffic on '+current.name+'.',
    traffic:[{model:current,portion:1-split},{model:routeModel,portion:split}],kind:'route'
  });
  const plans = candidates.filter(item => item.kind !== 'switch' || switchTo !== current).map(plan => {
    function total(cache: boolean, batch: boolean) {
      return plan.traffic.reduce((sum,{model,portion})=>sum+trafficCost(model,workload,portion,cache,batch),0);
    }
    const base = total(false,false);
    const cacheOnly = total(true,false);
    const blended = total(true,true);
    const useBatch = blended <= cacheOnly;
    const afterBatch = useBatch ? blended : cacheOnly;
    // Moving traffic to batch can displace cache savings. Attribute cache on final live traffic.
    const batchOnly = useBatch ? total(false,true) : base;
    const change = Math.max(0,currentCost-base);
    return {...plan, cost:afterBatch, savings:[
      plan.kind === 'switch' ? change : 0,
      plan.kind === 'route' ? change : 0,
      Math.max(0,batchOnly-afterBatch),
      Math.max(0,base-batchOnly),
      afterBatch*.2
    ]};
  });
  // A low probability of easy traffic is a sensitivity case even when a full switch wins.
  const selected = plans.reduce((best, next)=> next.cost < best.cost ? next : best);
  const routing = plans.find(plan=>plan.kind==='route');
  return {workload, current:current.name, currentCost, recommended:selected.name, reason:selected.reason,
    optimized:selected.cost, savings:selected.savings,
    routing: routing ? {name:routing.name, reason:routing.reason, cost:routing.cost} : null,
    options: sorted.slice(0,3).map(model=>({name:model.name, provider:model.provider, cost:listCost(model,workload),
      tier:model.tiers[workload.task], source:model.source,
      tradeOff:model.tiers[workload.task] === 3 ? 'Highest screening tier. Check task-specific quality on your samples.' :
        model.tiers[workload.task] === 2 ? 'Balanced tier. Validate edge cases and failure rate.' :
        'Economy tier. Use a narrow acceptance test before switching.'}))};
}

export function calculate(value: unknown) {
  const lines = validateWorkloads(value).map(assess);
  const current = lines.reduce((sum,line)=>sum+line.currentCost,0);
  const optimized = lines.reduce((sum,line)=>sum+line.optimized,0);
  const contributions = levers.map((name,index)=>({name,value:lines.reduce((sum,line)=>sum+line.savings[index],0)}));
  return {current,optimized,monthly:Math.max(0,current-optimized),annual:Math.max(0,current-optimized)*12,
    commitment:optimized*.2, contributions, lines, pricingDate:'2026-12-16'};
}

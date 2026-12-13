import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
export function seed(file,name) {
 const html=fs.readFileSync(path.join(root,'design',file+'.dc.html'),'utf8');
 const script=html.match(/<script\b[^>]*type="text\/x-dc"[^>]*>([\s\S]*?)<\/script>/)?.[1];
 const start=script?.match(new RegExp('\\bvar '+name+'\\s*=\\s*'));
 if(!start) throw Error(`Missing ${file}.${name}`);
 const tail=script.slice(start.index+start[0].length);
 // Scan one literal only; never evaluate the exported component or its helpers.
 let depth=0,quote='',escape=false,end=0;
 for(;end<tail.length;end++){const c=tail[end];if(quote){if(escape)escape=false;else if(c==='\\')escape=true;else if(c===quote)quote='';continue;}if(c==='"'||c==="'"){quote=c;continue;}if(c==='['||c==='{')depth++;if(c===']'||c==='}')depth--;if(depth===0)break;}
 return new Function('"use strict"; return ('+tail.slice(0,end+1)+');')();
}
export const money=n=>Math.round((n+Number.EPSILON)*100)/100;
const channels=['Online store','Instagram Shop','Wholesale','Marketplace'];
let state=20261213;const random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
const barcode=i=>{const body='08600114'+String(6000+i).padStart(4,'0');return body+((10-[...body].reduce((n,d,j)=>n+Number(d)*(j%2?3:1),0)%10)%10);};
const slug=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9\s-]/g,'').trim().replace(/\s+/g,'-');
const at=(day,min=600)=>{const d=new Date(Date.UTC(2026,11,day,0,min));return d.toISOString().slice(0,16);};
const date=s=>{const [d,m,y]=s.split(' ');return `${y}-${String(['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'].indexOf(m)+1).padStart(2,'0')}-${d.padStart(2,'0')}`;};
const P0=seed('Products','P0'),init=seed('ProductEdit','INIT');
// Material, origin, size, care, weight and fictional workshop for each product line.
const details=[
 ['merino lambswool','Portugal','130 × 180 cm','Hand wash cold or dry clean',1.4,'Serra Weavers'],
 ['merino lambswool','Portugal','130 × 180 cm','Hand wash cold or dry clean',1.4,'Serra Weavers'],
 ['washed flax linen','Lithuania','four 45 × 45 cm napkins','Machine wash at 30°C and air dry',.32,'Alder Flax Studio'],
 ['washed flax linen','Lithuania','four 45 × 45 cm napkins','Machine wash at 30°C and air dry',.32,'Alder Flax Studio'],
 ['washed flax linen','Lithuania','140 × 180 cm','Machine wash at 30°C and air dry',.65,'Alder Flax Studio'],
 ['waffle-woven cotton','Portugal','two 40 × 60 cm towels','Machine wash at 40°C',.3,'Vale Loom'],
 ['cotton and wool bouclé','Portugal','50 × 50 cm, cover only','Dry clean',.28,'Vale Loom'],
 ['pure beeswax','England','six 25 cm tapers','Trim wicks to 5 mm before lighting',.36,'Stillwick Workshop'],
 ['plant wax','England','four 20 cm candles','Trim wicks and burn on a heatproof tray',.6,'Stillwick Workshop'],
 ['unscented plant wax','England','7 × 20 cm','Trim wick before each burn',.7,'Stillwick Workshop'],
 ['soy wax with cedar and fig fragrance','England','240 g in an amber glass jar','Trim wick to 5 mm and burn for up to four hours',.52,'Stillwick Workshop'],
 ['soy wax with citrus fragrance','England','240 g in a frosted glass jar','Trim wick to 5 mm and burn for up to four hours',.52,'Stillwick Workshop'],
 ['solid brushed brass','India','24 cm long','Wipe with a soft dry cloth',.12,'Amber Forge'],
 ['glazed stoneware','Portugal','350 ml','Dishwasher safe',.35,'Rill Clayworks'],
 ['glazed stoneware','Portugal','350 ml','Dishwasher safe',.35,'Rill Clayworks'],
 ['oiled walnut','Slovenia','40 × 22 cm','Hand wash and oil occasionally',.9,'Bramble Woodshop'],
 ['mouth-blown clear glass','Poland','one litre, 25 cm tall','Hand wash with warm water',.65,'Quiet Glass Studio'],
 ['washed flax linen','Lithuania','85 × 70 cm with adjustable ties','Machine wash at 30°C',.25,'Alder Flax Studio'],
 ['olive wood','Tunisia','three 30 cm spoons','Hand wash and oil occasionally',.22,'Grove Handworks'],
 ['glazed stoneware','Portugal','four 27 cm plates','Dishwasher safe',2.8,'Rill Clayworks'],
 ['unglazed ceramic with a glazed interior','Portugal','12 cm diameter','Wipe clean; use a nursery pot inside',.55,'Rill Clayworks'],
 ['unglazed ceramic with a glazed interior','Portugal','24 cm diameter','Wipe clean; use a nursery pot inside',1.8,'Rill Clayworks'],
 ['glazed stoneware','Portugal','three vases, 10–16 cm tall','Rinse by hand',.6,'Rill Clayworks'],
 ['glazed stoneware','Portugal','9 cm diameter with a fitted lid','Hand wash and dry thoroughly',.25,'Rill Clayworks'],
 ['solid brushed brass','India','two 8 cm holders','Wipe with a soft dry cloth',.4,'Amber Forge'],
 ['handwoven seagrass','Vietnam','35 × 30 cm','Brush gently and keep dry',.65,'Reedbank Workshop'],
 ['air-dried grasses and flowers','England','45 cm stems tied as one bundle','Keep dry and out of direct sun',.12,'Meadow Archive'],
 ['oiled oak','Slovenia','60 cm rail with five hooks','Wipe with a damp cloth',.8,'Bramble Woodshop'],
 ['linen, soy wax and stoneware','Portugal','30 × 22 cm gift box','Wash textiles cold and ceramics by hand',1.2,'Hollow Pine Home'],
 ['merino wool, soy wax and stoneware','Portugal','35 × 28 cm gift box','Hand wash the wool and ceramic pieces',2,'Hollow Pine Home'],
 ['washed flax linen','Lithuania','140 × 180 cm','Machine wash at 30°C and air dry',.65,'Alder Flax Studio']
];
export const products=P0.map((p,i)=>{const [material,origin,size,care,weight,maker]=details[i];const s=slug(p[1]);const family=i<2?'wool-throw':i<4?'linen-napkin-set':(i===4||i===30)?'linen-tablecloth':(i===13||i===14)?'stoneware-mug':'';const colour=family?p[1].split(', ')[1]:null;const inb=p[9].match(/(\d+) on (\d+) (\w+)/);const image=`images/products/${s}.webp`;return {sku:p[0],slug:s,name:p[1],category:p[2],price:p[3],unitCost:p[4],units30:p[5],netSales30:p[6],perDay7:p[7],stock:p[8],inbound:inb?{qty:+inb[1],date:`${inb[3]==='Jan'?'2027-01':'2026-12'}-${inb[2].padStart(2,'0')}`}:null,returnRate:p[10],dailyUnits30:p[11],status:p[12],note:p[13],compareAt:null,description:i===0?init.desc:`Made in ${origin} from ${material}, with a quiet finish for everyday use. Sized at ${size}. ${care}.`,maker:`${maker}, ${origin}`,weightKg:weight,barcode:i===0?init.barcode:barcode(i),collections:i===0?init.tags:[p[2],...(i%3===0?['Winter']:[])],channels:{'Online store':true,'Instagram Shop':true,'Marketplace':true,'Wholesale':i>0&&i%9===0},chargeTax:true,trackStock:true,keepSelling:false,colourwayGroup:family,colourway:colour?colour[0].toUpperCase()+colour.slice(1):null,image,photos:[{src:image,caption:'Main photo'},...(i===0?[['weave','Close-up of the weave'],['fringe','Fringe detail'],['sofa','On a sofa'],['folded','Folded, with scale']].map(([suffix,caption])=>({src:`images/products/${s}-${suffix}.webp`,caption})):[])],history:i===0?seed('ProductEdit','ACT').map(([d,text])=>{const m=d.match(/(\d+) (\w+), (.*)/);return {text,at:`2026-${m[2]==='Nov'?'11':'12'}-${m[1].padStart(2,'0')}T${m[3]}`};}):[{text:'Product details and care instructions reviewed.',at:'2026-12-06T10:30'},{text:'Stock count checked at the studio.',at:'2026-11-18T11:00'},{text:'Product record created.',at:'2026-10-08T09:00'}]};});
const C=seed('Customers','C'),O=seed('Orders','O0'),index=seed('Orders','P');
const conflicts=[];
for(const c of C)if(c[5]>=0&&c[2]>=7&&c[3]<350)conflicts.push(`${c[0]}, ${c[1]}: rendering helper calls this Loyal because spending is below $350; SEG definition says Champion for 7+ recent orders, so Champion retained.`);
export const customers=C.map((c,i)=>{const loc=c[1].split(', ');return {id:`c-${String(i+1).padStart(4,'0')}`,listIndex:i,name:c[0],email:`${slug(c[0])}.${i+1}@example.com`,city:loc[0],state:loc[1],orders:c[2],totalSpent:c[3],firstOrder:date(c[4]),lastOrder:at(c[5],c[6]),segment:c[5]<0?'At risk':c[2]>=7?'Champion':c[2]>=3?'Loyal':c[2]===2?'Promising':'New',subscribed:!!c[7]};});
const find=(name,loc,count)=>customers.find(c=>c.name===name&&`${c.city}, ${c.state}`===loc&&c.orders===count)||customers.find(c=>c.name===name&&`${c.city}, ${c.state}`===loc);
for(const row of [...seed('Orders','CUSTS'),...seed('ModalCreateOrder','CUSTS'),...O.map(o=>[o[1],o[2],o[14]])]){const [name,loc,count]=row;const existing=find(name,loc,count);if(existing){if(existing.orders!==count)conflicts.push(`${name}, ${loc}: index says ${count} orders; detailed customer row says ${existing.orders}. Detailed row retained.`);continue;}const parts=loc.split(', '),i=customers.length+1;customers.push({id:`c-${String(i).padStart(4,'0')}`,name,email:`${slug(name)}.${i}@example.com`,city:parts[0],state:parts[1],orders:count,totalSpent:0,firstOrder:'2026-11-01',lastOrder:'2026-12-12T10:00',segment:count>=7?'Champion':count>=3?'Loyal':count===2?'Promising':'New',subscribed:random()>.3});}
export const orders=O.map(o=>{const candidates=customers.filter(c=>c.name===o[1]&&`${c.city}, ${c.state}`===o[2]);const c=candidates.find(c=>c.lastOrder===at(o[9],o[10]))||candidates.find(c=>c.listIndex!==undefined&&C[c.listIndex][8].some(h=>h[0]===o[0]))||find(o[1],o[2],o[14]);if(!c)throw Error(`Missing customer ${o[1]}`);const subtotal=money(o[3].reduce((s,[i,q])=>s+index[i][2]*q,0));if(subtotal!==o[5])conflicts.push(`#${o[0]}: seed subtotal ${o[5]} differs from catalog subtotal ${subtotal}; difference carried as wholesale discount.`);return {id:'#'+o[0],placedAt:at(o[9],o[10]),customerId:c.id,channel:channels[o[4]],lines:o[3].map(([i,qty])=>({sku:index[i][1],qty,price:index[i][2]})),subtotal,discount:money(subtotal-o[5]+o[6]),discountCode:o[16]|| (o[6]&&o[5]>60?'HOLIDAY15':subtotal!==o[5]?'WHOLESALE50':null),shipping:o[7],total:money(o[5]-o[6]+o[7]),status:({open:'Unfulfilled',late:'Blocked',unpaid:'Blocked',shipped:'Shipped',return:'Return requested',refunded:'Returned'})[o[8]],payment:o[11],delivery:o[17]?'Local pickup':o[12]?'Express, 1–2 days':'Standard, 3–5 days',...(o[8]==='late'?{lateDays:13-o[9],blockedReason:o[13]}:{}),...(o[8]==='unpaid'?{blockedReason:'Awaiting payment'}:{}),...(['return','refunded'].includes(o[8])?{returnReason:o[13]}:{})};});
for(const m of seed('Main','ORDERS')){const o=orders.find(o=>o.id===m.id);if(!o)throw Error(`Main-only order ${m.id}`);if(o.total!==m.total)conflicts.push(`${m.id}: Main total ${m.total} differs from Orders total ${o.total}; Orders retained.`);}
// Use the Analytics heatmap for weekday/hour weights. Its evening cells are
// boosted to reflect the accompanying brief's majority-evening buying pattern.
const heat=seed('Analytics','D').heat;
const dayWeights=heat.map(row=>row.reduce((sum,n)=>sum+n,0));
const pickWeighted=items=>{
 let cursor=random()*items.reduce((sum,item)=>sum+item.weight,0);
 for(const item of items){cursor-=item.weight;if(cursor<0)return item.value;}
 return items.at(-1).value;
};
const dayMs=86400000;
const historyTime=(firstDay,lastOrder,used,forceFirst)=>{
 const start=Date.parse(firstDay+'T00:00:00Z');
 const end=Date.parse(lastOrder+'Z');
 const days=[];
 for(let t=start;t<end;t+=dayMs){
  const weekday=(new Date(t).getUTCDay()+6)%7;
  // Exclude midnight, clip the last day before lastOrder, and avoid used minutes.
  const lastMinute=Math.min(1439,Math.ceil((end-t)/60000)-1);
  const dayStamp=new Date(t).toISOString().slice(0,10);
  const available=lastMinute-[...used].filter(stamp=>stamp.startsWith(dayStamp)&&stamp.slice(11)!=='00:00').length;
  if(available>0)days.push({value:{t,weekday,lastMinute},weight:dayWeights[weekday]*available/1439});
  if(forceFirst)break;
 }
 if(!days.length)throw Error(`No free history time for ${firstDay} before ${lastOrder}`);
 const day=pickWeighted(days);
 const minutes=[];
 for(let minute=1;minute<=day.lastMinute;minute++){
  const stamp=new Date(day.t+minute*60000).toISOString().slice(0,16);
  if(!used.has(stamp))minutes.push(minute);
 }
 const minute=pickWeighted(minutes.map(minute=>{
  const hour=Math.floor(minute/60);
  return {value:minute,weight:heat[day.weekday][hour]*(hour>=18&&hour<23?3:1)};
 }));
 const stamp=new Date(day.t+minute*60000).toISOString().slice(0,16);
 used.add(stamp);
 return stamp;
};
// Basket generation has its own random stream so changing basket choices does
// not move the customer's previously generated purchase dates.
let basketState=706;
const basketRandom=()=>{basketState=(Math.imul(basketState,1664525)+1013904223)>>>0;return basketState/4294967296;};
const basketKey=lines=>lines.map(l=>`${l.sku}:${l.qty}`).sort().join('|');
const active=products.filter(p=>p.status==='Active');
const templates=[];
const addTemplate=items=>{
 const counts=new Map();for(const p of items)counts.set(p.sku,(counts.get(p.sku)||0)+1);
 const lines=[...counts].map(([sku,qty])=>({sku,qty,price:products.find(p=>p.sku===sku).price}));
 templates.push({lines,items:items.length,subtotal:items.reduce((sum,p)=>sum+p.price,0),key:basketKey(lines)});
};
for(let i=0;i<active.length;i++){
 addTemplate([active[i]]);
 for(let j=i;j<active.length;j++){
  addTemplate([active[i],active[j]]);
  for(let k=j;k<active.length;k++)addTemplate([active[i],active[j],active[k]]);
 }
}
const historyOrders=[];
const historyCount=customers.reduce((sum,c)=>sum+c.orders,0)-O.length;
const itemBudget=[Math.round(historyCount*.78),Math.round(historyCount*.17)];itemBudget.push(historyCount-itemBudget[0]-itemBudget[1]);
const itemUsed=[0,0,0];
const marketingCodes=new Set(seed('Marketing','CODES').map(row=>row[0]));
for(const code of ['HOLIDAY15','WELCOME10','FREESHIP75','CYBER25'])if(!marketingCodes.has(code))throw Error(`Missing marketing code ${code}`);
const candidatesFor=(placedAt,first,taste)=>{
 const month=Number(placedAt.slice(5,7)),day=placedAt.slice(5,10);
 const variants=[];
 for(const template of templates){
  if(template.lines.some(line=>line.sku==='AC-SET-24')&&(month<10||day>'12-24'))continue;
  // Avoid stacking repeats of the same SKU; most quantities stay at one.
  const quantityPenalty=template.items-template.lines.length;
  let affinity=0;
  for(const line of template.lines){
   const product=products.find(p=>p.sku===line.sku);
   affinity+=taste.includes(product.category)?1.2:0;
   if(month>=10&&(product.category==='Candles'||product.category==='Gift sets'||product.sku.startsWith('WT-')))affinity+=1.1;
   if(month>=3&&month<=5&&(product.sku.startsWith('CP-')||product.sku==='BV-TRIO-3'))affinity+=1.6;
   if(product.sku.startsWith('SM-')||product.sku==='WH-TWL-2')affinity+=.4;
  }
  const baseScore=affinity/template.items-quantityPenalty*2.5;
  const rules=[{code:null,discount:0}];
  if(first)rules.push({code:'WELCOME10',discount:money(template.subtotal*.1)});
  if(month===12&&day<='12-24'&&template.subtotal>60)rules.push({code:'HOLIDAY15',discount:money(template.subtotal*.15)});
  if(day>='11-27'&&day<='12-01')rules.push({code:'CYBER25',discount:money(template.subtotal*.25)});
  for(const rule of rules){
   const shippingOptions=template.subtotal>75?[0]:[7.5,14];
   for(const shipping of shippingOptions){
    const code=rule.code||(shipping===0&&basketRandom()<.18?'FREESHIP75':null);
    variants.push({...template,shipping,discount:rule.discount,discountCode:code,totalCents:Math.round((template.subtotal-rule.discount+shipping)*100),score:baseScore+(shipping===14?-.6:0)+(code?-.25:0)+basketRandom()*.7});
   }
  }
 }
 return variants;
};
const planBaskets=(slots,residual,fixed)=>{
 const categories=[...new Set(products.map(p=>p.category))];
 const taste=[...categories]; // shuffled explicitly for reproducibility
 for(let i=taste.length-1;i>0;i--){const j=Math.floor(basketRandom()*(i+1));[taste[i],taste[j]]=[taste[j],taste[i]];}
 taste.length=basketRandom()<.5?2:3;
 const earliestFixed=fixed.reduce((first,o)=>o.placedAt<first?o.placedAt:first,'9999');
 const pools=slots.map((slot,i)=>candidatesFor(slot.placedAt,i===0&&slot.placedAt<earliestFixed,taste));
 const pending=[...itemUsed];
 const desired=slots.map(()=>{
  const weights=itemBudget.map((budget,i)=>Math.max(0,budget-pending[i]));
  let cursor=basketRandom()*weights.reduce((sum,n)=>sum+n,0),index=0;
  for(;index<2;index++){cursor-=weights[index];if(cursor<0)break;}
  pending[index]++;
  return index+1;
 });
 // A bounded beam explores complete customer histories instead of splitting
 // their total into identical payments. Reserve a tiny final reconciliation.
 let beam=[{spent:0,chosen:[],score:0,keys:new Set(fixed.map(o=>basketKey(o.lines)))}];
 for(let i=0;i<slots.length;i++){
  const final=i===slots.length-1;
  const next=new Map();
  const pool=pools[i];
  const ranked=[...pool].sort((a,b)=>(b.score-Math.abs(b.items-desired[i])*2)-(a.score-Math.abs(a.items-desired[i])*2));
  // Keep amounts and different SKUs available, not merely the top taste match.
  const sampled=[];const seen=new Set();
  for(const option of ranked){const key=option.totalCents+':'+option.items;if(!seen.has(key)){sampled.push(option);seen.add(key);}if(sampled.length===160)break;}
  const sortedByAmount=final?[...pool].sort((a,b)=>a.totalCents-b.totalCents):null;
  for(const state of beam){
   const remaining=residual-state.spent;
   let options=sampled;
   if(final){
    options=[];
    for(const option of sortedByAmount){
     if(option.totalCents<remaining)continue;
     if(option.totalCents>remaining+300)break;
     const adjustment=option.totalCents-remaining;
     if(adjustment&&(option.discountCode||adjustment>Math.min(300,Math.floor(option.subtotal*100*.07))))continue;
     options.push({...option,discount:money(option.discount+adjustment/100),discountCode:adjustment?'PRICE-MATCH':option.discountCode,totalCents:remaining,adjustment});
    }
   }
   for(const option of options){
    const spent=state.spent+option.totalCents;
    if(spent>residual||(!final&&residual-spent<(slots.length-i-1)*1200))continue;
    const previous=state.chosen.at(-1)?.key;
    const score=state.score+option.score-Math.abs(option.items-desired[i])*2-(state.keys.has(option.key)?4:0)-(previous===option.key?15:0)-(option.adjustment||0)/100;
    const candidate={spent,chosen:[...state.chosen,option],score,keys:new Set([...state.keys,option.key])};
    if(final){
     const incumbent=next.get(spent);
     const adjustment=option.adjustment||0,previousAdjustment=incumbent?.chosen.at(-1).adjustment||0;
     // Exact campaign/shipping fits beat price matches; otherwise use the
     // smallest adjustment available before comparing customer preferences.
     if(spent===residual&&(!incumbent||adjustment<previousAdjustment||(adjustment===previousAdjustment&&incumbent.score<score)))next.set(spent,candidate);
    }
    else if(!next.has(spent)||next.get(spent).score<score)next.set(spent,candidate);
   }
  }
  if(!next.size)throw Error(`No believable basket plan for ${slots.length} orders totaling $${residual/100}`);
  const expected=residual*(i+1)/slots.length;
  beam=[...next.values()].sort((a,b)=>(b.score-Math.abs(b.spent-expected)/1600)-(a.score-Math.abs(a.spent-expected)/1600)).slice(0,120);
 }
 return beam.sort((a,b)=>b.score-a.score)[0].chosen;
};

for(const c of customers){
 const fixed=orders.filter(o=>o.customerId===c.id);
 const source=c.listIndex===undefined?null:C[c.listIndex];
 const remaining=c.orders-fixed.length;
 if(remaining<0)throw Error(`Too many orders: ${c.name}`);
 const spent=money(fixed.reduce((sum,o)=>sum+o.total,0));
 if(!source){
  c.totalSpent=money(spent+remaining*(35+Math.floor(random()*35)));
  if(fixed.length)c.lastOrder=fixed.reduce((latest,o)=>o.placedAt>latest?o.placedAt:latest,'');
 }
 const residual=Math.round((c.totalSpent-spent)*100);
 if(residual<0||(!remaining&&residual!==0))throw Error(`Cannot reconcile ${c.name}: ${residual}`);
 const used=new Set(fixed.map(o=>o.placedAt));
 // C's at-risk rows have no O0 order: materialize their exact latest-order
 // timestamp once. This is a design anchor, not a sampled history timestamp.
 const needsLatestAnchor=source&&!fixed.length;
 const slots=[];
 const cutoff=fixed.reduce((first,o)=>o.placedAt<first?o.placedAt:first,c.lastOrder);
 for(let j=0;j<remaining;j++){
  const isLatestAnchor=needsLatestAnchor&&j===remaining-1;
  const hasFirstDay=fixed.some(o=>o.placedAt.slice(0,10)===c.firstOrder);
  const placedAt=isLatestAnchor?c.lastOrder:historyTime(c.firstOrder,cutoff,used,j===0&&!hasFirstDay);
  if(isLatestAnchor)used.add(placedAt);
  slots.push({placedAt});
 }
 slots.sort((a,b)=>a.placedAt.localeCompare(b.placedAt));
 const plan=remaining?planBaskets(slots,residual,fixed):[];
 for(let j=0;j<remaining;j++){
  const basket=plan[j];
  itemUsed[basket.items-1]++;
  const order={id:'#pending',placedAt:slots[j].placedAt,customerId:c.id,channel:'Online store',lines:basket.lines,subtotal:basket.subtotal,discount:basket.discount,discountCode:basket.discountCode,shipping:basket.shipping,total:basket.totalCents/100,status:'Shipped',payment:'Visa',delivery:basket.shipping===14?'Express, 1–2 days':'Standard, 3–5 days'};
  orders.push(order);historyOrders.push(order);
 }
 const all=orders.filter(o=>o.customerId===c.id).sort((a,b)=>a.placedAt.localeCompare(b.placedAt));
 if(source&&all[0].placedAt.slice(0,10)!==c.firstOrder)conflicts.push(`${c.id} ${c.name}: stated firstOrder ${c.firstOrder} conflicts with earliest seeded order ${all[0].placedAt}; stated date retained.`);
 if(!source){c.firstOrder=all[0].placedAt.slice(0,10);c.lastOrder=all.at(-1).placedAt;}
}
historyOrders.sort((a,b)=>a.placedAt.localeCompare(b.placedAt)||a.customerId.localeCompare(b.customerId));
for(const [i,order] of historyOrders.entries())order.id='#'+(21000+i);
orders.sort((a,b)=>b.placedAt.localeCompare(a.placedAt)||+b.id.slice(1)-+a.id.slice(1));
if(process.argv[1]===fileURLToPath(import.meta.url)){const dir=path.join(root,'client/src/data/generated');fs.mkdirSync(dir,{recursive:true});for(const [name,value] of Object.entries({products,customers,orders,'seed-conflicts':[...new Set(conflicts)]}))fs.writeFileSync(path.join(dir,name+'.json'),JSON.stringify(value,null,2)+'\n');console.log(`Generated ${products.length} products, ${customers.length} customers, ${orders.length} orders. ${new Set(conflicts).size} seed conflicts documented.`);}

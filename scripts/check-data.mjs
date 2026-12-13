import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {seed,money,products as expectedProducts,customers as expectedCustomers,orders as expectedOrders} from './generate-data.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=name=>JSON.parse(fs.readFileSync(path.join(root,'client/src/data/generated',name+'.json'),'utf8'));
const products=read('products'),customers=read('customers'),orders=read('orders'),conflicts=read('seed-conflicts');
const now='2026-12-13T14:20';
const unique=(rows,key)=>assert.equal(new Set(rows.map(r=>r[key])).size,rows.length,`Duplicate ${key}`);
const cents=n=>assert(Number.isFinite(n)&&Math.abs(n*100-Math.round(n*100))<1e-6,`Invalid money: ${n}`);
const past=s=>assert(/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2})?$/.test(s)&&Number.isFinite(Date.parse(s))&&s<=now,`Invalid/future date: ${s}`);
unique(products,'sku');unique(products,'slug');unique(products,'barcode');unique(customers,'id');unique(customers,'email');unique(orders,'id');
assert.equal(products.length,31);
const init=seed('ProductEdit','INIT'),wool=products[0];
for(const [key,source] of Object.entries({description:'desc',maker:'vendor',barcode:'barcode',collections:'tags',channels:'ch',slug:'handle'}))assert.deepEqual(wool[key],init[source],`Wool detail ${key}`);
assert.equal(wool.weightKg,Number(init.weight));
const P0=seed('Products','P0'),P=seed('Orders','P'),O=seed('Orders','O0'),C=seed('Customers','C');
const channel=['Online store','Instagram Shop','Wholesale','Marketplace'];
const bySku=new Map(products.map(p=>[p.sku,p])),byCustomer=new Map(customers.map(c=>[c.id,c]));
const seedAt=(day,minute)=>new Date(Date.UTC(2026,11,day,0,minute)).toISOString().slice(0,16);
const seedFirst=text=>{
 const [day,month,year]=text.split(' ');
 return `${year}-${String(['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'].indexOf(month)+1).padStart(2,'0')}-${day.padStart(2,'0')}`;
};
const indexed=customers.filter(c=>c.listIndex!==undefined);
assert.equal(indexed.length,C.length,'Every C row needs its own customer');
unique(indexed,'listIndex');
for(const c of indexed)assert(Number.isInteger(c.listIndex)&&c.listIndex>=0&&c.listIndex<C.length,'Invalid listIndex');
const sourceIds=new Set(O.map(o=>'#'+o[0]));
const seededCustomerIds=new Set(orders.filter(o=>sourceIds.has(o.id)).map(o=>o.customerId));
// The 36 C-only at-risk rows specify a latest timestamp but no O0 order.
// Their one materialized latest order keeps that exact design time (00:00).
const isCustomerAnchor=o=>{
 const c=byCustomer.get(o.customerId);
 return c&&c.listIndex!==undefined&&!seededCustomerIds.has(c.id)&&o.placedAt===c.lastOrder;
};
const sampledHistory=orders.filter(o=>!sourceIds.has(o.id)&&!isCustomerAnchor(o));
for(const c of customers){
 const own=orders.filter(o=>o.customerId===c.id);
 assert.equal(new Set(own.map(o=>o.placedAt)).size,own.length,`${c.id}: duplicate placedAt`);
 assert.equal(own.filter(o=>o.placedAt===c.lastOrder).length,1,`${c.id}: exactly one design latest order`);
 for(const o of own)assert(o.placedAt<=c.lastOrder,`${o.id}: after customer lastOrder`);
}
for(const o of sampledHistory){
 assert(o.placedAt<byCustomer.get(o.customerId).lastOrder,`${o.id}: history must be strictly before lastOrder`);
 assert(!o.placedAt.endsWith('T00:00'),`${o.id}: generated history at midnight`);
}
for(const source of O){
 const exact=indexed.filter(c=>c.name===source[1]&&`${c.city}, ${c.state}`===source[2]&&c.lastOrder===seedAt(source[9],source[10]));
 if(exact.length){assert.equal(exact.length,1,'Ambiguous source latest order');assert.equal(orders.find(o=>o.id==='#'+source[0]).customerId,exact[0].id,`#${source[0]}: latest-order customer ownership`);}
}
for(const source of seed('Main','ORDERS')){
 const o=orders.find(o=>o.id===source.id);
 const exact=indexed.filter(c=>c.name===source.name&&c.lastOrder===o.placedAt);
 if(exact.length===1)assert.equal(o.customerId,exact[0].id,`${source.id}: Main latest-order ownership`);
}
const hours=Array(24).fill(0),weekdays=Array(7).fill(0);
for(const o of sampledHistory){hours[Number(o.placedAt.slice(11,13))]++;weekdays[new Date(o.placedAt+'Z').getUTCDay()]++;}
const evening=hours.slice(18,23).reduce((sum,n)=>sum+n,0),quiet=hours.slice(0,7).reduce((sum,n)=>sum+n,0);
assert(evening>sampledHistory.length/2,'History must be mostly 18:00–23:00');
assert(quiet<sampledHistory.length*.1,'History must be quiet before 07:00');
assert(weekdays[5]>=Math.max(...weekdays.slice(0,5))&&weekdays[6]>=Math.max(...weekdays.slice(0,5)),'Friday and Saturday must be busiest history weekdays');
const basketSignature=o=>o.lines.map(l=>`${l.sku}:${l.qty}`).sort().join('|');
const history=orders.filter(o=>!sourceIds.has(o.id));
const repeatCustomers=customers.filter(c=>c.orders>=3);
const repetitive=repeatCustomers.filter(c=>{
 const own=orders.filter(o=>o.customerId===c.id);
 return new Set(own.map(basketSignature)).size/own.length<.6;
});
assert(repetitive.length<=repeatCustomers.length*.1,`Repetitive baskets: ${repetitive.length}/${repeatCustomers.length} customers have fewer than 60% distinct baskets`);
let adjacentRepeats=0,historyPairs=0;
for(const c of customers){
 const own=orders.filter(o=>o.customerId===c.id).sort((a,b)=>a.placedAt.localeCompare(b.placedAt));
 const generated=own.filter(o=>!sourceIds.has(o.id));
 assert(generated.filter(o=>o.discountCode==='PRICE-MATCH').length<=1,`${c.id}: multiple price-match adjustments`);
 for(let i=1;i<generated.length;i++){
  assert(Number(generated[i-1].id.slice(1))<Number(generated[i].id.slice(1)),`${c.id}: history IDs must increase with date`);
  historyPairs++;
  if(basketSignature(generated[i-1])===basketSignature(generated[i]))adjacentRepeats++;
 }
 // Generated history also precedes this customer's seeded order IDs.
 for(let i=1;i<own.length;i++)assert(Number(own[i-1].id.slice(1))<Number(own[i].id.slice(1)),`${c.id}: order IDs must increase with date`);
}
assert(adjacentRepeats<=historyPairs*.05,'Too many consecutive identical history baskets');
const marketingCodes=new Set(seed('Marketing','CODES').map(row=>row[0]));
for(const o of orders){
 const code=o.discountCode,monthDay=o.placedAt.slice(5,10),isHistory=!sourceIds.has(o.id);
 if(code){
  assert(marketingCodes.has(code)||['PRICE-MATCH','WHOLESALE50'].includes(code),`${o.id}: unknown discount code ${code}`);
  if(code==='HOLIDAY15'){
   assert(monthDay>='12-01'&&monthDay<='12-24'&&o.subtotal>60,`${o.id}: HOLIDAY15 outside its date/minimum rule`);
   assert.equal(o.discount,money(o.subtotal*.15),`${o.id}: HOLIDAY15 must be 15%`);
  }else if(code==='WELCOME10'){
   const first=orders.filter(order=>order.customerId===o.customerId).reduce((earliest,order)=>order.placedAt<earliest?order.placedAt:earliest,'9999');
   assert.equal(o.placedAt,first,`${o.id}: WELCOME10 is first-order only`);
   assert.equal(o.discount,money(o.subtotal*.1),`${o.id}: WELCOME10 must be 10%`);
  }else if(code==='FREESHIP75'){
   assert(o.subtotal>75&&o.shipping===0&&o.discount===0,`${o.id}: FREESHIP75 outside its rule`);
  }else if(code==='CYBER25'){
   assert(monthDay>='11-27'&&monthDay<='12-01',`${o.id}: CYBER25 outside 27 Nov–1 Dec`);
   assert.equal(o.discount,money(o.subtotal*.25),`${o.id}: CYBER25 must be 25%`);
  }else if(code==='PRICE-MATCH'){
   assert(o.discount>0&&o.discount<=3&&o.discount<=money(o.subtotal*.07),`${o.id}: excessive price-match discount`);
  }else if(code==='WHOLESALE50'){
   assert(!isHistory&&o.channel==='Wholesale'&&o.discount===money(o.subtotal*.5),`${o.id}: invalid wholesale discount`);
  }else assert.fail(`${o.id}: missing validation rule for ${code}`);
 }
 if(isHistory){
  assert(o.discount<=o.subtotal,`${o.id}: discount exceeds subtotal`);
  assert(o.discount===0||code,`${o.id}: history discount needs a known rule`);
  assert(o.subtotal>75?o.shipping===0:[7.5,14].includes(o.shipping),`${o.id}: invalid history shipping`);
  assert.equal(o.delivery,o.shipping===14?'Express, 1–2 days':'Standard, 3–5 days',`${o.id}: shipping/delivery mismatch`);
 }
}
const itemCounts=[0,0,0];let qtyOne=0,lineCount=0;
for(const o of history){itemCounts[Math.min(2,o.lines.reduce((sum,l)=>sum+l.qty,0)-1)]++;for(const line of o.lines){lineCount++;if(line.qty===1)qtyOne++;}}
for(const [i,target] of [.78,.17,.05].entries())assert(Math.abs(itemCounts[i]/history.length-target)<.03,`History item-count mix differs too far from 78/17/5: ${itemCounts}`);
assert(qtyOne/lineCount>.9,'History quantities should mostly be one');
let images=0;
for(const [i,p] of products.entries()){
 const s=P0[i];
 for(const [key,j] of Object.entries({sku:0,name:1,category:2,price:3,unitCost:4,units30:5,netSales30:6,perDay7:7,stock:8,returnRate:10,dailyUnits30:11,status:12,note:13}))assert.deepEqual(p[key],s[j],`${p.sku}.${key}`);
 assert.equal(p.dailyUnits30.length,30);assert(p.dailyUnits30.every(n=>Number.isInteger(n)&&n>=0));
 assert(/^08600114\d{5}$/.test(p.barcode));assert(p.weightKg>0);assert(p.description.length>70);assert(p.maker);
 assert(p.collections.length>=1&&p.collections.length<=3);assert.equal(p.compareAt,null);
 assert.deepEqual(Object.keys(p.channels).sort(),[...channel].sort());assert(Object.values(p.channels).every(v=>typeof v==='boolean'));
 assert(p.history.length>=2&&p.history.length<=4);for(const h of p.history){past(h.at);assert(h.at>='2026-10-01');assert(h.text);}
 if(p.inbound){assert(Number.isInteger(p.inbound.qty)&&p.inbound.qty>0);assert(/^202[67]-\d{2}-\d{2}$/.test(p.inbound.date));}
 assert.equal(p.image,`images/products/${p.slug}.webp`);assert.deepEqual(p.photos[0],{src:p.image,caption:'Main photo'});assert.equal(p.photos.length,i===0?5:1);
 for(const photo of p.photos){const filename=path.join(root,'client/public',photo.src);assert(fs.existsSync(filename),`Missing image ${photo.src}`);const data=fs.readFileSync(filename);assert(data.length<150000,`Oversize image ${photo.src}`);assert.equal(data.toString('ascii',0,4),'RIFF');assert.equal(data.toString('ascii',8,12),'WEBP');let dimensions;for(let off=12;off+8<data.length;){const type=data.toString('ascii',off,off+4),size=data.readUInt32LE(off+4),body=off+8;if(type==='VP8 ')dimensions=[data.readUInt16LE(body+6)&0x3fff,data.readUInt16LE(body+8)&0x3fff];if(type==='VP8X')dimensions=[1+data.readUIntLE(body+4,3),1+data.readUIntLE(body+7,3)];off=body+size+(size%2);}assert.deepEqual(dimensions,[800,800],`Dimensions ${photo.src}`);images++;}
}
for(const [i,o] of orders.entries()){
 assert(/^#\d+$/.test(o.id));assert(byCustomer.has(o.customerId));past(o.placedAt);if(i)assert(orders[i-1].placedAt>=o.placedAt,'Orders not newest first');
 assert(channel.includes(o.channel));assert(['Unfulfilled','Blocked','Shipped','Return requested','Returned'].includes(o.status));
 assert(['Standard, 3–5 days','Express, 1–2 days','Local pickup'].includes(o.delivery));assert(o.payment);assert(o.lines.length);
 for(const l of o.lines){assert(bySku.has(l.sku));assert.equal(l.price,bySku.get(l.sku).price);assert(Number.isInteger(l.qty)&&l.qty>0);}
 assert.equal(o.subtotal,money(o.lines.reduce((n,l)=>n+l.qty*l.price,0)));assert.equal(o.total,money(o.subtotal-o.discount+o.shipping));
 for(const n of [o.subtotal,o.discount,o.shipping,o.total]){cents(n);assert(n>=0);}
 if(o.status==='Return requested'||o.status==='Returned')assert(o.returnReason);
 if(o.status==='Blocked')assert(o.blockedReason);
 if(!O.some(s=>'#'+s[0]===o.id))assert(+o.id.slice(1)<22000,'History id must be below #22000');
}
for(const s of O){const o=orders.find(o=>o.id==='#'+s[0]);assert(o,`Missing seed order ${s[0]}`);const c=byCustomer.get(o.customerId);assert.equal(c.name,s[1]);assert.equal(`${c.city}, ${c.state}`,s[2]);assert.equal(o.channel,channel[s[4]]);assert.equal(o.total,money(s[5]-s[6]+s[7]));assert.equal(o.shipping,s[7]);assert.equal(o.discount,money(o.subtotal-s[5]+s[6]));assert.equal(o.payment,s[11]);assert.deepEqual(o.lines,s[3].map(([i,qty])=>({sku:P[i][1],qty,price:P[i][2]})));assert.equal(o.placedAt,`2026-12-${String(s[9]).padStart(2,'0')}T${String(Math.floor(s[10]/60)).padStart(2,'0')}:${String(s[10]%60).padStart(2,'0')}`);if(s[8]==='return')assert.equal(o.returnReason,s[13]);if(s[8]==='late')assert.equal(o.blockedReason,s[13]);}
for(const c of customers){assert(c.email.endsWith('@example.com'));assert(c.city&&c.state);past(c.firstOrder);past(c.lastOrder);const own=orders.filter(o=>o.customerId===c.id);assert.equal(own.length,c.orders,`${c.id} count`);assert.equal(money(own.reduce((n,o)=>n+o.total,0)),c.totalSpent,`${c.id} total`);assert.equal(own[0].placedAt,c.lastOrder,`${c.id} last order`);assert(['Champion','Loyal','Promising','New','At risk','Lapsed'].includes(c.segment));const days=(Date.parse(now)-Date.parse(c.lastOrder))/86400000;if(c.segment==='Champion')assert(c.orders>=7&&days<=60);if(c.segment==='Loyal')assert(c.orders>=3&&c.orders<=6&&days<=90);if(c.segment==='Promising')assert(c.orders===2&&days<=60);if(c.segment==='New')assert(c.orders===1&&days<=60);if(c.segment==='At risk')assert(c.orders>=3&&days>=120);if(c.segment==='Lapsed')assert(c.orders<=2&&days>365);const first=own.at(-1).placedAt.slice(0,10);if(first!==c.firstOrder)assert(conflicts.some(t=>t.startsWith(c.id+' ')&&t.includes('stated firstOrder')),`Undocumented first-order conflict ${c.id}`);}
for(const [i,s] of C.entries()){const c=customers.find(c=>c.listIndex===i);assert(c,`Missing customer listIndex ${i}`);assert.equal(c.firstOrder,seedFirst(s[4]),`Row ${i} firstOrder`);assert.equal(c.lastOrder,seedAt(s[5],s[6]),`Row ${i} lastOrder`);assert.equal(c.segment,s[5]<0?'At risk':s[2]>=7?'Champion':s[2]>=3?'Loyal':s[2]===2?'Promising':'New',`Row ${i} segment`);assert.equal(c.name,s[0]);assert.equal(`${c.city}, ${c.state}`,s[1]);assert.equal(c.orders,s[2]);assert.equal(c.totalSpent,s[3]);for(const h of s[8]){const o=orders.find(o=>o.id==='#'+h[0]);assert(o);assert.equal(o.customerId,c.id);assert.equal(o.total,h[3]);}}
for(const source of ['Orders','ModalCreateOrder'])for(const s of seed(source,'CUSTS'))assert(customers.some(c=>c.name===s[0]&&`${c.city}, ${c.state}`===s[1]),`Missing ${s[0]}`);
for(const s of seed('Main','ORDERS')){const o=orders.find(o=>o.id===s.id);assert(o);assert.equal(o.total,s.total);assert.equal(o.channel,s.channel);}
for(const s of seed('Main','STOCK')){const p=bySku.get(s.sku);assert.equal(p.stock,s.stock);assert.equal(p.perDay7,s.rate);}
assert.deepEqual(products,expectedProducts,'Products are stale; run generate:data');
assert.deepEqual(customers,expectedCustomers,'Customers are stale; run generate:data');
assert.deepEqual(orders,expectedOrders,'Orders are stale; run generate:data');
console.log(`PASS: ${products.length} products, ${customers.length} customers, ${orders.length} orders, ${images} images.`);
console.log(`PASS: seed fidelity, unique IDs, catalog prices, totals, customer rollups, date cutoff, relative image paths and 800×800 WebP files under 150 KB.`);
console.log(`NOTE: ${conflicts.length} source inconsistencies documented in generated/seed-conflicts.json; detailed customer rows, Orders seeds and SEG definitions take precedence.`);
console.log(`PASS: ${indexed.length} unique listIndex mappings with exact row stats and recency-based order ownership.`);
console.log(`PASS: unique customer timestamps; ${sampledHistory.length} history orders strictly before lastOrder; zero sampled history at midnight.`);
console.log(`PASS: history buying pattern: ${evening}/${sampledHistory.length} evening, ${quiet} before 07:00; Friday ${weekdays[5]}, Saturday ${weekdays[6]} (busiest).`);
console.log(`NOTE: ${orders.filter(isCustomerAnchor).length} C-only latest-order anchors retain exact design midnight timestamps.`);
console.log(`PASS: basket diversity: ${repetitive.length}/${repeatCustomers.length} repetitive customers; ${adjacentRepeats}/${historyPairs} adjacent history baskets repeated.`);
console.log(`PASS: history item mix: ${itemCounts.join('/')} one/two/three-plus items (${itemCounts.map(n=>(n/history.length*100).toFixed(1)+'%').join('/')}); ${qtyOne}/${lineCount} lines have qty 1.`);
console.log('PASS: discount eligibility and amounts, shipping rules, bounded price matches, and chronological history IDs.');

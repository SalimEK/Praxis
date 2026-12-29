'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const source=fs.readFileSync('legal.js','utf8'),build=JSON.parse(fs.readFileSync('version.json','utf8')).build;
const appUrl='https://example.test/Stamilevo-Living/',scriptUrl=appUrl+'sw.js';
const updater=source.slice(source.indexOf('// Release updates.'));
class Node {
  constructor(tag,text=''){this.tag=tag;this.textContent=text;this.dataset={};this.children=[];this.classList={add(){},remove(){}};}
  setAttribute(){}
  append(...nodes){this.children.push(...nodes)}
  replaceChildren(...nodes){this.children=nodes}
  insertBefore(node,before){this.children.splice(this.children.indexOf(before),0,node)}
  remove(){}
  get text(){return this.textContent+' '+this.children.map(x=>x.text).join(' ')}
}
class FakeMessageChannel {
  constructor(){this.port1={close(){}};this.port2={postMessage:data=>queueMicrotask(()=>this.port1.onmessage?.({data}))}}
}
const worker=(release,url=scriptUrl)=>({state:'activated',scriptURL:url,addEventListener(){},postMessage(message,[port]){if(message.type==='PRAXIS_GET_RELEASE'&&release!==null)port.postMessage({type:'PRAXIS_RELEASE',release:String(release)})}});
function boot({published=build,active=build,registrationResult='no-pending',updateError=false,blocked='',fetchError=false}={}){
  const panel=new Node('section'),record={queries:[],registrations:[],updates:0,reloads:0};
  let reg={scope:appUrl,active:worker(active),waiting:null,installing:null,addEventListener(){},async update(){record.updates++;if(updateError)throw Error('update failed')}};
  const sw={controller:worker(build),async getRegistration(){return reg},async register(url,opts){record.registrations.push([url,opts]);const newWorker=worker(published,url);
     if(registrationResult==='waiting')reg.waiting=newWorker;
     else if(registrationResult==='active')reg.active=newWorker;
     return reg;
  },addEventListener(){}};
  const document={visibilityState:'hidden',createElement:tag=>new Node(tag),querySelector(s){if(s.includes('meta[name'))return {content:String(build)};if(s==='[data-praxis-update-settings]')return panel;return null},addEventListener(){},getElementById(){return null},body:new Node('body')};
  const location={href:appUrl,reload(){record.reloads++}};
  const context={document,navigator:{serviceWorker:sw,onLine:true},window:{addEventListener(){},location},location,URL,Date,MessageChannel:FakeMessageChannel,console,setTimeout:(cb,ms)=>setTimeout(cb,Math.min(ms,15)),clearTimeout,fetch:async(url,opts)=>{record.queries.push([url,opts]);if(fetchError)throw Error('offline');return {ok:true,json:async()=>({build:published})}},praxisUpdateBlockReason:()=>blocked};
  vm.createContext(context);vm.runInContext(updater.replace('window.PraxisUpdates={connect,refresh,','window.PraxisUpdates={connect,refresh,check,apply,'),context);
  const api=context.window.PraxisUpdates;api.connect(reg);
  return {api,record,panel,sw,reg};
}
(async()=>{
 let x=boot();await x.api.check(true);assert.match(x.panel.text,/latest available version/);assert.match(x.panel.text,new RegExp('Build '+build+' verified online'));assert.equal(x.record.queries[0][1].cache,'no-store');assert.match(x.record.queries[0][0],/^\.\/version\.json\?check=\d+-[a-z0-9]+$/);
 x=boot({fetchError:true});await x.api.check(true);assert.match(x.panel.text,/Could not verify/);assert.doesNotMatch(x.panel.text,/latest available/);
 x=boot({published:build-1});await x.api.check(true);assert.match(x.panel.text,/still catching up/);assert.doesNotMatch(x.panel.text,/latest available/);
 x=boot({published:build+1,active:build+1,blocked:'Save the draft first.'});await x.api.check(true);assert.match(x.panel.text,/Restart to finish update/);assert.equal(x.record.registrations.length,0);x.api.apply();assert.match(x.panel.text,/Save the draft first/);assert.equal(x.record.reloads,0);
 x=boot({published:build+1,active:build+1});await x.api.check(true);x.api.apply();assert.equal(x.record.reloads,1);
 x=boot({fetchError:true,active:build+1});await x.api.check(true);assert.match(x.panel.text,/Restart to finish update/);
 x=boot({published:build+1,active:build,registrationResult:'waiting'});await x.api.check(true);assert.match(x.panel.text,/Update now/);assert.equal(x.record.registrations.length,1);assert.match(x.record.registrations[0][0],new RegExp('sw\\.js\\?release='+(build+1)+'&check=\\d+$'));assert.equal(x.record.registrations[0][1].scope,'./');assert.equal(x.record.registrations[0][1].updateViaCache,'none');
 x=boot({published:build+1,active:null});await x.api.check(true);assert.match(x.panel.text,/available but not ready/);assert.doesNotMatch(x.panel.text,/latest available/);
 x=boot({published:build,updateError:true});await x.api.check(true);assert.match(x.panel.text,/could not be prepared/);assert.doesNotMatch(x.panel.text,/latest available/);
 // Reopening retains the authoritative versioned script URL instead of silently resetting it.
 const startup=source.slice(source.indexOf("  if ('serviceWorker' in navigator) {"),source.indexOf('  let began = false;'));
 async function startupRegister(existing){
   const calls=[];const sw={getRegistration:async()=>existing,register:async(url,opts)=>{calls.push([url,opts]);return {scope:appUrl,active:worker(build)}}};
   const ctx={navigator:{serviceWorker:sw},location:{href:appUrl},URL,document:{readyState:'complete'},window:{PraxisUpdates:{connect:r=>calls.push(r),registrationFailed(){throw Error('registration failed')}}}};
   vm.runInNewContext(startup,ctx);await new Promise(setImmediate);return calls;
 }
 let existing={scope:appUrl,active:worker(build,scriptUrl+'?release='+build)};
 assert.deepEqual(await startupRegister(existing),[existing]);
 const calls=await startupRegister(undefined);assert.equal(calls[0][0],'./sw.js');assert.equal(calls[0][1].updateViaCache,'none');
 // Version probes never use the offline cache or stale navigation shell.
 const handlers={};vm.runInNewContext(fs.readFileSync('sw.js','utf8'),{self:{registration:{scope:appUrl},addEventListener:(type,fn)=>handlers[type]=fn},URL,Set,Date,Promise});
 let response=false;handlers.fetch({request:{method:'GET',url:appUrl+'version.json?check=123',mode:'cors'},respondWith:()=>response=true});assert.equal(response,false);
 let releaseReply;handlers.message({data:{type:'PRAXIS_GET_RELEASE'},source:{type:'window',url:appUrl,id:'test'},ports:[{postMessage:x=>releaseReply=x}]});assert.equal(releaseReply.type,'PRAXIS_RELEASE');assert.equal(releaseReply.release,String(build));
 console.log('PASS: network-confirmed update metadata, active release restart, guard, stale worker bypass, uncertainty, and versioned registration retention');
})().catch(e=>{console.error(e);process.exitCode=1});

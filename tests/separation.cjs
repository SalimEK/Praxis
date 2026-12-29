'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'..','app.js'),'utf8'),storage=new Map();
function open(){const app={innerHTML:'',className:'',insertAdjacentHTML(){}},c={console,window:{scrollTo(){}},document:{addEventListener(){},getElementById:id=>id==='app'?app:null,querySelectorAll:()=>[]},navigator:{},localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)}};
vm.runInNewContext(source,c);return{c,app}}
let {c}=open();const old=c.freshStore();old.becoming=c.bDemoPresentationData(c.bNow());old.lists.Notes=[{id:'note',name:'Private note'}];old.lists['To-do']=[{id:'task',name:'Existing action',done:false}];c.validState(old);const original=JSON.stringify(old);storage.set('daywell_v4',original);
let {c:next,app}=open();assert(!next.hbad);assert.equal(storage.get('daywell_v4'),original);assert(!app.innerHTML.includes('data-go="Becoming"'));assert(app.innerHTML.includes('Daily progress'));assert(app.innerHTML.includes('class="home-wordmark" aria-label="Stamilevo: Living"'));assert(app.innerHTML.includes('./assets/stamilevo-living-wordmark.svg'));assert(app.innerHTML.includes('Your life, in every tense.'));assert(app.innerHTML.includes('data-go="Settings"'));
next.view='Settings';next.render();assert(!app.innerHTML.includes('Becoming has its own home'));assert(!app.innerHTML.includes('https://salimek.github.io/Becoming/'));
next.HS.lists['To-do'][0].done=true;assert(next.hsave());assert.equal(JSON.stringify(next.HS.becoming),JSON.stringify(old.becoming));assert.equal(next.HS.lists.Notes[0].name,'Private note');assert(!storage.has('becoming_v1'));
console.log('PASS Stamilevo Living continuity: Home no longer launches Becoming; no transfer link in Settings; existing growth and ordinary organizer records unchanged on startup; normal task edits leave growth history intact.');

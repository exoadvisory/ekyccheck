const $=s=>document.querySelector(s),m=$('#m');if(/[?&]hide=1/.test(location.search))document.body.classList.add('hide');
const el=(t,a={},...c)=>{const e=document.createElement(t);for(const k in a){if(k in e&&k!=='list')e[k]=a[k];else e.setAttribute(k,a[k])}e.append(...c.filter(x=>x!=null));return e};
const tick=()=>new Promise(r=>setTimeout(r,40));let py=null,B=null,urls=[],own=[],items=[],cur=null;
const url=(b,type)=>{const u=URL.createObjectURL(new Blob([b],{type}));urls.push(u);return u};
const api=(fn,a={})=>{const f=py.globals.get('api');let j;try{j=JSON.parse(f(fn,JSON.stringify(a)))}finally{f.destroy()}if(j&&j.error)throw Error(j.error);return j};
const oops=e=>{m.prepend(el('p',{className:'err'},'Something went wrong: '+e.message));scrollTo(0,0)};
// from here the browser refuses every connection from this page
function lock(){const c=el('meta',{});c.httpEquiv='Content-Security-Policy';c.content="default-src 'none'; connect-src 'none'; img-src blob: data:; style-src 'self' 'unsafe-inline'; script-src 'wasm-unsafe-eval'; frame-src 'none'; form-action 'none'";document.head.append(c)}
async function start(){try{B=JSON.parse(sessionStorage.getItem('ekyc')||'null')}catch(e){}
 if(!B||Date.now()-B.at>12*36e5||!B.files['engine.py'].includes('def sbox')){sessionStorage.removeItem('ekyc');location.replace('./');return}
 try{py=await loadPyodide();await py.loadPackage('pymupdf',{messageCallback(){}});for(const n in B.files)py.FS.writeFile(n,B.files[n]);py.runPython("import sys;sys.path.insert(0,'.');from web import api");lock();await tick();home()}
 catch(e){$('#s').textContent='The checker could not start: '+e.message+'. Check the internet connection and reload.'}}
async function take(list){const f=[...list].filter(x=>/\.pdf$/i.test(x.name));if(!f.length)return;const s=$('#fs');for(const x of f){s.textContent='Reading '+f.length+' file'+(f.length>1?'s':'')+'…';await tick();const n=x.name.replace(/[\/\0]/g,'_');py.FS.writeFile('/w/'+n,new Uint8Array(await x.arrayBuffer()));api('add',{n})}home()}
function home(){own=[];urls.forEach(URL.revokeObjectURL);urls=[];$('#bar').hidden=true;const g=api('groups'),any=g.cases.length+g.others.length;
 const inp=el('input',{type:'file',id:'f',accept:'application/pdf,.pdf',multiple:true});inp.onchange=()=>take(inp.files).catch(oops);
 const drop=el('div',{className:'drop'},inp,el('label',{className:'pick',htmlFor:'f'},any?'Add more PDFs':'Choose PDFs'),el('p',{className:'mute',id:'fs',role:'status'},'Or drop them here: the eKYC and its insurer documents. Several cases at once is fine.'));
 drop.ondragover=e=>{e.preventDefault();drop.classList.add('over')};drop.ondragleave=()=>drop.classList.remove('over');drop.ondrop=e=>{e.preventDefault();drop.classList.remove('over');take(e.dataTransfer.files).catch(oops)};
 m.replaceChildren(el('h1',{},'eKYC checker'),el('p',{className:'lock'},'Offline: this page can no longer send anything out. Your PDFs stay on this computer.'));
 if(B.warn)m.append(el('p',{className:'warn'},B.warn));m.append(drop);
 for(const c of g.cases){const ds=c.docs.map(d=>{const i=el('input',{type:'checkbox',checked:true});i.dataset.f=d;return el('label',{style:'display:block'},i,' ',el('span',{className:'pii'},d))});
  const b=el('button',{className:'main'},'Check');b.onclick=()=>run(c,ds.map(x=>x.firstChild).filter(i=>i.checked).map(i=>i.dataset.f),b);
  m.append(el('div',{className:'card case'},el('div',{},el('b',{className:'pii'},c.file),el('p',{className:'mute'},[c.product,c.pages+' pages'].filter(Boolean).join(' · ')),...(ds.length?ds:[el('p',{className:'mute'},'No insurer document found for this client')])),b))}
 const o=g.others;if(o.length)m.append(el('details',{open:!g.cases.length},el('summary',{},'Not matched to an eKYC ('+o.length+')'),el('ul',{},...o.map(x=>el('li',{className:'pii'},x.file+(x.locked?' (needs a password)':x.bad?' (could not be opened)':''))))));
 if(any)m.append(el('p',{},el('button',{onclick:()=>location.reload()},'Clear all files')));
 m.append(el('p',{className:'foot'},'SUP list read '+B.supAt+'. Signed in as '+B.email+'. Uses Pyodide (MPL 2.0) and PyMuPDF (AGPL 3.0); users of this page can ask EXO for its source code.'))}
async function run(c,docs,b){b.disabled=true;b.textContent='Checking…';try{await tick();const r=api('check',{file:c.file,docs});cur={c,docs,r};show()}catch(e){b.disabled=false;b.textContent='Check';oops(e)}}
const picture=(im,x)=>{api('crop',{file:cur.c.file,page:x.page,rect:x.rect});im.src=url(py.FS.readFile('/crop.png'),'image/png')};
/*UI*/
const W2={form:'Compare with the insurer or platform form',docs:'Look at the uploaded documents',ekyc:'Read in the eKYC',ndorse:'Look in nDorse'};
function card(x){const can=!!x.rect,it={x,pick:x.st==='throwback'?'tb':'',ta:null};
 const ta=it.ta=el('textarea',{value:x.comment||'',rows:2,placeholder:'What to type on the eKYC'});ta.setAttribute('aria-label','Comment for '+x.title);
 const ex=it.ex=el('input',{type:'checkbox',checked:!!x.exact});
 const bT=el('button',{className:'tb'},'Throw back'),bF=el('button',{className:'fine'},'Fine'),more=el('div',{className:'more'});let drawn=false;
 const pic=()=>{if(drawn||!can)return;drawn=true;const im=el('img',{alt:'Part of page '+x.page+' to circle'});more.prepend(im);picture(im,x)};
 if(can)more.append(el('label',{className:'mute exact'},ex,' This is the exact wording the FC should use (typed without an outline)'));more.prepend(can?el('label',{className:'mute'},'Comment to type on the eKYC',ta):el('p',{className:'mute'},'There is no exact spot to circle. Use "Add your own point" below if you want it on the marked eKYC.'));
 const d=el('div',{className:'card it '+x.st},el('div',{className:'top'},el('div',{className:'q'},el('b',{},x.title),x.page?el('span',{className:'mute'},' Page '+x.page):null,x.hint?el('p',{className:'mute'},x.hint):null),el('div',{className:'pick2',role:'group'},bT,bF)),
  x.text?el('div',{},el('p',{className:'mute small'},'What the FC wrote'),el('div',{className:'quote pii'},x.text)):null,more);
 const set=v=>{it.pick=v;bT.setAttribute('aria-pressed',v==='tb');bF.setAttribute('aria-pressed',v==='ok');d.classList.toggle('isok',v==='ok');more.hidden=!(v==='tb'||(v===''&&x.st==='review'&&can));if(!more.hidden)setTimeout(pic,30);tot()};
 bT.onclick=()=>set(it.pick==='tb'?'':'tb');bF.onclick=()=>set(it.pick==='ok'?'':'ok');items.push(it);set(it.pick);return d}
const chosen=()=>items.filter(i=>i.pick==='tb'&&i.x.rect);
function tot(){const n=chosen().length+own.length,q=items.filter(i=>!i.pick).length;$('#sum').textContent=(q?q+' still need'+(q>1?'':'s')+' your decision. ':'All decided. ')+(n?n+' point'+(n>1?'s':'')+' to mark':'Nothing to mark');$('#go').disabled=!n}
function show(){items=[];own=[];const {c,r,docs}=cur,s=r.summary,by=t=>r.items.filter(x=>x.st===t),T=by('throwback'),Q=[...by('review'),...by('read')];$('#bar').hidden=false;
 m.replaceChildren(el('p',{},el('button',{onclick:home},'← All cases')),el('h1',{className:'pii'},c.file),el('p',{className:'mute'},s.type+' eKYC · '+(s.myinfo?'MyInfo':'not MyInfo')+(s.formdate?' · insurer form signed '+s.formdate:'')+' · '+(docs.length?docs.length+' insurer document'+(docs.length>1?'s':''):'no insurer document added')));
 m.append(el('div',{className:'card steps'},el('ol',{},el('li',{},el('b',{},T.length+' to throw back.'),' Found by the checker. Press Fine if you disagree.'),el('li',{},el('b',{},Q.length+' for you to decide.'),' Press Throw back or Fine for each.'),el('li',{},el('b',{},r.todo.length+' to check yourself.'),' The checker cannot do these yet.'),el('li',{},el('b',{},'Mark eKYC'),' to save a copy with the circles and comments.'))));
 m.append(el('h2',{},'Payor, budget and payment method'),el('div',{className:'card'},el('table',{},el('tr',{},...['Product','Payor','Premium','Payment method','Policy / premium term'].map(h=>el('th',{},h))),...s.pay.map(p=>el('tr',{},...[p.product,p.payor,p.premium,p.mode,p.term].map(v=>el('td',{},v||'-'))))),el('p',{},'Budget: '+(s.budget.join(', ')||'none shown'))));
 m.append(el('h2',{},'1. Throw back'));T.length?T.forEach(x=>m.append(card(x))):m.append(el('p',{className:'mute'},'Nothing found.'));
 m.append(el('h2',{},'2. You decide'));Q.length?Q.forEach(x=>m.append(card(x))):m.append(el('p',{className:'mute'},'Nothing to decide.'));
 m.append(el('h2',{},'3. Check these yourself'),el('p',{className:'mute'},'Tick as you go. If something is wrong, add it as your own point below.'));
 for(const w in W2){const a=r.todo.filter(x=>x.where===w);if(a.length)m.append(el('div',{className:'card todo'},el('b',{},W2[w]),...a.map(x=>el('label',{},el('input',{type:'checkbox'}),el('span',{},x.say)))))}
 const list=el('div',{}),pg=el('input',{type:'number',min:1}),fi=el('input',{type:'text'}),co=el('input',{type:'text'}),ad=el('button',{},'Add point'),msg=el('p',{className:'err'}),oe=el('input',{type:'checkbox'});
 pg.setAttribute('aria-label','Page');fi.setAttribute('aria-label','Words to circle');co.setAttribute('aria-label','Comment');pg.placeholder='Page';fi.placeholder='Words on that page to circle';co.placeholder='What to type';
 ad.onclick=()=>{msg.textContent='';if(!pg.value||!fi.value.trim()){msg.textContent='Fill in the page and the words to circle.';return}const p={page:+pg.value,find:fi.value.trim(),comment:co.value.trim(),exact:oe.checked};own.push(p);const x=el('button',{},'Remove'),l=el('p',{},'Page '+p.page+': "'+p.find+'" → '+(p.comment||'circle only')+' ',x);x.onclick=()=>{own=own.filter(o=>o!==p);l.remove();tot()};list.append(l);fi.value=co.value='';oe.checked=false;tot()};
 m.append(el('h2',{},'Add your own point'),el('div',{className:'card'},el('div',{className:'grid'},pg,fi,co),el('label',{className:'mute exact'},oe,' This is the exact wording the FC should use (typed without an outline)'),msg,list,el('p',{},ad)));
 const d=s.formdate||'',rk=el('input',{type:'checkbox',id:'rk',checked:!!d}),rt=el('input',{type:'text',id:'rt',value:'Application signed on '+(d||'DD/MM/YYYY')+', re-sign eKYC due to amendment.'});rt.setAttribute('aria-label','Re-sign remark');
 m.append(el('h2',{},'Re-sign remark'),el('div',{className:'card'},el('label',{},rk,' Type this under Appointed Representative\'s Remarks'),rt));
 const sec=[...new Set(r.done.map(x=>x.sec))];
 m.append(el('details',{className:'card'},el('summary',{},'Already checked, no issue found ('+r.done.length+')'),el('p',{className:'mute'},'Nothing to do here. Open it only if you want to see what was covered.'),...sec.map(k=>el('div',{className:'donesec'},el('b',{},k),el('ul',{},...r.done.filter(x=>x.sec===k).map(x=>el('li',{},x.say)))))));
 tot();scrollTo(0,0)}
/*END*/
$('#go').onclick=async()=>{const g=$('#go');g.disabled=true;g.textContent='Marking…';await tick();try{const on=chosen();const r=api('mark',{file:cur.c.file,points:[...on.map(i=>({page:i.x.page,rect:i.x.rect,comment:i.ta.value,exact:i.ex.checked})),...own],remark:$('#rk').checked?$('#rt').value:''});
 const n=cur.c.file.replace(/\.pdf$/i,'')+' (marked).pdf';const a=el('a',{href:url(py.FS.readFile('/marked.pdf'),'application/pdf'),download:n});document.body.append(a);a.click();a.remove();$('#sum').textContent='Saved in Downloads: '+(document.body.classList.contains('hide')?'marked copy':n)}catch(e){oops(e);tot()}g.textContent='Mark eKYC';g.disabled=false};
start();

const $=s=>document.querySelector(s),m=$('#m');if(/[?&]hide=1/.test(location.search))document.body.classList.add('hide');
const el=(t,a={},...c)=>{const e=document.createElement(t);for(const k in a){if(k in e&&k!=='list')e[k]=a[k];else e.setAttribute(k,a[k])}e.append(...c.filter(x=>x!=null));return e};
const tick=()=>new Promise(r=>setTimeout(r,40));let py=null,B=null,urls=[],own=[],items=[],cur=null;
const url=(b,type)=>{const u=URL.createObjectURL(new Blob([b],{type}));urls.push(u);return u};
const api=(fn,a={})=>{const f=py.globals.get('api');let j;try{j=JSON.parse(f(fn,JSON.stringify(a)))}finally{f.destroy()}if(j&&j.error)throw Error(j.error);return j};
const oops=e=>{m.prepend(el('p',{className:'err'},'Something went wrong: '+e.message));scrollTo(0,0)};
// from here the browser refuses every connection from this page
function lock(){const c=el('meta',{});c.httpEquiv='Content-Security-Policy';c.content="default-src 'none'; connect-src 'none'; img-src blob: data:; style-src 'self' 'unsafe-inline'; script-src 'wasm-unsafe-eval'; frame-src 'none'; form-action 'none'";document.head.append(c)}
async function start(){try{B=JSON.parse(sessionStorage.getItem('ekyc')||'null')}catch(e){}
 if(!B||Date.now()-B.at>12*36e5){sessionStorage.removeItem('ekyc');location.replace('./');return}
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
function card(x,i){const L={throwback:'Throwback',review:'Review',read:'To read'}[x.st],can=!!x.rect;
 const cb=el('input',{type:'checkbox',checked:x.st==='throwback'&&can,id:'c'+i,disabled:!can});const ta=el('textarea',{value:x.comment||'',rows:2,placeholder:'What to type on the eKYC'});ta.setAttribute('aria-label','Comment for '+x.title);
 const d=el('div',{className:'card it '+x.st+(cb.checked?'':' off')},el('div',{className:'top'},cb,el('label',{htmlFor:'c'+i},el('span',{className:'tag'},L),el('span',{className:'mute'},(x.page?'p'+x.page+' · ':'')+'rule '+x.no),el('div',{},x.title))),x.text?el('div',{className:'quote pii'},x.text):null);
 if(can){const im=el('img',{alt:'Part of page '+x.page+' to circle'});const draw=()=>{if(im.src)return;api('crop',{file:cur.c.file,page:x.page,rect:x.rect});im.src=url(py.FS.readFile('/crop.png'),'image/png')};if(cb.checked)setTimeout(draw,30);cb.addEventListener('change',()=>cb.checked&&draw());d.append(im,el('div',{className:'cm'},ta))}
 cb.onchange=()=>{d.classList.toggle('off',!cb.checked);tot()};items.push({x,cb,ta});return d}
function tot(){const n=items.filter(i=>i.cb.checked).length+own.length;$('#sum').textContent=n?n+' point'+(n>1?'s':'')+' ticked for marking':'Nothing ticked';$('#go').disabled=!n}
function show(){items=[];own=[];const {c,r,docs}=cur,s=r.summary,by=t=>r.items.filter(x=>x.st===t);
 const T=by('throwback'),V=by('review'),D=by('read'),O=by('ok');let n=0;
 m.replaceChildren(el('p',{},el('button',{onclick:home},'← All cases')),el('h1',{className:'pii'},c.file),el('p',{className:'mute'},s.type+' eKYC · '+(s.myinfo?'MyInfo':'not MyInfo')+(s.formdate?' · insurer form signed '+s.formdate:'')+' · '+(docs.length?docs.length+' insurer document'+(docs.length>1?'s':''):'no insurer document compared')),
  el('p',{},el('b',{},T.length+' throwback, '+V.length+' to review, '+D.length+' to read, '+O.length+' OK, '+r.left.length+' not checked')));
 m.append(el('h2',{},'Payor, budget and payment method'),el('div',{className:'card'},el('table',{},el('tr',{},...['Product','Payor','Premium','Payment method','Policy / premium term'].map(h=>el('th',{},h))),...s.pay.map(p=>el('tr',{},...[p.product,p.payor,p.premium,p.mode,p.term].map(v=>el('td',{},v||'-'))))),el('p',{},'Budget: '+(s.budget.join(', ')||'none shown')),el('p',{className:'mute'},'Payment method is as written in the eKYC. Compare it with the insurer form.')));
 for(const [t,a,e] of [['Throwback',T,'No throwback point found by the script.'],['Review',V,'Nothing to review.'],['To read',D,'']]){if(!a.length&&!e)continue;m.append(el('h2',{},t));a.length?a.forEach(x=>m.append(card(x,n++))):m.append(el('p',{className:'mute'},e))}
 const list=el('div',{});const pg=el('input',{type:'number',min:1}),fi=el('input',{type:'text'}),co=el('input',{type:'text'}),ad=el('button',{},'Add point'),msg=el('p',{className:'err'});
 pg.setAttribute('aria-label','Page');fi.setAttribute('aria-label','Words to circle');co.setAttribute('aria-label','Comment');pg.placeholder='Page';fi.placeholder='Words on that page to circle';co.placeholder='What to type';
 ad.onclick=()=>{msg.textContent='';if(!pg.value||!fi.value.trim()){msg.textContent='Fill in the page and the words to circle.';return}const p={page:+pg.value,find:fi.value.trim(),comment:co.value.trim()};own.push(p);const x=el('button',{},'Remove');const l=el('p',{},'p'+p.page+' · "'+p.find+'" → '+(p.comment||'circle only')+' ',x);x.onclick=()=>{own=own.filter(o=>o!==p);l.remove();tot()};list.append(l);fi.value=co.value='';tot()};
 m.append(el('h2',{},'Add your own point'),el('div',{className:'card'},el('div',{className:'grid'},pg,fi,co),msg,list,el('p',{},ad)));
 const d=s.formdate||'';const rk=el('input',{type:'checkbox',id:'rk',checked:!!d}),rt=el('input',{type:'text',id:'rt',value:'Application signed on '+(d||'DD/MM/YYYY')+', re-sign eKYC due to amendment.'});rt.setAttribute('aria-label','Re-sign remark');
 m.append(el('h2',{},'Re-sign remark'),el('div',{className:'card'},el('label',{},rk,' Type this under Appointed Representative\'s Remarks'),rt));
 m.append(el('h2',{},'The rest'),el('div',{className:'card'},el('details',{},el('summary',{},O.length+' OK'),el('ul',{},...O.map(x=>el('li',{},'Rule '+x.no+': '+x.title))))),el('div',{className:'card'},el('details',{open:false},el('summary',{},r.left.length+' not checked by the script'),el('ul',{},...r.left.map(x=>el('li',{},'Rule '+x.no+' ('+x.by+'): '+x.title))))),r.na?el('p',{className:'mute'},r.na+' rules do not apply to this case.'):null);
 $('#bar').hidden=false;tot();scrollTo(0,0)}
$('#go').onclick=async()=>{const g=$('#go');g.disabled=true;g.textContent='Marking…';await tick();try{const on=items.filter(i=>i.cb.checked);const r=api('mark',{file:cur.c.file,points:[...on.map(i=>({page:i.x.page,rect:i.x.rect,comment:i.ta.value})),...own],remark:$('#rk').checked?$('#rt').value:''});
 const n=cur.c.file.replace(/\.pdf$/i,'')+' (marked).pdf';const a=el('a',{href:url(py.FS.readFile('/marked.pdf'),'application/pdf'),download:n});document.body.append(a);a.click();a.remove();$('#sum').textContent='Saved in Downloads: '+(document.body.classList.contains('hide')?'marked copy':n)}catch(e){oops(e);tot()}g.textContent='Mark eKYC';g.disabled=false};
start();

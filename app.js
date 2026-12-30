const $=s=>document.querySelector(s),m=$('#m');if(/[?&]hide=1/.test(location.search))document.body.classList.add('hide');
const el=(t,a={},...c)=>{const e=document.createElement(t);for(const k in a){if(k in e&&k!=='list')e[k]=a[k];else e.setAttribute(k,a[k])}e.append(...c.filter(x=>x!=null));return e};
const tick=()=>new Promise(r=>setTimeout(r,40));let py=null,B=null,urls=[],items=[],cur=null;
const url=(b,type)=>{const u=URL.createObjectURL(new Blob([b],{type}));urls.push(u);return u};
const api=(fn,a={})=>{const f=py.globals.get('api');let j;try{j=JSON.parse(f(fn,JSON.stringify(a)))}finally{f.destroy()}if(j&&j.error)throw Error(j.error);return j};
// newest page every time: a browser may keep an older copy for some minutes
const VER='12',newest=()=>new Promise(r=>{const e=document.createElement('script');e.src='version.js?t='+Date.now();e.onload=()=>r(window.LATEST||VER);e.onerror=()=>r(VER);document.head.append(e)});
const stale=async()=>{const n=await newest(),p=new URLSearchParams(location.search);if(n===VER||p.get('v')===n)return false;p.set('v',n);p.set('new',1);location.replace('./?'+p);return true};
const oops=e=>{m.prepend(el('p',{className:'err'},'Something went wrong: '+e.message));scrollTo(0,0)};
// from here the browser refuses every connection from this page
function lock(){const c=el('meta',{});c.httpEquiv='Content-Security-Policy';c.content="default-src 'none'; connect-src 'none'; img-src blob: data:; style-src 'self' 'unsafe-inline'; script-src 'wasm-unsafe-eval'; frame-src 'none'; form-action 'none'";document.head.append(c)}
async function start(){if(await stale())return;try{B=JSON.parse(sessionStorage.getItem('ekyc')||'null')}catch(e){}
 if(!B||Date.now()-B.at>12*36e5||B.ver!==VER){sessionStorage.removeItem('ekyc');location.replace('./?v='+VER+(B?'&new=1':''));return}
 try{py=await loadPyodide();await py.loadPackage('pymupdf',{messageCallback(){}});for(const n in B.files)py.FS.writeFile(n,B.files[n]);py.runPython("import sys;sys.path.insert(0,'.');from web import api");lock();await tick();home()}
 catch(e){$('#s').textContent='The checker could not start: '+e.message+'. Check the internet connection and reload.'}}
async function take(list){const f=[...list].filter(x=>/\.pdf$/i.test(x.name));if(!f.length)return;const s=$('#fs');for(const x of f){s.textContent='Reading '+f.length+' file'+(f.length>1?'s':'')+'…';await tick();const n=x.name.replace(/[\/\0]/g,'_');py.FS.writeFile('/w/'+n,new Uint8Array(await x.arrayBuffer()));api('add',{n})}home()}
const given={};
function pickCase(f,cs){const s=el('select',{},el('option',{value:''},'Add to a case…'),...cs.map(c=>el('option',{value:c.file},c.file+(c.product?' · '+c.product:''))));s.setAttribute('aria-label','Add '+f+' to a case');s.className='pii';s.onchange=()=>{given[f]=s.value;home()};return s}
function home(){urls.forEach(URL.revokeObjectURL);urls=[];for(const f in pdfs){URL.revokeObjectURL(pdfs[f]);delete pdfs[f]}$('#bar').hidden=true;const g=api('groups'),any=g.cases.length+g.others.length;
 const inp=el('input',{type:'file',id:'f',accept:'application/pdf,.pdf',multiple:true});inp.onchange=()=>take(inp.files).catch(oops);
 const drop=el('div',{className:'drop'},inp,el('label',{className:'pick',htmlFor:'f'},any?'Add more PDFs':'Choose PDFs'),el('p',{className:'mute',id:'fs',role:'status'},'Or drop them here: the eKYC and its insurer documents. Several cases at once is fine.'));
 drop.ondragover=e=>{e.preventDefault();drop.classList.add('over')};drop.ondragleave=()=>drop.classList.remove('over');drop.ondrop=e=>{e.preventDefault();drop.classList.remove('over');take(e.dataTransfer.files).catch(oops)};
 m.replaceChildren(el('h1',{},'eKYC checker'),el('p',{className:'lock'},'Offline: this page can no longer send anything out. Your PDFs stay on this computer.'));
 if(B.warn)m.append(el('p',{className:'warn'},B.warn));m.append(drop);
 for(const c of g.cases){const ds=[...c.docs,...g.others.map(x=>x.file).filter(f=>given[f]===c.file)].map(d=>{const i=el('input',{type:'checkbox',checked:true});i.dataset.f=d;return el('label',{style:'display:block'},i,' ',el('span',{className:'pii'},d))});
  const b=el('button',{className:'main'},'Check');b.onclick=()=>run(c,ds.map(x=>x.firstChild).filter(i=>i.checked).map(i=>i.dataset.f),b);
  m.append(el('div',{className:'card case'},el('div',{},el('b',{className:'pii'},c.file),el('p',{className:'mute'},[c.product,c.pages+' pages'].filter(Boolean).join(' · ')),...(ds.length?ds:[el('p',{className:'mute'},'No insurer document found for this client')])),b))}
 const o=g.others.filter(x=>!g.cases.some(c=>c.file===given[x.file]));if(o.length)m.append(el('details',{open:true},el('summary',{},'Not matched to an eKYC ('+o.length+')'),el('ul',{},...o.map(x=>el('li',{className:'pii'},x.file+(x.locked?' (needs a password)':x.bad?' (could not be opened)':''),...(x.locked||x.bad||!g.cases.length?[]:[' ',pickCase(x.file,g.cases)]))))));
 if(any)m.append(el('p',{},el('button',{onclick:()=>location.reload()},'Clear all files')));m.append(el('p',{className:'mute small'},'Version '+VER));
 m.append(el('p',{className:'foot'},'SUP list read '+B.supAt+'. Signed in as '+B.email+'. Uses Pyodide (MPL 2.0) and PyMuPDF (AGPL 3.0); users of this page can ask EXO for its source code.'))}
async function run(c,docs,b){b.disabled=true;b.textContent='Checking…';try{await tick();const r=api('check',{file:c.file,docs});cur={c,docs,r};show()}catch(e){b.disabled=false;b.textContent='Check';oops(e)}}
const pdfs={},fullPdf=f=>pdfs[f]||(pdfs[f]=URL.createObjectURL(new Blob([py.FS.readFile('/w/'+f)],{type:'application/pdf'})));
const pic=(f,p,c)=>{api('crop',{file:f,page:p,clip:c});return url(py.FS.readFile('/crop.png'),'image/png')};
/*UI*/
const W2={form:'Compare with the insurer or platform form',ekyc:'Read in the eKYC',docs:'Look at the uploaded documents',ndorse:'Look in nDorse'};
const seen=new IntersectionObserver(a=>a.forEach(e=>{if(e.isIntersecting){seen.unobserve(e.target);e.target._load()}}),{rootMargin:'500px'});
// a page segment with a red box that can be moved, resized or redrawn; positions are PDF points
function viewer(o){const f=o.file,S=cur.r.sizes[f],v={page:o.page||1,rect:o.rect?[...o.rect]:null,rp:o.page||1,full:!o.rect,wait:!!o.wait};let c=null,on=false,job=0;
 const im=el('img',{alt:(o.edit?'eKYC':'Insurer document')+' page '+v.page,draggable:false}),bx=el('div',{className:o.edit?'rbox':'rbox look',tabIndex:o.edit?0:-1}),st=el('div',{className:'stage'+(o.edit?' edit':'')},im,bx),sc=el('div',{className:'scroll'},st),bar=el('div',{className:'vbar'}),w=el('div',{className:'viewer'},bar,sc);
 if(o.edit){bx.setAttribute('role','group');bx.setAttribute('aria-label','Red box. Arrow keys move it, Shift and arrow keys resize it.');for(const h of ['nw','n','ne','e','se','s','sw','w']){const d=el('i',{className:'h '+h});d.dataset.h=h;bx.append(d)}}
 const clip=()=>{const[W,H]=S[v.page-1],r=o.see||v.rect;if(o.tight&&r&&!v.full)return[Math.max(0,r[0]-14),Math.max(0,r[1]-3),Math.min(W,r[2]+14),Math.min(H,r[3]+3)];if(v.full||!r)return[0,0,W,H];let a=20,b=W-20;if(o.narrow){const n=Math.max(330,r[2]-r[0]+50),m=(r[0]+r[2])/2;a=Math.max(0,Math.min(m-n/2,W-n));b=Math.min(W,a+n)}return[Math.max(0,Math.min(a,r[0]-6)),Math.max(0,r[1]-(o.pad||44)),Math.min(W,Math.max(b,r[2]+6)),Math.min(H,r[3]+(o.pad||44))]};
 const place=()=>{const r=v.rect;bx.hidden=!r||v.rp!==v.page||!!o.quiet;if(bx.hidden)return;const W=c[2]-c[0],H=c[3]-c[1];Object.assign(bx.style,{left:(r[0]-c[0])/W*100+'%',top:(r[1]-c[1])/H*100+'%',width:(r[2]-r[0])/W*100+'%',height:(r[3]-r[1])/H*100+'%'})};
 const load=async()=>{const n=++job;try{const u=await pic(f,v.page,c);if(n===job)im.src=u}catch(e){oops(e)}};st._load=()=>{on=true;load()};
 const draw=()=>{sc.hidden=v.wait;c=clip();st.style.aspectRatio=(c[2]-c[0])+'/'+(c[3]-c[1]);st.style.maxWidth=o.tight&&!v.full?(c[2]-c[0])*2.2+'px':'';place();tools();if(on)load();if(v.full&&v.rect&&v.rp===v.page)requestAnimationFrame(()=>{sc.scrollTop=(v.rect[1]/S[v.page-1][1])*st.clientHeight-120})};
 const go=p=>{v.wait=false;v.page=Math.max(1,Math.min(S.length,p));draw()};
 const tools=()=>{const L=[];if(v.full){const s=el('input',{type:'number',min:1,max:S.length,value:v.wait?'':v.page,className:'pg'}),n=el('span',{className:'mute',role:'status'},'of '+S.length+(o.edit&&!v.wait&&cur.r.ttl[v.page-1]?' · '+cur.r.ttl[v.page-1]:''));s.setAttribute('aria-label','Page number');
   s.onchange=()=>{const p=+s.value;if(Number.isInteger(p)&&p>0&&p<=S.length)go(p);else n.textContent='Type a page from 1 to '+S.length+'.'};
   if(v.wait)L.push(el('span',{},'Page'),s,n);else L.push(el('button',{onclick:()=>go(v.page-1),disabled:v.page===1,ariaLabel:'Previous page'},'‹'),el('span',{},'Page'),s,n,el('button',{onclick:()=>go(v.page+1),disabled:v.page===S.length,ariaLabel:'Next page'},'›'));if(v.rect)L.push(el('button',{onclick:()=>{v.full=false;v.page=v.rp;if(v.moved)o.see=null;draw()}},'Back to the segment'))}
  else L.push(el('button',{onclick:()=>{v.full=true;draw()}},'Show whole page'));
  if(o.edit&&v.moved&&o.rect)L.push(el('button',{onclick:()=>{v.rect=[...o.rect];v.rp=v.page=o.page;v.moved=false;draw();o.on&&o.on(false)}},'Undo my changes'));
  if(o.edit&&o.quiet&&v.rect)L.push(el('span',{className:'mute small'},'No red box until you throw it back. You can also drag on the picture to draw one.'));
  if(o.edit&&!o.quiet)L.push(el('span',{className:'mute small'},v.rect?'Drag the red box to move it, its edges to resize, or drag anywhere else to redraw.':v.wait?'Type the page number and press Enter.':'Drag on the page to draw the red box.'));bar.replaceChildren(...(o.label?[el('b',{className:o.edit?'':'pii'},o.label)]:[]),...L)};
 const fix=r=>{const[W,H]=S[v.page-1];let[a,b,x,y]=[Math.min(r[0],r[2]),Math.min(r[1],r[3]),Math.max(r[0],r[2]),Math.max(r[1],r[3])];return[Math.max(0,a),Math.max(0,b),Math.min(W,x),Math.min(H,y)]};
 const changed=()=>{v.moved=true;o.quiet=false;place();tools();o.on&&o.on(true)};
 if(o.edit){const pt=e=>{const b=st.getBoundingClientRect();return[c[0]+(e.clientX-b.left)/b.width*(c[2]-c[0]),c[1]+(e.clientY-b.top)/b.height*(c[3]-c[1])]};
  st.onpointerdown=e=>{if(e.button||(e.pointerType==='touch'&&!bx.contains(e.target)))return;e.preventDefault();const h=e.target.dataset.h,mode=h?'size':bx.contains(e.target)?'move':'new',p=pt(e),r0=v.rect?[...v.rect]:null,rp0=v.rp;let ch=false;st.setPointerCapture(e.pointerId);
   st.onpointermove=q=>{const z=pt(q),dx=z[0]-p[0],dy=z[1]-p[1];if(!ch&&Math.abs(dx)+Math.abs(dy)<2)return;ch=true;let r;if(mode==='new')r=[p[0],p[1],z[0],z[1]];else if(mode==='move')r=[r0[0]+dx,r0[1]+dy,r0[2]+dx,r0[3]+dy];else{r=[...r0];if(h.includes('w'))r[0]+=dx;if(h.includes('e'))r[2]+=dx;if(h.includes('n'))r[1]+=dy;if(h.includes('s'))r[3]+=dy}v.rect=fix(r);v.rp=v.page;place()};
   st.onpointerup=st.onpointercancel=()=>{st.onpointermove=st.onpointerup=st.onpointercancel=null;if(!ch)return bx.focus({preventScroll:true});if(v.rect[2]-v.rect[0]<5||v.rect[3]-v.rect[1]<4){v.rect=r0;v.rp=rp0;return place()}changed();bx.focus({preventScroll:true})}};
  bx.onkeydown=e=>{const k={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(!k)return;e.preventDefault();const r=v.rect;v.rect=fix(e.shiftKey?[r[0],r[1],r[2]+k[0],r[3]+k[1]]:[r[0]+k[0],r[1]+k[1],r[2]+k[0],r[3]+k[1]]);changed()}}
 draw();seen.observe(st);return{el:w,v,open(){v.full=true;draw()},quiet(q){if(!!o.quiet!==q){o.quiet=q;draw()}}}}
function card(x){const it={x,pick:x.st==='throwback'||x.own?'tb':'',ta:null,view:null,own:!!x.own},ek=cur.c.file;
 const ta=it.ta=el('textarea',{value:x.comment||'',rows:2,placeholder:'What the FC should follow up on'});ta.setAttribute('aria-label','Comment');ta.oninput=()=>tot();
 const ex=it.ex=el('input',{type:'checkbox',checked:!!x.exact}),ml=it.mail=el('input',{type:'checkbox',checked:!!x.mail});
 const bT=el('button',{className:'tb'},'Throw back'),bF=el('button',{className:'fine'},'Fine'),body=el('div',{className:'body'}),cm=el('div',{className:'more'});
 const docs=x.docs||[],two=docs.length>0,vw=it.view=viewer({file:ek,page:x.page,rect:x.rect,see:x.see,quiet:!!x.quiet,tight:!!x.tight,narrow:two&&!x.see,pad:x.see?10:two?60:44,edit:true,wait:!!x.own&&!x.page,label:two?'eKYC':'',on:ch=>{if(ch&&!x.rect){ml.checked=false;mlab.hidden=true}if(ch&&!x.own&&it.pick!=='tb')set('tb');else tot()}});
 const L=el('div',{},vw.el),R=el('div',{},...docs.map(d=>viewer({file:d.file,page:d.page,rect:d.rect,narrow:!d.label,pad:60,quiet:!!d.label,label:d.label||d.file+', page '+d.page}).el));
 const blank=!x.rect&&!x.own;if(two)body.append(el('div',{className:'two'},L,R));else body.append(L);
 if(!two&&x.where==='form'&&cur.docs.length){const b=el('button',{onclick:()=>window.open(fullPdf(cur.docs[0]),'_blank')},'Open the insurer document ↗');body.append(el('p',{},b))}
 // the email-only choice is offered only while the point has no place on the eKYC
 const mlab=el('label',{className:'mute exact',hidden:!!x.rect},ml,' Not an eKYC point: put it in the email only, no marking on the eKYC');
 cm.append(el('label',{className:'mute'},'Comment',ta),el('label',{className:'mute exact'},ex,' This is the exact wording the FC should use'),mlab);if(x.mail&&x.rect)cm.append(el('p',{className:'mute'},'This is about an upload, so it goes in the email and is not marked on the eKYC.'));
 const d=el('div',{className:'card it '+x.st},x.page?el('p',{className:'loc'},'eKYC page '+x.page+(x.loc?' › '+x.loc:'')):null,el('div',{className:'top'},el('div',{className:'q'},el('b',{},x.title),x.hint?el('p',{className:'mute'},x.hint):null,x.fact?el('p',{className:'fact'},x.fact):null),x.own?el('button',{onclick:()=>{items=items.filter(i=>i!==it);d.remove();tot()}},'Remove'):el('div',{className:'pick2',role:'group'},bT,bF)),x.ctx?el('div',{className:'quote pii'},x.ctx):null,body,cm);
 const set=v=>{it.pick=v;bT.setAttribute('aria-pressed',v==='tb');bF.setAttribute('aria-pressed',v==='ok');d.classList.toggle('isok',v==='ok');cm.hidden=v!=='tb';if(x.quiet&&!vw.v.moved)vw.quiet(v!=='tb');body.hidden=v==='ok'||(blank&&v!=='tb');tot()};ml.onchange=()=>tot();
 bT.onclick=()=>set(it.pick==='tb'?'':'tb');bF.onclick=()=>set(it.pick==='ok'?'':'ok');items.push(it);set(it.pick);return d}
const chosen=()=>items.filter(i=>i.pick==='tb'&&!i.mail.checked&&i.view.v.rect);
const points=()=>chosen().map(i=>({page:i.view.v.rp,rect:i.view.v.rect,comment:i.ta.value,exact:i.ex.checked}));
const andList=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' and '+a[a.length-1];
// same wording as the replies sent from the EXO mailbox
function email(){const s=cur.r.summary,tb=items.filter(i=>i.pick==='tb'),left=items.filter(i=>!i.pick).length,hi='Hi @'+(s.fc||'')+'\n\n',say=i=>i.ta.value.trim()||i.x.title;
 if(s.mailonly){const a=tb.filter(i=>i.x.no!=='81');if(a.length)return hi+'Kindly clarify the following before submission approval:\n'+a.map((i,n)=>(n+1)+'. '+(i.x.loc?i.x.loc.split(' › ').pop()+': ':'')+say(i)).join('\n')}
 else{const pg=[...new Set([...chosen().map(i=>i.view.v.rp),...($('#rk')&&$('#rk').checked&&(tb.length||s.resign)&&s.rempage?[s.rempage]:[])])].sort((a,b)=>a-b),em=tb.filter(i=>i.mail.checked);
  if(pg.length&&!em.length)return hi+'Kindly refer to pdf pg '+andList(pg)+' for follow up.';
  if(em.length)return hi+'Kindly follow up on the following before approval:\n'+[...(pg.length?['Refer to pdf pg '+andList(pg)]:[]),...em.map(say)].map((t,n)=>(n+1)+'. '+t).join('\n')}
 return left?'':hi+'Submission approved.'}
const remark=()=>{const s=cur.r.summary;return !$('#rk').checked?'':s.remrect?{text:$('#rt').value,mode:document.querySelector('[name=rm]:checked').value,page:s.rempage,rect:s.remrect,room:s.remroom}:$('#rt').value};
let mailTouched=false;
function tot(){const s=cur.r.summary,n=chosen().length,q=items.filter(i=>!i.pick).length,nb=items.filter(i=>i.pick==='tb'&&!i.mail.checked&&!i.view.v.rect).length,em=items.filter(i=>i.pick==='tb'&&i.mail.checked).length;
 $('#sum').textContent=[q?q+' still need'+(q>1?'':'s')+' your decision.':'All decided.',nb?nb+' point'+(nb>1?'s need':' needs')+' a red box.':'',n?n+' point'+(n>1?'s':'')+' to mark.':'Nothing to mark.',em?em+' for the email only.':''].filter(Boolean).join(' ');$('#go').disabled=!(n||(s.resign&&$('#rk')&&$('#rk').checked))||nb>0;
 const e=$('#mail');if(e&&!mailTouched){e.value=email();e.placeholder='The email appears here once every point is decided.'}}
async function copyMail(b){const e=$('#mail');let ok=false;try{await navigator.clipboard.writeText(e.value);ok=true}catch(_){e.focus();e.select();ok=document.execCommand('copy')}b.textContent=ok?'Copied':'Press Cmd or Ctrl + C';setTimeout(()=>b.textContent='Copy email',1800)}
function show(){items=[];mailTouched=false;const {c,r,docs}=cur,s=r.summary,by=t=>r.items.filter(x=>x.st===t),T=by('throwback'),Q=[...by('review'),...by('read')];$('#bar').hidden=false;const h=(t,n)=>el('h2',{},t+(n?' ('+n+')':''));
 m.replaceChildren(el('p',{},el('button',{onclick:home},'← All cases')),el('h1',{className:'pii'},c.file),el('p',{className:'mute'},s.type+' eKYC · '+(s.myinfo?'MyInfo':'not MyInfo')+(s.formdate?' · insurer form signed '+s.formdate:'')+' · '+(docs.length?docs.length+' insurer document'+(docs.length>1?'s':''):'no insurer document added')));
 m.append(el('div',{className:'row opn'},el('span',{className:'mute'},'Open full PDF in a new tab:'),...[c.file,...docs].map((f,i)=>el('button',{title:f,onclick:()=>window.open(fullPdf(f),'_blank')},(i?'Insurer document'+(docs.length>1?' '+i:''):'eKYC')+' ↗'))));
 m.append(el('div',{className:'card steps'},el('ol',{},el('li',{},el('b',{},T.length+' to throw back.'),' Found by the checker. Press Fine if you disagree.'),el('li',{},el('b',{},Q.length+' for you to decide.')),el('li',{},el('b',{},r.todo.length+' the checker could not settle.'),' The matching parts are side by side where they were found.'),el('li',{},el('b',{},'Mark eKYC'),' to save the marked copy, then copy the email.'))));
 m.append(h('Payor, budget and payment method'),el('div',{className:'card'},el('table',{},el('tr',{},...['Product','Payor','Premium','Payment method','Policy / premium term'].map(h=>el('th',{},h))),...s.pay.map(p=>el('tr',{},...[p.product,p.payor,p.premium,p.mode,p.term].map(v=>el('td',{},v||'-'))))),el('p',{},'Budget: '+(s.budget.join(', ')||'none shown'))));
 m.append(h('1. Throw back',T.length));T.length?T.forEach(x=>m.append(card(x))):m.append(el('p',{className:'mute'},'Nothing found.'));
 m.append(h('2. You decide',Q.length));if(!Q.length)m.append(el('p',{className:'mute'},'Nothing to decide.'));
 for(const [t,k,n] of [['Something to confirm','review','The checker noticed this, or needs you to confirm it.'],["Read the FC's reason",'read','The checker found the wording. You judge if it is good enough.']]){const a=by(k);if(a.length)m.append(el('h3',{},t+' ('+a.length+')'),el('p',{className:'mute small'},n),...a.map(card))}
 m.append(h('3. Please check',r.todo.length));if(!docs.length)m.append(el('p',{className:'warn'},'No insurer document was added, so the form could not be compared. Go back and add it to see both side by side.'));
 if(!docs.length&&r.nodoc.length)m.append(el('details',{className:'card'},el('summary',{},'Not compared without the insurer document ('+r.nodoc.length+')'),el('ul',{},...r.nodoc.map(t=>el('li',{},t)))));
 if(r.gaps.length)m.append(el('details',{className:'card'},el('summary',{},'Could not be checked on this case ('+r.gaps.length+')'),el('ul',{},...r.gaps.map(t=>el('li',{},t)))));
 for(const w in W2){const a=r.todo.filter(x=>x.where===w);if(a.length)m.append(el('h3',{},W2[w]),...a.map(card))}
 const mine=el('div',{}),add=el('button',{},'+ Add a point');add.onclick=()=>{const k=card({no:'own',st:'mine',own:true,title:'Your own point',page:null,rect:null,comment:''});mine.append(k);k.scrollIntoView({block:'start',behavior:'smooth'});k.querySelector('.pg').focus({preventScroll:true})};
 m.append(h('4. Add your own point'),el('p',{className:'mute'},'Open the eKYC to find the page. Then add a point, type the page number, and drag on the page to draw the red box.'),mine,el('p',{className:'row'},add,el('button',{onclick:()=>window.open(fullPdf(c.file),'_blank')},'Open the eKYC ↗')));
 const d=s.formdate||'',std='Application signed on '+(d||'DD/MM/YYYY')+', re-sign eKYC due to amendment.',had=/^\W*(na|n\.a\.?|nil|none)?\W*$/i.test(s.remtext||'')?'':s.remtext.trim(),
  rk=el('input',{type:'checkbox',id:'rk',checked:(!!d||s.resign)&&!s.mailonly&&!/re-?sign/i.test(had),onchange:()=>tot()}),rt=el('textarea',{id:'rt',rows:3,value:std});rt.setAttribute('aria-label','Remark to type');
 const rd=(v,t)=>{const i=el('input',{type:'radio',name:'rm',value:v,checked:v===(had?'after':'cover')});i.onchange=()=>{const x=rt.value.trim();if(v==='cover'){if(had&&!x.startsWith(had))rt.value=had+'\n'+x}else if(had&&x.startsWith(had))rt.value=x.slice(had.length).trim()};return el('label',{className:'exact'},i,' '+t)};
 m.append(h("5. Appointed Representative's Remarks"),el('div',{className:'card'},s.remrect?el('div',{},el('p',{className:'mute'},had?'What the FC typed now:':s.remtext?'The FC typed only "'+s.remtext.trim()+'":':'The FC typed nothing here:'),viewer({file:c.file,page:s.rempage,rect:s.remrect,see:s.remsee,pad:6,quiet:true}).el):null,
  el('label',{},rk,' Type a remark here'),el('div',{className:'rmode',role:'radiogroup',ariaLabel:'How to type it'},rd('after','Continue below what the FC typed'),rd('cover','Cover what the FC typed with my version')),rt));
 const ma=el('textarea',{id:'mail',rows:7}),cb=el('button',{className:'main'},'Copy email'),rs=el('button',{},'Rewrite from my decisions');ma.setAttribute('aria-label','Email to the FC');ma.oninput=()=>{mailTouched=true};cb.onclick=()=>copyMail(cb);rs.onclick=()=>{mailTouched=false;tot()};
 m.append(h('6. Email to the FC'),el('div',{className:'card'},el('p',{className:'mute'},(s.mailonly?'This FC gets the points by email only, with no marked eKYC. ':'')+'It follows your decisions above. You can edit it before copying. In Outlook, retype the @ name to tag the FC.'),ma,el('p',{className:'row'},cb,rs)));
 const sec=[...new Set(r.done.map(x=>x.sec))];
 m.append(el('details',{className:'card'},el('summary',{},'Already checked, no issue found ('+r.done.length+')'),el('p',{className:'mute'},'Nothing to do here. Open it only if you want to see what was covered.'),...sec.map(k=>el('div',{className:'donesec'},el('b',{},k),el('ul',{},...r.done.filter(x=>x.sec===k).map(x=>el('li',{},x.say)))))));
 tot();scrollTo(0,0)}
/*END*/
$('#go').onclick=async()=>{const g=$('#go');g.disabled=true;g.textContent='Marking…';await tick();try{const r=api('mark',{file:cur.c.file,points:points(),remark:remark()});
 const n=cur.c.file.replace(/\.pdf$/i,'')+' (marked).pdf';const a=el('a',{href:url(py.FS.readFile('/marked.pdf'),'application/pdf'),download:n});document.body.append(a);a.click();a.remove();$('#sum').textContent='Saved in Downloads: '+(document.body.classList.contains('hide')?'marked copy':n)}catch(e){oops(e);tot()}g.textContent='Mark eKYC';g.disabled=false};
start();

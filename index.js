const EXEC='https://script.google.com/macros/s/AKfycbxpybi8pIxK49zD_u6lRbnvOsfkPDmpuXY2lwQWMEILz4F5rsXCXxrKTRWP_QT_26KOrA/exec',CLIENT='59034813519-lkjpdu54vmkhvrjqccc540v11cm0fghk.apps.googleusercontent.com',s=document.getElementById('s'),q=location.search;
// newest page every time: a browser may keep an older copy for some minutes
const VER='34',newest=()=>new Promise(r=>{const e=document.createElement('script');e.src='version.js?t='+Date.now();e.onload=()=>r(window.LATEST||VER);e.onerror=()=>r(VER);document.head.append(e)});
const stale=async()=>{const n=await newest(),p=new URLSearchParams(location.search);if(n===VER||p.get('v')===n)return false;p.set('v',n);p.set('new',1);location.replace('./?'+p);return true};
stale();
const say=t=>s.textContent=t;if(/[?&]new=1/.test(q))say('The checker was updated. Please sign in again to use the latest version.');
async function signedIn(r){say('Signing in…');let L={};try{L=JSON.parse(localStorage.getItem('ekyclog')||'{}')||{}}catch(e){}const W=Object.values(L).slice(0,40);try{const x=await fetch(EXEC,{method:'POST',body:JSON.stringify({action:'start',idToken:r.credential,log:W})}),j=await x.json();
 if(j.error==='not_allowed')return say(j.email+' does not have access. Sign in with your EXO Google account, or ask the EXO team.');if(j.error)return say('Sign-in did not work. Please try again.');
 // decision record: forget a case only once the Sheet has it
 const S=j.logged||[];for(const i of S)delete L[i];try{localStorage.setItem('ekyclog',JSON.stringify(L))}catch(e){}if(W.length&&!S.length)j.warn=(j.warn?j.warn+' ':'')+'Your last decisions could not be saved to the record yet. The checker will try again at your next sign-in.';
 sessionStorage.setItem('ekyc',JSON.stringify({ver:VER,at:Date.now(),email:j.email,files:j.files,supAt:j.supAt,warn:j.warn||''}));{const p=new URLSearchParams(q);p.set('v',VER);p.delete('new');location.replace('app.html?'+p)}}catch(e){say('Could not connect. Check the internet connection and try again.')}}
(function wait(n){if(window.google&&google.accounts){google.accounts.id.initialize({client_id:CLIENT,callback:signedIn});google.accounts.id.renderButton(document.getElementById('g'),{theme:'filled_blue',size:'large',text:'signin_with'})}else if(n<60)setTimeout(()=>wait(n+1),250);else say('Google sign-in did not load. Please reload the page.')})(0);

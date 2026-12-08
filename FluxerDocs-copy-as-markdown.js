// ==UserScript==
// @name         Fluxer Docs Copy as Markdown
// @namespace    a2m
// @match        https://docs.fluxer.app/*
// @grant        GM_setClipboard
// @grant        unsafeWindow
// @run-at       document-idle
// ==/UserScript==
(()=>{
const BL=new Set('P DIV UL OL PRE TABLE DL BLOCKQUOTE H1 H2 H3 H4 H5 H6 FIGURE HR ASIDE DETAILS SUMMARY SECTION STARLIGHT-TABS FLX-ROUTE-HEADER'.split(' '));
const SK='.sl-anchor-link,.sr-only,.a2m-s,svg,button,style,script,link,meta';
const HS='h1,h2,h3,h4,h5,h6';
const W=(s,m)=>{const x=s.match(/^(\s*)([\s\S]*?)(\s*)$/);return x[2]?x[1]+m+x[2]+m+x[3]:s};
const I=n=>{
if(n.nodeType==3)return n.textContent.replace(/\s+/g,' ');
if(n.nodeType!=1||n.matches(SK))return'';
const t=n.tagName,c=()=>[...n.childNodes].map(I).join('');
if(t=='BR')return'  \n';
if(t=='CODE'||t=='KBD'||t=='TT'){const s=n.textContent.replace(/\s+/g,' ').trim();if(!s)return'';return s.includes('`')?'`` '+s+' ``':'`'+s+'`'}
if(t=='B'||t=='STRONG')return W(c(),'**');
if(t=='I'||t=='EM')return W(c(),'*');
if(t=='DEL'||t=='S')return W(c(),'~~');
if(t=='SUP'||t=='SUB'){const s=c().trim(),g=t.toLowerCase();return s?`<${g}>${s}</${g}>`:''}
if(t=='A'){const s=c().trim();if(!s)return'';return n.getAttribute('href')?`[${s}](${n.href})`:s}
if(t=='IMG')return n.getAttribute('src')?`![${n.alt||''}](${n.src})`:'';
if(t=='INPUT'&&n.type=='checkbox')return n.checked?'[x] ':'[ ] ';
return c()};
const LG={plaintext:'',text:'',txt:'',ansi:'',bash:'sh',shell:'sh',shellscript:'sh',zsh:'sh'};
const C=e=>{
const p=e.tagName=='PRE'?e:e.querySelector('pre');if(!p)return[];
const ls=[...p.querySelectorAll('.ec-line')],x=(ls.length?ls.map(l=>(l.querySelector('.code')||l).textContent).join('\n'):p.textContent).replace(/\n$/,'');
const tl=e.querySelector('figcaption .title'),q=tl?tl.textContent.replace(/\s+/g,' ').trim():'';
let lg=(p.dataset.language||'').toLowerCase();if(lg in LG)lg=LG[lg];
if(!lg&&e.querySelector('.is-terminal'))lg='sh';
const f=/^```/m.test(x)?'````':'```';
return[f+[lg,q].filter(Boolean).join(' ')+'\n'+x+'\n'+f]};
const H=c=>'#'.repeat(+c.tagName[1])+' '+I(c).trim();
const L=l=>[...l.children].filter(e=>e.tagName=='LI').map((li,i)=>{const m=l.tagName=='OL'?`${i+1}. `:'- ';return m+K(li).join('\n').replace(/\n/g,'\n'+' '.repeat(m.length))}).join('\n');
const T=t=>{const rs=[...t.rows].map(r=>[...r.cells].map(c=>K(c).join('<br>').replace(/\n/g,'<br>').replace(/\|/g,'\\|')));if(!rs.length)return'';const w=Math.max(...rs.map(r=>r.length)),p=r=>'| '+[...r,...Array(w-r.length).fill('')].join(' | ')+' |';return[p(rs[0]),p(Array(w).fill('---')),...rs.slice(1).map(p)].join('\n')};
const R=c=>{const s=[...c.querySelectorAll('.route-method,.route-path')].map(e=>e.textContent.trim()).join(' '),cs=[...c.querySelectorAll('.route-capability')].map(I).filter(Boolean);return s?['`'+s+'`'+(cs.length?' — '+cs.join(', '):'')]:[]};
const AT={note:'NOTE',tip:'TIP',caution:'WARNING',danger:'CAUTION'};
const A=c=>{
const k=(c.className.match(/starlight-aside--(\w+)/)||[])[1],ti=c.querySelector('.starlight-aside__title'),tt=ti?I(ti).trim():'';
const hd='[!'+(AT[k]||'NOTE')+']'+(tt&&tt.toLowerCase()!=k?'\n**'+tt+'**':'');
return[[hd,...K(c.querySelector('.starlight-aside__content')||c)].join('\n\n').replace(/^/gm,'> ')]};
const TB=c=>[...c.querySelectorAll('[role=tabpanel]')].filter(p=>p.closest('starlight-tabs')==c).flatMap(p=>{const l=p.getAttribute('aria-labelledby'),tb=l&&c.querySelector('#'+CSS.escape(l));return[...(tb?['**'+I(tb).trim()+'**']:[]),...K(p)]});
const D=c=>{
const t=c.tagName,cl=c.classList;
if(/^H[1-6]$/.test(t))return[H(c)];
if(t=='DIV'&&cl.contains('sl-heading-wrapper')){const h=c.querySelector(HS);return h?[H(h)]:[]}
if(cl.contains('expressive-code')||t=='PRE'||(t=='FIGURE'&&c.querySelector('pre')))return C(c);
if(t=='P'){const s=I(c).trim();return s?[s]:[]}
if(t=='UL'||t=='OL')return[L(c)];
if(t=='TABLE')return[T(c)];
if(t=='HR')return['---'];
if(t=='DL')return[[...c.children].map(e=>e.tagName=='DT'?'**'+I(e).trim()+'**':': '+K(e).join(' ')).join('\n')];
if(t=='FLX-ROUTE-HEADER')return R(c);
if(t=='ASIDE'&&cl.contains('starlight-aside'))return A(c);
if(t=='STARLIGHT-TABS')return TB(c);
if(t=='SUMMARY'){const s=I(c).trim();return s?['**'+s+'**']:[]}
if(t=='BLOCKQUOTE'||t=='ASIDE')return[K(c).join('\n\n').replace(/^/gm,'> ')];
return K(c)};
const K=n=>{
const o=[];let r='';
const f=()=>{const s=r.trim();if(s)o.push(s);r=''};
for(const c of n.childNodes){
if(c.nodeType==1&&BL.has(c.tagName)&&!c.matches(SK)){f();o.push(...D(c))}
else r+=I(c)}
f();return o};
const U=()=>location.href.split('#')[0];
const M=()=>{
const r=document.querySelector('.sl-markdown-content'),h=document.querySelector('main h1');
if(!r||!h)return'';
return['# '+h.textContent.trim(),'Source: '+U(),...K(r)].join('\n\n')+'\n'};
try{unsafeWindow.a2m=M}catch(e){}
if(!document.querySelector('.sl-markdown-content')||document.getElementById('a2m'))return;
const cp=async s=>typeof GM_setClipboard=='function'?GM_setClipboard(s,'text'):await navigator.clipboard.writeText(s);
const SV='<svg xmlns="http://www.w3.org/2000/svg" width="0.7em" height="0.7em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>';
const lvl=e=>{if(e.nodeType!=1)return 9;const h=e.matches(HS)?e:e.classList.contains('sl-heading-wrapper')?e.querySelector(HS):null;return h?+h.tagName[1]:9};
const S=d=>{
const h=d.matches(HS)?d:d.querySelector(HS),lv=+h.tagName[1],t=document.createElement('div');
let e=d;
while(e){if(e!=d&&lvl(e)<=lv)break;t.appendChild(e.cloneNode(true));e=e.nextElementSibling}
return['Source: '+U()+'#'+h.id,...K(t)].join('\n\n')+'\n'};
const flash=(b,ok)=>{b.style.color=ok?'var(--sl-color-green)':'var(--sl-color-red)';setTimeout(()=>b.style.color='',1500)};
document.querySelectorAll('.sl-markdown-content .sl-heading-wrapper, .sl-markdown-content :is(h1,h2,h3,h4,h5,h6):not(.sl-heading-wrapper *)').forEach(d=>{
const h=d.matches(HS)?d:d.querySelector(HS);if(!h||!h.id)return;
const b=document.createElement('button');
b.type='button';b.title='Copy section as markdown';b.className='a2m-s';
b.style.cssText='display:inline-flex;vertical-align:middle;margin:0 0 0 .4em;padding:.15em;border:0;border-radius:.25rem;background:none;color:var(--sl-color-gray-3);cursor:pointer';
b.innerHTML=SV;
b.onclick=async()=>{try{await cp(S(d));flash(b,1)}catch(e){flash(b,0)}};
d==h?h.append(b):d.append(b)});
const h=document.querySelector('main h1');if(!h)return;
const b=document.createElement('button');
b.id='a2m';b.type='button';
b.textContent='Copy as markdown';
b.style.cssText='margin:0 0 0 auto;padding:.3rem .75rem;border:1px solid var(--sl-color-gray-5);border-radius:.5rem;background:none;color:var(--sl-color-gray-2);font-size:var(--sl-text-sm);cursor:pointer;flex:none';
b.onclick=async()=>{
const s=M();
try{await cp(s);b.textContent='Copied '+s.length+' chars'}
catch(e){b.textContent='Copy failed'}
setTimeout(()=>b.textContent='Copy as markdown',2000)};
const p=h.parentElement;p.style.display='flex';p.style.alignItems='center';p.style.flexWrap='wrap';p.style.gap='.5rem 1rem';
h.after(b);
})();

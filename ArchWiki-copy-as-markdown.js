// ==UserScript==
// @name         ArchWiki Copy as Markdown
// @namespace    a2m
// @match        https://wiki.archlinux.org/*
// @grant        GM_setClipboard
// @grant        unsafeWindow
// @run-at       document-idle
// ==/UserScript==
(()=>{
const BL=new Set('P DIV UL OL PRE TABLE DL BLOCKQUOTE H1 H2 H3 H4 H5 H6 FIGURE HR'.split(' '));
const SK='.mw-editsection,style,script,meta,.mw-cite-backlink';
const W=(s,m)=>{const x=s.match(/^(\s*)([\s\S]*?)(\s*)$/);return x[2]?x[1]+m+x[2]+m+x[3]:s};
const I=n=>{
if(n.nodeType==3)return n.textContent.replace(/\s+/g,' ');
if(n.nodeType!=1||n.matches(SK))return'';
const t=n.tagName,c=()=>[...n.childNodes].map(I).join('');
if(t=='BR')return'  \n';
if(t=='CODE'||t=='KBD'||t=='TT'){const s=n.textContent.replace(/\s+/g,' ').trim();if(!s)return'';return s.includes('`')?'`` '+s+' ``':'`'+s+'`'}
if(t=='B'||t=='STRONG')return W(c(),'**');
if(t=='I'||t=='EM')return W(c(),'*');
if(t=='A'){const s=c().trim();if(!s)return'';return n.getAttribute('href')?`[${s}](${n.href})`:s}
if(t=='IMG')return n.alt||'';
return c()};
const EX={sh:'sh',bash:'sh',zsh:'sh',py:'python',js:'js',json:'json',yml:'yaml',yaml:'yaml',xml:'xml',html:'html',css:'css',toml:'toml',c:'c',h:'c',lua:'lua',conf:'ini',ini:'ini',service:'ini',timer:'ini',socket:'ini',mount:'ini',target:'ini',path:'ini',network:'ini',netdev:'ini',link:'ini',rules:'ini',vmx:'ini'};
const G=(x,q)=>{
const sb=x.match(/^#!.*\b(ba|z|da)?sh\b/);if(sb)return'sh';
if(/^#!.*python/.test(x))return'python';
const e=q.match(/\.([A-Za-z0-9]+)$/);if(e&&EX[e[1].toLowerCase()])return EX[e[1].toLowerCase()];
if(!q&&/^[$#] \S/.test(x))return'sh';
return''};
const H=c=>'#'.repeat(+c.tagName[1])+' '+I(c).trim();
const L=l=>[...l.children].filter(e=>e.tagName=='LI').map((li,i)=>{const m=l.tagName=='OL'?`${i+1}. `:'- ';return m+K(li).join('\n').replace(/\n/g,'\n'+' '.repeat(m.length))}).join('\n');
const T=t=>{const rs=[...t.rows].map(r=>[...r.cells].map(c=>K(c).join('<br>').replace(/\n/g,'<br>').replace(/\|/g,'\\|')));if(!rs.length)return'';const w=Math.max(...rs.map(r=>r.length)),p=r=>'| '+[...r,...Array(w-r.length).fill('')].join(' | ')+' |';return[p(rs[0]),p(Array(w).fill('---')),...rs.slice(1).map(p)].join('\n')};
const D=c=>{
const t=c.tagName;
if(/^H[1-6]$/.test(t))return[H(c)];
if(t=='DIV'&&c.classList.contains('mw-heading')){const h=c.querySelector('h1,h2,h3,h4,h5,h6');return h?[H(h)]:[]}
if(t=='P'){const s=I(c).trim();return s?[s]:[]}
if(t=='UL'||t=='OL')return[L(c)];
if(t=='TABLE')return[T(c)];
if(t=='HR')return['---'];
if(t=='DL')return[[...c.children].map(e=>e.tagName=='DT'?'**'+I(e).trim()+'**':': '+K(e).join(' ')).join('\n')];
if(t=='BLOCKQUOTE'||(t=='DIV'&&c.classList.contains('archwiki-template-box')))return[K(c).join('\n\n').replace(/^/gm,'> ')];
return K(c)};
const K=n=>{
const o=[];let r='',pf=null;
const f=()=>{const s=r.trim();if(s)o.push(s);r=''};
for(const c of n.childNodes){
if(c.nodeType==1&&BL.has(c.tagName)&&!c.matches(SK)){
f();
if(c.tagName=='PRE'){const x=c.textContent.replace(/\n$/,'');if(/border-bottom:\s*none/.test(c.getAttribute('style')||'')){pf=x;continue}{const q=pf!=null?pf.replace(/\s+/g,' ').trim():'';o.push('```'+[G(x,q),q].filter(Boolean).join(' ')+'\n'+x+'\n```')}pf=null;continue}
o.push(...D(c))}
else r+=I(c)}
f();return o};
const M=()=>{
const r=document.getElementById('mw-content-text'),h=document.getElementById('firstHeading');
if(!r||!h)return'';
const cats=[...document.querySelectorAll('#mw-normal-catlinks li a')].map(a=>a.textContent);
return['# '+h.textContent.trim(),'Source: '+location.href.split('#')[0],...K(r),cats.length?'Categories: '+cats.join(', '):''].filter(Boolean).join('\n\n')+'\n'};
try{unsafeWindow.a2m=M}catch(e){}
if(!document.querySelector('#mw-content-text .mw-parser-output')||document.getElementById('a2m'))return;
const cp=async s=>typeof GM_setClipboard=='function'?GM_setClipboard(s,'text'):await navigator.clipboard.writeText(s);
const SV='<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-copy preview-icon"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>';
const S=d=>{
const h=d.querySelector('h1,h2,h3,h4,h5,h6'),lv=+h.tagName[1],t=document.createElement('div');
let e=d;
while(e){if(e!=d&&e.classList&&e.classList.contains('mw-heading')){const x=e.querySelector('h1,h2,h3,h4,h5,h6');if(x&&+x.tagName[1]<=lv)break}t.appendChild(e.cloneNode(true));e=e.nextElementSibling}
return['Source: '+location.href.split('#')[0]+'#'+h.id,...K(t)].join('\n\n')+'\n'};
const flash=(b,ok)=>{b.style.color=ok?'#14866d':'#d33';setTimeout(()=>b.style.color='',1500)};
document.querySelectorAll('#mw-content-text .mw-heading').forEach(d=>{
const h=d.querySelector('h1,h2,h3,h4,h5,h6');if(!h)return;
const b=document.createElement('button');
b.type='button';b.title='Copy section as markdown';b.className='a2m-s cdx-button cdx-button--weight-quiet cdx-button--icon-only';
b.style.cssText='margin:0 auto 0 .75em;min-width:0;padding:4px 6px;flex:none';
b.innerHTML=SV;
b.onclick=async()=>{try{await cp(S(d));flash(b,1)}catch(e){flash(b,0)}};
d.style.display='flex';d.style.alignItems='center';
h.after(b)});
const b=document.createElement('button');
b.id='a2m';b.type='button';b.className='cdx-button cdx-button--weight-quiet cdx-button--action-progressive';
b.textContent='Copy as markdown';
b.onclick=async()=>{
const s=M();
try{await cp(s);b.textContent='Copied '+s.length+' chars'}
catch(e){b.textContent='Copy failed'}
setTimeout(()=>b.textContent='Copy as markdown',2000)};
const l=document.getElementById('p-lang-btn'),h=document.getElementById('firstHeading');
l?l.before(b):h&&h.after(b);
})();

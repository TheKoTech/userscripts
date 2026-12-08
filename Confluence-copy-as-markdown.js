// ==UserScript==
// @name         Confluence Copy as Markdown
// @namespace    c2m
// @version      1.0
// @match        https://wiki.maxim-team.ru/*
// @grant        GM_setClipboard
// @grant        unsafeWindow
// @run-at       document-idle
// ==/UserScript==
(()=>{
// блочные элементы
const BL=new Set('P DIV UL OL PRE TABLE DL BLOCKQUOTE H1 H2 H3 H4 H5 H6 FIGURE HR'.split(' '));
// что выбрасываем: служебные кнопки Confluence, клон шапки tablesorter, TOC, наши кнопки
const SK='.copy-heading-link-container,thead.tableFloatingHeader,.toc-macro,.c2m-s,style,script,meta,.hidden,.aui-icon:not([data-emoji-fallback])';
let cell=0; // глубина вложенности в ячейку таблицы
const W=(s,m)=>{const x=s.match(/^(\s*)([\s\S]*?)(\s*)$/);return x[2]?x[1]+m+x[2]+m+x[3]:s};
const esc=s=>s.replace(/<(?=[A-Za-z\/!?])/g,'\\<');
const I=n=>{
if(n.nodeType==3)return esc(n.textContent.replace(/\s+/g,' '));
if(n.nodeType!=1||n.matches(SK))return'';
const t=n.tagName,c=()=>[...n.childNodes].map(I).join('');
if(t=='BR')return'  \n';
if(t=='CODE'||t=='KBD'||t=='TT'){const s=n.textContent.replace(/\s+/g,' ').trim();if(!s)return'';return s.includes('`')?'`` '+s+' ``':'`'+s+'`'}
if(t=='B'||t=='STRONG')return W(c(),'**');
if(t=='I'||t=='EM')return W(c(),'*');
if(t=='S'||t=='DEL'||t=='STRIKE')return W(c(),'~~');
if(t=='IMG'){
 if(n.classList.contains('emoticon'))return n.getAttribute('data-emoji-fallback')||n.alt||'';
 const src=n.getAttribute('data-image-src')||n.getAttribute('src');
 return src?`![${n.alt||''}](${new URL(src,location.href).href})`:''}
if(n.classList.contains('status-macro'))return'`'+n.textContent.trim()+'`';
if(t=='A'){
 const s=c().trim();if(!s)return'';
 const h=n.getAttribute('href');
 if(!h||h=='#'||h.startsWith('javascript:'))return s;
 if(n.classList.contains('confluence-userlink'))return'@'+s;
 return`[${s}](${n.href})`}
return c()};
const htxt=h=>{const x=h.cloneNode(true);x.querySelectorAll(SK).forEach(e=>e.remove());return x.textContent.replace(/\s+/g,' ').trim()};
const H=h=>'#'.repeat(+h.tagName[1])+' '+htxt(h);
const L=l=>[...l.children].filter(e=>e.tagName=='LI').map((li,i)=>{
 const m=cell?'• ':l.tagName=='OL'?`${i+1}. `:'- ';
 return m+K(li).join('\n').replace(/\n/g,'\n'+(cell?'  ':' '.repeat(m.length)))}).join('\n');
// таблица с учётом rowspan/colspan; клон шапки tablesorter пропускается
const T=t=>{
 const rows=[...t.rows].filter(r=>r.closest('table')==t&&!r.closest(SK));
 const g=[];let hdr=false;
 rows.forEach((r,y)=>{g[y]=g[y]||[];let x=0;
  for(const c of r.cells){
   while(g[y][x]!=null)x++;
   cell++;const v=K(c).join('<br>').replace(/\n/g,'<br>').replace(/(  )?<br>/g,'<br>').replace(/(<br>)+/g,'<br>').replace(/\|/g,'\\|');cell--;
   const rs=+c.rowSpan||1,cs=+c.colSpan||1;
   for(let dy=0;dy<rs;dy++)for(let dx=0;dx<cs;dx++){(g[y+dy]=g[y+dy]||[])[x+dx]=dy||dx?'':v}
   x+=cs}
  if(y==0)hdr=[...r.cells].every(c=>c.tagName=='TH')});
 for(let y=g.length-1;y>0;y--)if(g[y].every(v=>!v))g.splice(y,1);
 if(!g.length)return'';
 const w=Math.max(...g.map(r=>r.length)),p=r=>'| '+Array.from({length:w},(_,i)=>r[i]??'').join(' | ')+' |';
 const sep=p(Array(w).fill('---'));
 return hdr?[p(g[0]),sep,...g.slice(1).map(p)].join('\n'):[p(Array(w).fill('')),sep,...g.map(p)].join('\n')};
const fence=(x,lang)=>{const f=x.includes('```')?'~~~~':'```';return f+(lang||'')+'\n'+x+'\n'+f};
const CODE=c=>{
 const sh=c.querySelector('.syntaxhighlighter');
 let x,lang='';
 if(sh){
  x=[...sh.querySelectorAll('.code .line')].map(l=>l.textContent.replace(/ /g,' ')).join('\n');
  lang=[...sh.classList].find(k=>!['syntaxhighlighter','nogutter','collapsed','printing'].includes(k))||''}
 else if(c.querySelector('[data-code-lang]>code')){
  // новый блок кода Confluence: span[data-code-lang]>code без pre
  const cd=c.querySelector('[data-code-lang]>code');x=cd.textContent.replace(/\u00a0/g,' ').replace(/\n$/,'');lang=cd.parentElement.dataset.codeLang}
 else{
  const pre=c.querySelector('pre');x=pre?pre.textContent.replace(/\n$/,''):'';
  const m=(pre&&pre.getAttribute('data-syntaxhighlighter-params')||'').match(/brush:\s*([\w+#-]+)/);if(m)lang=m[1]}
 if(lang=='text'||lang=='none'||lang=='plain')lang='';
 const hd=c.querySelector(':scope>.codeHeader');
 return(hd&&hd.textContent.trim()?['**'+hd.textContent.trim()+'**']:[]).concat(fence(x,lang))};
const AL={information:'NOTE',tip:'TIP',note:'WARNING',warning:'CAUTION'};
const Q=(arr,tag)=>(tag?'[!'+tag+']\n':'')+arr.join('\n\n');
const QQ=s=>s.replace(/^/gm,'> ');
const D=c=>{
 const t=c.tagName,cl=c.classList;
 if(/^H[1-6]$/.test(t))return cell?['**'+htxt(c)+'**']:[H(c)];
 if(t=='P'){const s=I(c).trim();return s?[s]:[]}
 if(t=='UL'||t=='OL')return[L(c)];
 if(t=='TABLE')return cell?[K(c).join(' ')]:[T(c)];
 if(t=='HR')return['---'];
 if(t=='PRE')return[fence(c.textContent.replace(/\n$/,''),'')];
 if(t=='DL')return[[...c.children].map(e=>e.tagName=='DT'?'**'+I(e).trim()+'**':': '+K(e).join(' ')).join('\n')];
 if(t=='BLOCKQUOTE')return[QQ(K(c).join('\n\n'))];
 if(t=='DIV'){
  if(cl.contains('code')&&cl.contains('panel'))return CODE(c);
  if(cl.contains('preformatted')){const p=c.querySelector('pre');return p?[fence(p.textContent.replace(/\n$/,''),'')]:[]}
  if(cl.contains('confluence-information-macro')){
   const k=[...cl].map(x=>x.replace('confluence-information-macro-','')).find(x=>AL[x]);
   const ti=c.querySelector(':scope>.title');
   const body=c.querySelector('.confluence-information-macro-body')||c;
   return[QQ(Q((ti?['**'+ti.textContent.trim()+'**']:[]).concat(K(body)),cell?'':AL[k]))]}
  if(cl.contains('expand-container')){
   const ti=c.querySelector('.expand-control-text'),body=c.querySelector('.expand-content');
   return(ti?['**'+ti.textContent.trim()+'**']:[]).concat(body?K(body):[])}
  if(cl.contains('panel')&&!cl.contains('code')){
   const hd=c.querySelector(':scope>.panelHeader'),body=c.querySelector(':scope>.panelContent')||c;
   return[QQ(Q((hd&&hd.textContent.trim()?['**'+hd.textContent.trim()+'**']:[]).concat(K(body))))]}
 }
 return K(c)};
const K=n=>{
 const o=[];let r='';
 const f=()=>{const s=r.replace(/^(\s|  \n)+|(\s|  \n)+$/g,'');if(s)o.push(s);r=''};
 for(const c of n.childNodes){
  if(c.nodeType==1&&c.matches(SK))continue;
  if(c.nodeType==1&&BL.has(c.tagName)){f();o.push(...D(c))}
  else r+=I(c)}
 f();return o};
const root=()=>document.querySelector('#main-content.wiki-content')||document.querySelector('.wiki-content');
const URLp=()=>location.href.split('#')[0];
const M=()=>{
 const r=root();if(!r)return'';
 const t=(document.querySelector('#title-text')||{}).textContent||document.title;
 return['# '+t.trim(),'Source: '+URLp(),...K(r)].join('\n\n')+'\n'};
// секция: заголовок + всё до следующего заголовка того же или более высокого уровня
const S=h=>{
 const lv=+h.tagName[1],t=document.createElement('div');
 let e=h;
 while(e){
  if(e!=h){
   if(/^H[1-6]$/.test(e.tagName)&&+e.tagName[1]<=lv)break;
   const x=e.querySelector&&[...e.querySelectorAll('h1,h2,h3,h4,h5,h6')].find(y=>+y.tagName[1]<=lv);
   if(x)break}
  t.appendChild(e.cloneNode(true));e=e.nextElementSibling}
 return['Source: '+URLp()+(h.id?'#'+h.id:''),...K(t)].join('\n\n')+'\n'};
try{unsafeWindow.c2m=M;unsafeWindow.c2mSection=S}catch(e){}
const r=root();
if(!r||document.getElementById('c2m'))return;
const cp=async s=>typeof GM_setClipboard=='function'?GM_setClipboard(s,'text'):await navigator.clipboard.writeText(s);
const SV='<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>';
const flash=(b,ok)=>{b.style.color=ok?'#14866d':'#d33';setTimeout(()=>b.style.color='',1500)};
r.querySelectorAll('h1,h2,h3,h4,h5,h6').forEach(h=>{
 if(h.closest('table'))return;
 const b=document.createElement('button');
 b.type='button';b.title='Copy section as markdown';b.className='c2m-s';
 b.style.cssText='margin-left:.5em;padding:2px 4px;border:0;background:none;cursor:pointer;color:var(--ds-icon-subtle,#6b778c);vertical-align:middle;line-height:0';
 b.innerHTML=SV;
 b.onclick=async ev=>{ev.preventDefault();ev.stopPropagation();try{await cp(S(h));flash(b,1)}catch(e){flash(b,0)}};
 h.appendChild(b)});
const label='Copy as markdown';
const a=document.createElement('a');
a.id='c2m';a.href='#';a.className='aui-button aui-button-subtle';
a.innerHTML='<span>'+SV+' <span class="c2m-t">'+label+'</span></span>';
const tx=()=>a.querySelector('.c2m-t');
a.onclick=async ev=>{
 ev.preventDefault();
 const s=M();
 try{await cp(s);tx().textContent='Copied '+s.length+' chars'}
 catch(e){tx().textContent='Copy failed'}
 setTimeout(()=>tx().textContent=label,2000)};
const bar=document.querySelector('#navigation .ajs-menu-bar');
if(bar){const li=document.createElement('li');li.className='ajs-button normal';li.appendChild(a);bar.prepend(li)}
else{const t=document.querySelector('#title-text');(t||r).insertAdjacentElement(t?'afterend':'beforebegin',a)}
})();
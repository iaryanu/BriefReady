/* BriefReady React/Next.js client interface. Gemini calls go through server routes; app data stays in this browser. */
'use strict';

const STORE_KEY = 'briefready-standalone-demo-v2';
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const esc = (value = '') => String(value).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const initials = name => String(name || 'BR').trim().split(/\s+/).slice(0,2).map(p => p[0] || '').join('').toUpperCase();
const dateLabel = stamp => new Date(stamp).toLocaleDateString(undefined,{day:'numeric',month:'short'});
const timeAgo = stamp => { const mins=Math.max(1,Math.round((Date.now()-stamp)/60000)); return mins<60?`${mins}m ago`:mins<1440?`${Math.round(mins/60)}h ago`:`${Math.round(mins/1440)}d ago`; };
const slug = text => String(text).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,42) || 'brief';

const ICONS = {
  grid:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  file:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h8"/>',
  inbox:'<path d="M4 4h16v16H4z"/><path d="M4 13h4l2 3h4l2-3h4"/>',
  chart:'<path d="M4 19V5M4 19h17"/><path d="m7 15 4-4 3 2 5-7"/><path d="M16 6h3v3"/>',
  search:'<circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4.5 4.5"/>',
  bookmark:'<path d="M6 4.5A1.5 1.5 0 0 1 7.5 3h9A1.5 1.5 0 0 1 18 4.5V21l-6-4-6 4z"/>',
  user:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  users:'<path d="M16 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2"/><circle cx="9.5" cy="7" r="4"/><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  settings:'<path d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z"/><path d="m19.4 15 .1.1 1.2.9-1.2 2.1-1.4-.5a8 8 0 0 1-1.5.9l-.3 1.5h-2.4l-.3-1.5a8 8 0 0 1-1.6-.9l-1.4.5-1.2-2.1 1.2-.9a8 8 0 0 1 0-1.8l-1.2-.9 1.2-2.1 1.4.5a8 8 0 0 1 1.6-.9l.3-1.5h2.4l.3 1.5a8 8 0 0 1 1.5.9l1.4-.5 1.2 2.1-1.2.9a8 8 0 0 1 0 1.8Z" transform="translate(-1 -1) scale(1.05)"/>',
  arrow:'<path d="M5 12h14M13 6l6 6-6 6"/>',
  arrowUp:'<path d="M12 19V5M6 11l6-6 6 6"/>',
  chevron:'<path d="m9 18 6-6-6-6"/>',
  chevronDown:'<path d="m6 9 6 6 6-6"/>',
  check:'<path d="m5 12 4 4L19 6"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  spark:'<path d="m12 3 1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7L12 3Z"/><path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z"/>',
  message:'<path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5Z"/>',
  heart:'<path d="M20.8 8.8c0 4.2-8.8 10-8.8 10S3.2 13 3.2 8.8A4.6 4.6 0 0 1 12 6.2a4.6 4.6 0 0 1 8.8 2.6Z"/>',
  bell:'<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>',
  menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
  close:'<path d="m18 6-12 12M6 6l12 12"/>',
  copy:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',
  send:'<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',
  logout:'<path d="M10 17l5-5-5-5M15 12H3"/><path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6"/>',
  filter:'<path d="M4 6h16M7 12h10m-7 6h4"/>',
  shield:'<path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"/><path d="m9 12 2 2 4-4"/>',
  trend:'<path d="m3 17 6-6 4 4 8-9"/><path d="M15 6h6v6"/>',
  edit:'<path d="m15 5 4 4M4 20l4-.8L19 8a2.8 2.8 0 0 0-4-4L4 15l-.8 5Z"/>',
  eye:'<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  lock:'<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
  clipboard:'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M8 10h8M8 14h8M8 18h5"/>',
  download:'<path d="M12 3v12m-5-5 5 5 5-5"/><path d="M4 17v4h16v-4"/>',
  refresh:'<path d="M20 7v5h-5M4 17v-5h5"/><path d="M5.5 9a7 7 0 0 1 12-2L20 12M4 12l2.5 5a7 7 0 0 0 12-2"/>',
  briefcase:'<rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V4h8v3M3 12h18M10 12v2h4v-2"/>',
  wand:'<path d="m15 4 5 5M4 20 18 6M5 5l1 3 3 1-3 1-1 3-1-3-3-1 3-1 1-3ZM18 14l.8 2.2L21 17l-2.2.8L18 20l-.8-2.2L15 17l2.2-.8L18 14Z"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2m10-10h-2M4 12H2m17.1-7.1-1.4 1.4M6.3 17.7l-1.4 1.4m14.2 0-1.4-1.4M6.3 6.3 4.9 4.9"/>',
};
function icon(name, size=18){return `<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]||ICONS.spark}</svg>`;}

/* Offline request analyser and quote verifier. It deliberately does not call an AI API. */
const VAGUE = ['modern','simple','quickly','quick','asap','clean','nice','user-friendly','professional','attractive','fast','soon','good','beautiful','easy'];
const FEATS = {
  'login':/log-?in|sign-?up|authentication/i,'payments':/payments?|checkout|stripe|razorpay/i,'blog':/\bblog\b/i,
  'contact form':/contact (?:form|page)/i,'dashboard':/dashboard/i,'admin panel':/admin/i,'e-commerce':/e-?commerce|online store/i,
  'booking':/booking|appointments?/i,'chat':/\bchat\b/i,'search':/\bsearch\b/i,'gallery':/gallery|portfolio/i,'SEO':/\bseo\b/i,
  'responsive':/responsive|mobile[- ]friendly/i,'landing page':/landing page/i,'logo':/\blogo\b/i
};
const TECH={React:/\breact\b/i,WordPress:/wordpress/i,Shopify:/shopify/i,Figma:/figma/i,Webflow:/webflow/i,Python:/python/i,Flutter:/flutter/i};
const PAGES=/\b(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten)[- ]pages?\b/i;
const DEAD=/\b(?:within|in|by|before|on)\s+(?:\d+\s*(?:day|week|month)s?|\d{1,2}(?:st|nd|rd|th)?\s+[a-z]+|next\s+\w+)/i;
const BUDG=/(?:[$₹€£]|\b(?:rs\.?|inr|usd))\s?\d[\d,.]*k?/i;
const CONT=/\b(?:i|we)(?:\s+will)?\s+(?:provide|send|have)\b[^.]*?\b(?:content|text|images|photos|logo)/i;
const DONE=/(?:done|complete|accepted|approved)\s+when|definition of done|acceptance/i;
const HOST=/\bhost(?:ing)?\b|\bdomain\b/i;
const QMAP={
  'Exact deadline':[1,'What is the exact deadline date?'],'Number of pages':[2,'How many pages are needed, and which ones?'],
  'Feature list':[2,'Which features must the project include?'],'Content owner (text, images, logo)':[3,'Who will provide the text, images and logo, and by when?'],
  'Definition of done':[4,'What must be true for you to mark this project as done?'],'Budget range':[5,'What is the budget range?'],
  'Hosting and domain':[7,'Who handles hosting and the domain name?']
};
const norm=s=>(s||'').toLowerCase().replace(/[‘’]/g,"'").replace(/[“”]/g,'"').replace(/\s+/g,' ').trim();
function verifyItems(items,text){const source=norm(text);return items.map(it=>{if(it.label==='Missing')return {...it,quote:null};const q=norm(it.quote);return q&&source.includes(q)?it:{...it,label:'Missing',quote:null,downgraded:true};});}
function analyseRequest(text){
  const items=[];const add=(label,category,point,quote=null)=>items.push({label,category,point,quote:quote?quote.trim().replace(/[.,;]+$/,''):null});let m;
  (m=text.match(PAGES))?add('Confirmed','constraint','Page count',m[0]):add('Missing','decision','Number of pages');
  (m=text.match(DEAD))?add('Confirmed','date','Deadline',m[0]):add('Missing','decision','Exact deadline');
  (m=text.match(BUDG))?add('Confirmed','constraint','Budget',m[0]):add('Missing','decision','Budget range');
  (m=text.match(CONT))?add('Confirmed','responsibility','Client provides content',m[0]):add('Missing','decision','Content owner (text, images, logo)');
  (m=text.match(DONE))?add('Confirmed','decision','Definition of done',m[0]):add('Missing','decision','Definition of done');
  if(!HOST.test(text))add('Missing','decision','Hosting and domain');
  let featureCount=0;
  for(const [name,re] of Object.entries(FEATS))if((m=text.match(re))){add('Confirmed','feature',name,m[0]);featureCount++;}
  for(const [name,re] of Object.entries(TECH))if((m=text.match(re))){add('Confirmed','tech',name,m[0]);featureCount++;}
  if(!featureCount)add('Missing','decision','Feature list');
  const seen=new Set();for(const word of VAGUE){m=text.match(new RegExp('\\b'+word+'\\b','i'));if(m&&!seen.has(m[0].toLowerCase())){seen.add(m[0].toLowerCase());add('Unclear','vague_term',`Vague term “${m[0]}”`,m[0]);}}
  const verified=verifyItems(items,text);const count=label=>verified.filter(x=>x.label===label).length;
  const questions=[];for(const it of verified){if(it.label==='Missing'){const [priority,question]=QMAP[it.point]||[6,`What is your decision on “${it.point}”?`];questions.push({priority,text:question,about:it.point});}else if(it.label==='Unclear')questions.push({priority:6,text:`What does “${it.quote}” mean for you? Please share an example or a reference.`,about:it.point});}
  questions.sort((a,b)=>a.priority-b.priority);
  const confirmed=verified.filter(x=>x.label==='Confirmed');const features=confirmed.filter(x=>['feature','tech'].includes(x.category)).map(x=>x.point);
  const first=text.split(/[.\n!?]/)[0].trim();
  return {text,items:verified,questions,title:first.slice(0,58)||'Untitled request',summary:`Wants ${features.length?features.join(', '):'no concrete features stated'}. Pages: ${confirmed.find(x=>x.point==='Page count')?.quote||'not stated'}. Deadline: ${confirmed.find(x=>x.point==='Deadline')?.quote||'not stated'}.`,counts:{Confirmed:count('Confirmed'),Unclear:count('Unclear'),Missing:count('Missing')},clarity:Math.round(100*count('Confirmed')/(verified.length||1)),features};
}
function makeBrief(text,result){return ['PROJECT BRIEF','', 'Original request:',`“${text.trim()}”`,'','CONFIRMED — stated in the request',...result.items.filter(i=>i.label==='Confirmed').map(i=>`• ${i.point} — “${i.quote}”`),'','TO BE CONFIRMED',...result.items.filter(i=>i.label!=='Confirmed').map(i=>`• ${i.point} — To be confirmed`) ].join('\n');}
function proposalDraft(result,profile){const facts=result.items.filter(i=>i.label==='Confirmed'&&['feature','tech','deliverable'].includes(i.category)).map(i=>i.point);const qs=result.questions.slice(0,3).map((q,i)=>`${i+1}. ${q.text}`);return [`Hi, I read your request carefully${facts.length?` and I can help with ${facts.join(', ')}`:''}.`,profile.skills?.length?`My skills: ${profile.skills.join(', ')}.`:'',qs.length?`Before I start, I would like to confirm:\n${qs.join('\n')}`:'','I will only build what is confirmed in the brief.'].filter(Boolean).join('\n\n');}
function getClarity(result){return result?.clarity||0;}
function makeSeedBrief(id,owner,text,at,meta={}){const result=analyseRequest(text);return {id,ownerName:owner,title:meta.title||result.title,summary:meta.summary||result.summary,createdAt:at,status:'open',sample:true,result,brief:makeBrief(text,result),checklist:result.items.filter(i=>i.label==='Confirmed'&&['feature','tech'].includes(i.category)).map(i=>({text:i.point,done:true})),questions:result.questions.map(q=>q.text),tags:meta.tags||result.features.slice(0,3),budget:result.items.find(i=>i.point==='Budget')?.quote||'To be discussed'};}
function defaultData(){const now=Date.now();const briefs=[
  makeSeedBrief('br-101','Meera Shah','Need a React dashboard with login and an admin panel within 3 weeks. 5 pages. I will provide the content and logo. Budget ₹40,000.',now-2*3600e3,{title:'Operations dashboard for a growing team',tags:['React','Dashboard','Authentication']}),
  makeSeedBrief('br-102','Olivia Chen','Build a modern website quickly. Simple design, needs a contact form.',now-5*3600e3,{title:'A fresh website for a neighbourhood café',tags:['Web design','Contact form','Brand']}),
  makeSeedBrief('br-103','Aarav Mehta','Shopify store for my clothing brand, 8 pages, payments, nice and clean look. Need it ASAP.',now-9*3600e3,{title:'E-commerce storefront for a clothing label',tags:['Shopify','E-commerce','Payments']}),
  makeSeedBrief('br-104','Nina Kapoor','Portfolio site with gallery and blog, mobile friendly. Professional look. By 15 January.',now-14*3600e3,{title:'Portfolio website for a photographer',tags:['Portfolio','Gallery','Blog']}),
  makeSeedBrief('br-105','Dr. Rohan Iyer','Looking for someone good with design to make an app for booking appointments, fast and user-friendly.',now-22*3600e3,{title:'Appointment booking experience for a clinic',tags:['Booking','UX design','Mobile']}),
  makeSeedBrief('br-106','Maya Fernandes','Landing page in Webflow within 1 week, SEO included. I will send the images.',now-30*3600e3,{title:'Campaign landing page for a wellness coach',tags:['Webflow','SEO','Landing page']}),
  makeSeedBrief('br-107','Kabir Foods','Website with online booking and a gallery, 4 pages. Simple and modern look. Need hosting too.',now-41*3600e3,{title:'Restaurant website with table booking',tags:['Booking','Gallery','Website']}),
  makeSeedBrief('br-108','Sana Foundation','React site with blog and contact form, done when the donation page works. Within 2 weeks.',now-55*3600e3,{title:'A clear digital home for a community NGO',tags:['React','Blog','Contact form']})
 ];
 return {briefs,proposals:[{id:'pr-sample-1',briefId:'br-101',freelancerName:'Riya Desai',freelancerSkills:['React','Node.js','Product UI'],message:'I have built admin dashboards with clear role-based flows and responsive data views. I can help shape the dashboard and authentication experience. Before estimating, I would like to confirm the number of user roles and the data sources.',questions:['How many user roles should the admin panel support?','Are the dashboard metrics already defined?'],status:'pending',createdAt:now-75*60000,sample:true}],comments:[{id:'cm-sample-1',briefId:'br-101',userName:'Riya Desai',body:'Will the dashboard need separate views for admins and team members?',createdAt:now-50*60000}],saved:[],likes:[],profile:{name:'Sam Patel',bio:'Frontend developer focused on fast, accessible product interfaces. I like turning complex requirements into calm, usable experiences.',skills:['React','JavaScript','Figma','Tailwind CSS']},createdAt:now};}
function loadData(){try{const raw=localStorage.getItem(STORE_KEY);if(!raw)return defaultData();const parsed=JSON.parse(raw);if(!parsed||!Array.isArray(parsed.briefs))return defaultData();return {...defaultData(),...parsed};}catch{return defaultData();}}
let data=loadData();
let appState={user:null,page:'overview',workspace:'recruiter',mobileNav:false,createText:'',analysis:null,briefText:'',questions:[],checklist:[],query:'',sort:'newest',detailId:null,authMode:'welcome',selectedRole:'recruiter',modal:null,profileDraft:null};
let workspaceSaveTimer=null;
function saveData(){try{localStorage.setItem(STORE_KEY,JSON.stringify(data));}catch(e){console.warn('Browser storage unavailable',e);}if(appState.user?.custom&&window.briefReadyBackend?.configured){clearTimeout(workspaceSaveTimer);workspaceSaveTimer=setTimeout(()=>{const workspace={proposals:data.proposals||[],comments:data.comments||[],saved:data.saved||[],likes:data.likes||[],profile:data.profile||{}};window.briefReadyBackend.saveWorkspace(workspace).catch(error=>console.warn('Workspace sync failed:',error));},450);}}
function toast(message,type='success'){const root=$('#toast-root');const el=document.createElement('div');el.className=`toast ${type==='error'?'error':''}`;el.innerHTML=`${icon(type==='error'?'info':'check',16)}<span>${esc(message)}</span>`;root.appendChild(el);setTimeout(()=>{el.style.opacity='0';el.style.transform='translateY(6px)';setTimeout(()=>el.remove(),220);},2800);}
function currentName(){return appState.user?.name||(appState.workspace==='recruiter'?'Meera Shah':'Sam Patel');}
function getBrief(id){return data.briefs.find(b=>b.id===id);}
function getProposals(briefId){return data.proposals.filter(p=>!briefId||p.briefId===briefId);}
function getComments(briefId){return data.comments.filter(c=>c.briefId===briefId);}
function statusPill(status){const map={open:'pill-green',published:'pill-green',pending:'pill-gold',accepted:'pill-green',declined:'pill-red',in_progress:'pill-blue',completed:'pill-neutral'};return `<span class="pill ${map[status]||'pill-neutral'}">${esc(String(status||'open').replace('_',' '))}</span>`;}
function clarityRing(value){return `<div class="clarity-ring" style="--pct:${value}%"><span>${value}</span></div>`;}
function avatar(name,size='md'){return `<span class="avatar avatar-${size}">${esc(initials(name))}</span>`;}
function badgeFor(label){const cls=label==='Confirmed'?'pill-green':label==='Unclear'?'pill-gold':'pill-red';return `<span class="pill ${cls}">${esc(label)}</span>`;}
function getEvidenceGroups(result){return ['Confirmed','Unclear','Missing'].map(label=>({label,items:result.items.filter(i=>i.label===label)}));}
function highlightSource(text,items){const ranges=[];for(const it of items){if(!it.quote||it.label==='Missing')continue;const idx=text.toLowerCase().indexOf(it.quote.toLowerCase());if(idx>=0)ranges.push({start:idx,end:idx+it.quote.length,label:it.label});}
 ranges.sort((a,b)=>a.start-b.start);let cursor=0,out='';for(const r of ranges){if(r.start<cursor)continue;out+=esc(text.slice(cursor,r.start))+`<mark class="${r.label==='Confirmed'?'confirmed':'unclear'}">${esc(text.slice(r.start,r.end))}</mark>`;cursor=r.end;}return out+esc(text.slice(cursor));}
function appLogo(){return `<a class="brand" href="#" data-action="go-home"><span class="brand-mark">B</span><span><span class="brand-name">BriefReady</span><small class="brand-tag">PROJECT CLARITY, BUILT IN</small></span></a>`;}


/* Theme selection is session-only: navigation keeps it, a full refresh resets to the original burgundy theme. */
(function installThemePicker(){
  if (window.__briefReadyThemePickerInstalled) return;
  window.__briefReadyThemePickerInstalled = true;
  const themes = ['burgundy','sky','pink','teal'];
  let transitionTimer = null;
  function applyTheme(theme){
    const selected = themes.includes(theme) ? theme : 'burgundy';
    const root = document.documentElement;
    const previous = window.briefReadyActiveTheme || 'burgundy';
    if (selected !== previous) {
      root.classList.remove('theme-changing');
      // Restart the reveal animation cleanly even when users switch rapidly.
      void root.offsetWidth;
      if (!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
        root.classList.add('theme-changing');
        clearTimeout(transitionTimer);
        transitionTimer = window.setTimeout(() => root.classList.remove('theme-changing'), 2050);
      }
    }
    if (selected === 'burgundy') delete root.dataset.theme;
    else root.dataset.theme = selected;
    document.querySelectorAll('[data-theme-choice]').forEach(button => {
      const active = button.getAttribute('data-theme-choice') === selected;
      button.classList.toggle('is-selected', active);
      button.setAttribute('aria-pressed', String(active));
    });
    document.querySelectorAll('.theme-picker').forEach(picker => picker.removeAttribute('open'));
    window.briefReadyActiveTheme = selected;
  }
  document.addEventListener('click', event => {
    const choice = event.target.closest('[data-theme-choice]');
    if (!choice) return;
    event.preventDefault(); event.stopPropagation();
    applyTheme(choice.getAttribute('data-theme-choice'));
  }, true);
  // Keep the current in-memory theme when the legacy app replaces its markup.
  window.briefReadyApplyTheme = applyTheme;
  applyTheme('burgundy');
})();

/* Landing section navigation: do not use URL hashes because the app uses #/home
   as its client-side route. Capture clicks and scroll to the requested section. */
document.addEventListener('click', event => {
  const control = event.target.closest('[data-scroll-target]');
  if (!control || !control.closest('.public-links')) return;
  event.preventDefault();
  event.stopPropagation();
  const id = control.getAttribute('data-scroll-target');
  const section = document.getElementById(id);
  if (!section) {
    console.warn('[BriefReady] Landing section not found:', id);
    return;
  }
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const top = section.getBoundingClientRect().top + window.scrollY - 16;
  window.scrollTo({ top: Math.max(0, top), behavior: reduceMotion ? 'auto' : 'smooth' });
}, true);

/* Public pages */
function renderLanding(){return `<div class="public-shell">
  <header class="public-nav">${appLogo()}<nav class="public-links" aria-label="Landing page sections"><button type="button" data-scroll-target="demo-manual">Demo manual</button><button type="button" data-scroll-target="how-it-works">How it works</button><button type="button" data-scroll-target="why-briefready">Why BriefReady</button><button type="button" data-scroll-target="team">Our team</button></nav><div class="public-nav-actions"><details class="theme-picker"><summary aria-label="Choose colour theme"><span class="theme-picker-label">Theme</span><span class="theme-mini-swatches"><i></i><i></i><i></i><i></i></span><span class="theme-chevron">⌄</span></summary><div class="theme-picker-menu" role="group" aria-label="Choose a theme"><button type="button" data-theme-choice="burgundy"><span class="theme-swatch theme-burgundy"></span><span><b>Burgundy &amp; Buttercream</b><small>Original palette</small></span><span class="theme-check">✓</span></button><button type="button" data-theme-choice="sky"><span class="theme-swatch theme-sky"></span><span><b>Sky Blue &amp; White</b><small>Clean & bright</small></span><span class="theme-check">✓</span></button><button type="button" data-theme-choice="pink"><span class="theme-swatch theme-pink"></span><span><b>Baby Pink &amp; Soft Rose</b><small>Pastel &amp; gentle</small></span><span class="theme-check">✓</span></button><button type="button" data-theme-choice="teal"><span class="theme-swatch theme-teal"></span><span><b>Teal & Sage</b><small>Calm & natural</small></span><span class="theme-check">✓</span></button></div></details><button class="btn btn-primary btn-sm" data-action="show-signup">Get started ${icon('arrow',14)}</button></div></header>
    <main class="landing">
    <section class="landing-copy"><div class="landing-kicker"><span class="kicker-dot"></span> FOR FREELANCERS & SMALL TEAMS</div><h1>Good work starts<br/>with <em>clear briefs.</em></h1><p>Turn vague project requests into structured, evidence-backed briefs. Know what is confirmed, what is unclear and what still needs an answer — before anyone commits.</p><div class="landing-actions landing-role-actions">
      <button class="btn btn-primary btn-lg" data-action="demo-login" data-role="recruiter">Explore as recruiter ${icon('arrow',16)}</button>
      <button class="btn btn-secondary btn-lg" data-action="demo-login" data-role="freelancer">Explore as freelancer ${icon('arrow',16)}</button>
    </div><div class="landing-proof"><div class="proof-avatars">${avatar('Krishna','sm')}${avatar('Anushka','sm')}${avatar('Aryan','sm')}${avatar('Manish','sm')}</div><div><span class="proof-stars">★★★★★</span><br/><span>Designed by Team Yugantar</span></div></div></section>
    <section class="landing-art" aria-label="Brief analysis preview"><div class="art-orbit"></div><span class="art-spark spark-a">✳</span><span class="art-spark spark-b">✦</span><span class="art-spark spark-c">✧</span><div class="demo-window"><div class="demo-window-top"><i class="window-dot"></i><i class="window-dot"></i><i class="window-dot"></i><span class="window-title">briefready.app / request-review</span></div><div class="demo-window-body"><div class="demo-label">REQUEST ANALYSIS · JUST NOW</div><h3>A little more clarity.<br/>A lot less rework.</h3><p class="demo-sub">Every point is tied to the client's original words.</p><div class="demo-request">${esc(sampleRequest)}</div><div class="demo-evidence"><div><strong>02</strong><span>Confirmed</span></div><div><strong>02</strong><span>Unclear</span></div><div><strong>04</strong><span>Missing</span></div></div><div class="demo-window-bottom"><span>Evidence reviewed · Nothing assumed</span><button class="demo-mini-btn" data-action="demo-view-brief">View structured brief ${icon('arrow',10)}</button></div></div></div></section>
  </main>
  <section class="demo-manual" id="demo-manual"><div class="public-section-head"><span class="eyebrow">QUICK DEMO MANUAL</span><h2>Explore BriefReady <em>in a few steps.</em></h2><p>Open the demo directly. No account creation is needed for this prototype.</p></div><div class="manual-grid"><details class="manual-card"><summary><b>1. Start in recruiter mode</b><span>Open the demo and select Create brief.</span></summary><p>Start in the recruiter workspace and open Create brief. Use the supplied studio website example or paste the client’s original message. Keep the wording intact so the analysis can distinguish facts from assumptions.</p></details><details class="manual-card"><summary><b>2. Run AI analysis</b><span>Choose Analyse request and wait for Gemini.</span></summary><p>BriefReady sends the request to Gemini through the server. While it runs, the button shows a waiting state. The result should summarise the request, identify confirmed details, flag vague wording and list missing information. If Gemini is unavailable, check the model setting and API key rather than treating local evidence checks as an AI result.</p></details><details class="manual-card"><summary><b>3. Review the structured brief</b><span>Check confirmed, unclear and missing information.</span></summary><p>Read the original client wording beside the analysis. Check each quoted detail, correct anything that does not match the source, and separate confirmed facts from unclear or missing decisions. Do not turn a suggestion into a client requirement.</p></details><details class="manual-card"><summary><b>4. Try the publish gate</b><span>Complete six of eight required fields.</span></summary><p>Complete at least six of the eight required fields before publishing. The completeness gate prevents an incomplete brief from going live. Then review Gemini’s final check for gaps or contradictions and resolve anything that needs the client’s confirmation.</p></details><details class="manual-card"><summary><b>5. Explore the freelancer view</b><span>Use Switch workspace in the top bar.</span></summary><p>Switch workspace from the top navigation to see the freelancer side. Explore the sample opportunities, open a project, inspect the skills and deliverables, and try the proposal interaction to understand the other side of the marketplace.</p></details><details class="manual-card"><summary><b>6. Reset when finished</b><span>Use Reset demo data from the workspace footer.</span></summary><p>Use Reset demo data only when you want to start the walkthrough again. It restores the original browser-stored sample data and clears changes made during your session. This prototype stores demo data in the current browser, not in a shared production database.</p></details></div></section>
  <section class="public-sections" id="how-it-works"><div class="public-section-head"><span class="eyebrow">A SIMPLE FOUR-STEP FLOW</span><h2>From a vague message<br/>to a <em>brief ready to review.</em></h2><p>No complicated form. Start with the words the client already sent.</p></div><div class="flow-cards"><details class="flow-card"><summary><span>01</span><div class="flow-icon">${icon('clipboard',19)}</div><h3>Paste</h3><p>Add the original client request from a chat or email.</p><small>Click to see details</small></summary><div class="flow-extra">Paste the client’s original message without rewriting it. This gives BriefReady a source to check every detail against. You can use the built-in studio website request to follow the walkthrough.</div></details><details class="flow-card"><summary><span>02</span><div class="flow-icon">${icon('spark',19)}</div><h3>Analyse</h3><p>Identify stated details, vague wording and missing decisions.</p><small>Click to see details</small></summary><div class="flow-extra">Gemini summarises the request and separates confirmed details from ambiguous wording and missing information. Suggested questions help you clarify scope with the client. The original request stays available for evidence checking.</div></details><details class="flow-card"><summary><span>03</span><div class="flow-icon">${icon('edit',19)}</div><h3>Review & edit</h3><p>Check the quotes, adjust the brief and confirm the checklist.</p><small>Click to see details</small></summary><div class="flow-extra">Compare each extracted detail with the client’s actual words before accepting it. Edit the brief, mark the checklist carefully and keep unconfirmed assumptions out. At least six of eight required fields must be complete to pass the publish gate.</div></details><details class="flow-card"><summary><span>04</span><div class="flow-icon">${icon('send',19)}</div><h3>Publish</h3><p>Run the final checks and open the structured brief.</p><small>Click to see details</small></summary><div class="flow-extra">Run the final review to catch gaps or conflicting details before publishing. Resolve issues that need client input, then share a structured brief that freelancers can understand. The demo stores this sample activity in your current browser.</div></details></div></section>
  <section class="public-benefits" id="why-briefready"><div class="public-section-head"><span class="eyebrow">WHY BRIEFREADY</span><h2>Clarity you can <em>trace.</em></h2><p>Not another summary that fills in the gaps. A better way to agree on scope.</p></div><div class="principle-grid">
  <details class="principle-card"><summary><div class="principle-icon">${icon('shield',20)}</div><h3>Evidence, not guesses</h3><span class="expand-hint">Click to read more</span></summary><p>Every confirmed or unclear point is checked against the client’s original wording. BriefReady keeps source evidence visible so a polished AI summary does not quietly turn assumptions into requirements. If a detail is not supported, it should remain a question.</p></details>
  <details class="principle-card"><summary><div class="principle-icon">${icon('clipboard',20)}</div><h3>Useful outputs</h3><span class="expand-hint">Click to read more</span></summary><p>Get an editable project brief, a deliverables checklist and prioritised questions for the client. These outputs help both sides understand what is included, what still needs a decision and what should be agreed before work begins.</p></details>
  <details class="principle-card"><summary><div class="principle-icon">${icon('users',20)}</div><h3>One clear picture</h3><span class="expand-hint">Click to read more</span></summary><p>Keep the scope, confirmed details, unclear points and open questions together in one reviewable place. Recruiters can refine the request while freelancers can judge the opportunity using clearer expectations instead of guesswork.</p></details>
</div></section>
  <section class="team-section" id="team"><div class="team-intro"><span class="eyebrow">THE PEOPLE BEHIND THE PROTOTYPE</span><h2>Built by Team Yugantar.</h2><p>Four classmates. One shared build. We are all second-year B.Tech Artificial Intelligence & Machine Learning students at Thakur College of Engineering & Technology.</p><p class="team-hint">Hover over a profile or tap it to meet the team.</p></div><div class="team-grid team-profile-grid">
    <details class="team-member"><summary><span class="team-avatar team-avatar-krishna" aria-label="Krishna Tiwari"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m8 8-4 4 4 4M16 8l4 4-4 4M14 5l-4 14"/></svg></span><span class="team-summary-copy"><b>Krishna Tiwari</b><span>AI & ML engineering student</span><small>2nd-year AIML · TCET</small></span><span class="team-open-mark">↗</span></summary><div class="team-profile"><p>AI & ML student at TCET, interested in Python, Java and building practical projects.<br/>Work includes Leaf Lens AI, Chat Summary Analyzer, Mahim Portal and more.<br/>President of TCET's Green Club.</p><div class="team-detail-group team-skills-box"><h4>Skills</h4><div class="team-skill-list"><span>Python</span><span>C++</span><span>Team Management</span></div></div><div class="team-socials"><a href="https://github.com/KT9699" target="_blank" rel="noopener noreferrer">GitHub ↗</a><a href="https://www.linkedin.com/in/krishna-tiwari-4079ba386/" target="_blank" rel="noopener noreferrer">LinkedIn ↗</a></div></div></details>
    <details class="team-member"><summary><span class="team-avatar team-avatar-aryan" aria-label="Aryan Upadhyay"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 14.2 8.8 20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2L12 3Z"/><path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z"/></svg></span><span class="team-summary-copy"><b>Aryan Upadhyay</b><span>Vice Chairperson · TechCatalyst Club</span><small>2nd-year AIML · TCET</small></span><span class="team-open-mark">↗</span></summary><div class="team-profile"><p>Second-year B.Tech AI & ML student at TCET, Mumbai.<br/>Vice Chairperson of TCET's TechCatalyst Club, interested in technology, AI/ML and building practical solutions.<br/>Projects: Sahaayak and Nirdeshak.</p><div class="team-detail-group team-skills-box"><h4>Skills</h4><div class="team-skill-list"><span>Python</span><span>Python Libraries</span><span>HTML/CSS</span><span>JavaScript</span><span>Java</span><span>C++</span><span>SQL</span></div></div><div class="team-socials"><a href="https://github.com/iaryanu" target="_blank" rel="noopener noreferrer">GitHub ↗</a><a href="https://www.linkedin.com/in/iaryanu/" target="_blank" rel="noopener noreferrer">LinkedIn ↗</a></div></div></details>
    <details class="team-member"><summary><span class="team-avatar team-avatar-anushka" aria-label="Anushka Waghole"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a9 9 0 1 0 0 18h1.2a2 2 0 0 0 1.3-3.5 1.5 1.5 0 0 1 1-2.6H18a3 3 0 0 0 3-3c0-5-4-8.9-9-8.9Z"/><path d="M7.5 10h.01M11 7.5h.01M15.5 9h.01"/></svg></span><span class="team-summary-copy"><b>Anushka Waghole</b><span>Creative Team · ACM Club, TCET</span><small>2nd-year AIML · TCET</small></span><span class="team-open-mark">↗</span></summary><div class="team-profile"><p>Second-year B.Tech AIML student at TCET, interested in Python, Java, AI/ML and Full Stack Development.<br/>Part of TCET's ACM Club Creative Team; works with Python, C++ and Canva.<br/>Enjoys real-world projects, creative digital solutions, automation, collaboration and problem-solving.</p><div class="team-detail-group team-skills-box"><h4>Skills</h4><div class="team-skill-list"><span>Python</span><span>HTML/CSS</span><span>Canva</span></div></div><div class="team-socials"><a href="https://github.com/anuwaghole19" target="_blank" rel="noopener noreferrer">GitHub ↗</a><a href="https://www.linkedin.com/in/anushka-waghole-a02b3a41b/" target="_blank" rel="noopener noreferrer">LinkedIn ↗</a></div></div></details>
    <details class="team-member"><summary><span class="team-avatar team-avatar-manish" aria-label="Manishkumar Upadhyay"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5M3 16l9 5 9-5"/></svg></span><span class="team-summary-copy"><b>Manishkumar Upadhyay</b><span>Core Member · TechCatalyst Club</span><small>2nd-year AIML · TCET</small></span><span class="team-open-mark">↗</span></summary><div class="team-profile"><p>Second-year B.Tech AIML student at TCET and Core Member of the TechCatalyst Club.<br/>Involved in event management, team coordination, hackathon organisation and creative content development.<br/>Interested in technology, problem-solving, learning new skills, innovative ideas and collaborative projects.<br/>Projects: Sahaayak and Nirdeshak.</p><div class="team-detail-group team-skills-box"><h4>Skills</h4><div class="team-skill-list"><span>Python</span><span>HTML/CSS</span><span>Java</span><span>Canva</span></div></div><div class="team-socials"><a href="https://github.com/manishupadhyay2604-arch" target="_blank" rel="noopener noreferrer">GitHub ↗</a><a href="https://www.linkedin.com/in/manishkumar-upadhyay-a874923b5/" target="_blank" rel="noopener noreferrer">LinkedIn ↗</a></div></div></details>
  </div></section>
  <footer class="landing-foot"><strong>BRIEFREADY · TEAM YUGANTAR</strong><div class="public-points"><span><i>✦</i> No silent assumptions</span><span><i>✓</i> Quotes verified</span><span><i>↗</i> Clarity before commitment</span></div></footer>
</div>`;}
function renderAuth(){return `<div class="auth-wrap"><aside class="auth-visual"><div class="auth-brand">${appLogo()}</div><div class="auth-visual-copy"><span class="eyebrow">A BETTER WAY TO START WORK</span><h2>Make the brief<br/>the <em>best place</em><br/>to begin.</h2><p>Keep the original request in view. Verify every quote. Turn missing details into useful questions, not risky assumptions.</p></div><div class="auth-visual-quote">“BriefReady makes clients answer the right questions before work starts.”<small>Team Yugantar · CodeElitePune</small></div></aside><main class="auth-form-side"><section class="auth-box"><div class="auth-mobile-brand">${appLogo()}</div><button class="back-link" data-action="go-home">${icon('arrow',14)} Back to BriefReady</button><span class="eyebrow auth-eyebrow">INTERACTIVE PREVIEW</span><h1>Explore the demo.</h1><p>Jump straight into the sample recruiter workspace. No sign-up or password is required for this browser-only demonstration.</p><div class="demo-entry-grid role-demo-grid">
  <button class="demo-entry" data-action="demo-login" data-role="recruiter">${avatar('Meera')}<span><b>Explore as recruiter</b><small>Create briefs, analyse requests and publish projects</small></span>${icon('arrow',15)}</button>
  <button class="demo-entry" data-action="demo-login" data-role="freelancer">${avatar('Sam')}<span><b>Explore as freelancer</b><small>Discover projects, review briefs and explore proposals</small></span>${icon('arrow',15)}</button>
</div><p class="auth-footnote">Demo data is stored in this browser only. It is not a secure account and is not shared across devices.</p></section></main></div>`;}

/* App navigation and shell */
const NAVS={recruiter:[{label:'WORKSPACE',items:[['overview','Overview','grid'],['create','Create brief','plus'],['projects','My projects','file'],['proposals','Proposals','inbox']]},{label:'INSIGHTS',items:[['insights','Insights','chart']]}],freelancer:[{label:'FIND WORK',items:[['discover','Discover','search'],['saved','Saved briefs','bookmark'],['my-proposals','My proposals','inbox']]},{label:'MY SPACE',items:[['profile','My profile','user'],['trends','Market trends','chart']]}]};
const PAGE_TITLES={overview:'Overview',create:'Create a brief',projects:'My projects',proposals:'Proposals',insights:'Insights',discover:'Discover work',saved:'Saved briefs','my-proposals':'My proposals',profile:'My profile',trends:'Market trends',detail:'Brief details'};
function renderSidebar(){const groups=NAVS[appState.workspace];const role=appState.workspace==='recruiter'?'Recruiter workspace':'Freelancer workspace';const nav=groups.map(group=>`<div class="sidebar-label">${group.label}</div><nav class="nav-list">${group.items.map(([id,label,icoName])=>`<button class="nav-item ${appState.page===id?'active':''}" data-action="navigate" data-page="${id}">${icon(icoName,17)}<span>${label}</span>${id==='proposals'&&appState.workspace==='recruiter'&&data.proposals.filter(p=>p.status==='pending').length?`<span class="nav-count">${data.proposals.filter(p=>p.status==='pending').length}</span>`:''}</button>`).join('')}</nav>`).join('');return `<aside class="sidebar ${appState.mobileNav?'open':''}" id="sidebar"><div class="sidebar-brand">${appLogo()}</div><div class="profile-switch">${avatar(currentName())}<div class="profile-switch-text"><b>${esc(currentName())}</b><span>${role}</span></div>${icon('chevronDown',13)}</div>${nav}<div class="sidebar-spacer"></div><div class="sidebar-tip"><div class="tip-icon">${icon('spark',17)}</div><b>Make clarity a habit.</b><p>Every confirmed detail starts with a real quote from the original request.</p><button data-action="navigate" data-page="${appState.workspace==='recruiter'?'create':'discover'}">${appState.workspace==='recruiter'?'Create a brief':'Explore opportunities'} ${icon('arrow',12)}</button></div><div class="sidebar-bottom"><div class="sidebar-user">${avatar(currentName(),'sm')}<div class="sidebar-user-copy"><b>${esc(currentName())}</b><span>Demo account</span></div></div><button class="icon-btn" title="Sign out" data-action="logout">${icon('logout',16)}</button></div></aside>`;}
function renderTopbar(){return `<header class="topbar"><div class="topbar-left"><button class="icon-btn mobile-menu" data-action="toggle-mobile-nav" aria-label="Open navigation">${icon('menu',17)}</button><div class="breadcrumb"><span>BriefReady</span>${icon('chevron',12)}<b>${esc(PAGE_TITLES[appState.page]||'Workspace')}</b></div></div><div class="topbar-right"><button class="workspace-switch" data-action="switch-workspace"><span class="switch-dot"></span>${appState.workspace==='recruiter'?'Recruiter mode':'Freelancer mode'}${icon('refresh',13)}</button><span class="topbar-sep"></span><button class="icon-btn notification" data-action="notifications" title="Notifications">${icon('bell',17)}</button><div class="topbar-person">${avatar(currentName(),'sm')}<div class="topbar-person-copy"><b>${esc(currentName())}</b><span>${appState.workspace==='recruiter'?'Hiring workspace':'Freelancer workspace'}</span></div></div></div></header>`;}
function renderApp(){return `<div class="app-shell">${renderSidebar()}<main class="main-area">${renderTopbar()}<div class="content">${renderCurrentPage()}</div><footer class="app-footer"><span><strong>BRIEFREADY</strong> · Clarity before commitment</span><span>Prototype by Team Yugantar · Demo projects are stored in this browser</span><button class="text-button" data-action="reset-demo">Reset demo data</button></footer></main></div>`;}
function heading(eyebrow,title,desc,actions=''){return `<div class="page-heading"><div><span class="eyebrow">${eyebrow}</span><h1>${title}</h1><p>${desc}</p></div>${actions?`<div class="page-actions">${actions}</div>`:''}</div>`;}
function renderCurrentPage(){if(appState.page==='detail')return renderDetailPage();if(appState.workspace==='recruiter'){switch(appState.page){case'overview':return renderRecruiterOverview();case'create':return renderCreatePage();case'projects':return renderProjectsPage();case'proposals':return renderProposalsPage();case'insights':return renderInsightsPage();default:return renderRecruiterOverview();}}else{switch(appState.page){case'discover':return renderDiscoverPage();case'saved':return renderSavedPage();case'my-proposals':return renderMyProposalsPage();case'profile':return renderProfilePage();case'trends':return renderTrendsPage();default:return renderDiscoverPage();}}}
function renderBriefCard(b){const result=b.result;const score=getClarity(result);return `<article class="request-card"><div class="request-card-top"><div class="request-owner">${avatar(b.ownerName||'Client','sm')}<div><b>${esc(b.ownerName||'Client')}</b><span>${b.sample?'Sample brief':dateLabel(b.createdAt)}</span></div></div><button class="icon-btn" style="width:31px;height:31px" data-action="${appState.workspace==='freelancer'?'toggle-save':'open-brief'}" data-id="${esc(b.id)}" title="${appState.workspace==='freelancer'?'Save brief':'Open brief'}">${icon(appState.workspace==='freelancer'&&data.saved.includes(b.id)?'bookmark':'arrow',14)}</button></div><h3>${esc(b.title||result.title)}</h3><p>${esc(b.summary||result.summary)}</p><div class="request-tags">${(b.tags||[]).slice(0,3).map(tag=>`<span class="skill-tag">${esc(tag)}</span>`).join('')}</div><div class="request-card-bottom"><div class="clarity-mini">${clarityRing(score)}<span><b>${score}%</b> clarity score</span></div><button class="text-button" data-action="open-brief" data-id="${esc(b.id)}">Review brief ${icon('arrow',12)}</button></div></article>`;}
function renderRecruiterOverview(){const own=data.briefs.filter(b=>b.owner==='recruiter'||!b.sample);const proposals=data.proposals.filter(p=>p.status==='pending');const avg=own.length?Math.round(own.reduce((s,b)=>s+getClarity(b.result),0)/own.length):0;const needs=own.filter(b=>getClarity(b.result)<50).length;const latest=[...own].sort((a,b)=>b.createdAt-a.createdAt).slice(0,4);return `${`<section class="welcome-strip"><div class="welcome-strip-copy"><span class="eyebrow">YOUR CLARITY DESK</span><h2>Good afternoon, ${esc(currentName().split(' ')[0])}.</h2><p>Your next great project starts with a brief everyone understands. Turn the next client message into a clear scope.</p></div><button class="btn" data-action="navigate" data-page="create">${icon('plus',15)} Create new brief ${icon('arrow',14)}</button></section>`}
 <div class="metric-grid"><div class="metric-card"><div class="metric-top"><span>Published briefs</span><span class="metric-icon">${icon('file',16)}</span></div><div class="metric-value">${own.length}</div><div class="metric-foot">Your shared project scope</div></div><div class="metric-card"><div class="metric-top"><span>Pending proposals</span><span class="metric-icon">${icon('inbox',16)}</span></div><div class="metric-value">${proposals.length}</div><div class="metric-foot"><strong>${proposals.length?'Needs your review':'All caught up'}</strong></div></div><div class="metric-card"><div class="metric-top"><span>Average clarity</span><span class="metric-icon">${icon('spark',16)}</span></div><div class="metric-value">${avg}%</div><div class="metric-foot">Across your published briefs</div></div><div class="metric-card"><div class="metric-top"><span>Need more detail</span><span class="metric-icon">${icon('message',16)}</span></div><div class="metric-value">${needs}</div><div class="metric-foot">Briefs below 50% clarity</div></div></div>
 <div class="overview-grid"><section class="panel panel-pad"><div class="panel-head"><div><span class="eyebrow">RECENT ACTIVITY</span><h2>Your latest briefs</h2><p>Keep every project's original request close at hand.</p></div><button class="text-button" data-action="navigate" data-page="projects">View all ${icon('arrow',12)}</button></div>${latest.length?`<div class="brief-list">${latest.map(b=>`<div class="brief-row"><div class="brief-type-icon">${icon('file',18)}</div><div class="brief-row-main"><b>${esc(b.title||b.result.title)}</b><span>${esc(b.ownerName)} · ${dateLabel(b.createdAt)} · ${getProposals(b.id).length} proposal(s)</span></div><div class="brief-row-end">${statusPill(b.status)}<small>${getClarity(b.result)}% clarity</small></div><button class="icon-btn" data-action="open-brief" data-id="${esc(b.id)}">${icon('chevron',14)}</button></div>`).join('')}</div>`:`<div class="empty-state"><div class="empty-icon">${icon('file',22)}</div><h3>No briefs yet</h3><p>Create your first brief to start a more focused project conversation.</p><button class="btn btn-primary btn-sm" data-action="navigate" data-page="create">Create a brief</button></div>`}</section>
 <aside class="panel panel-pad"><div class="panel-head"><div><span class="eyebrow">QUICK ACTIONS</span><h2>Keep things moving</h2></div></div><div class="quick-actions"><button class="quick-action" data-action="navigate" data-page="create"><span class="quick-action-icon">${icon('plus',18)}</span><span><b>Analyse a new request</b><small>Start with a pasted client message</small></span>${icon('chevron',15)}</button><button class="quick-action" data-action="navigate" data-page="proposals"><span class="quick-action-icon">${icon('inbox',18)}</span><span><b>Review proposals</b><small>${proposals.length} waiting for a decision</small></span>${icon('chevron',15)}</button><button class="quick-action" data-action="navigate" data-page="insights"><span class="quick-action-icon">${icon('chart',18)}</span><span><b>View project insights</b><small>See where requirements are missing</small></span>${icon('chevron',15)}</button></div><div class="divider"></div><div class="activity-list"><div class="activity-item"><span class="activity-mark">${icon('shield',14)}</span><p><b>Evidence first.</b> Every confirmed or unclear point links back to the client's exact wording.<time>BriefReady principle</time></p></div><div class="activity-item"><span class="activity-mark">${icon('message',14)}</span><p><b>No silent assumptions.</b> Missing details stay visible until someone confirms them.<time>BriefReady principle</time></p></div></div></aside></div>`;}
function renderWorkflowCard(){return `<aside class="panel workflow-card"><span class="eyebrow">THE BRIEFREADY FLOW</span><h3 style="font:500 22px var(--serif);margin:5px 0 0">From request to ready.</h3><div class="workflow-steps"><div class="workflow-step"><span class="step-number">01</span><div><b>Paste the request</b><p>Use the original client chat or email. No lengthy form to fill.</p></div></div><div class="workflow-step"><span class="step-number">02</span><div><b>Analyse the details</b><p>Identify specific information, vague wording and unanswered decisions.</p></div></div><div class="workflow-step"><span class="step-number">03</span><div><b>Review and edit</b><p>Verify quotes, refine the brief and confirm deliverables.</p></div></div><div class="workflow-step"><span class="step-number">04</span><div><b>Publish with clarity</b><p>Share prioritised questions and a usable project brief.</p></div></div></div><div class="analyse-note">${icon('shield',16)}<p>Quotes are checked against the pasted text. If evidence cannot be found, it is not presented as confirmed.</p></div></aside>`;}
const sampleRequest=`We need a modern website for our design studio. It should include a home page, about page, portfolio gallery and contact form. Please build it in React and make it responsive. We can provide all the content and images. Need it within 3 weeks. Budget is ₹35,000. It should be easy to update.`;
function renderCreatePage(){const result=appState.analysis;return `<div class="create-brandbar">${appLogo()}<div class="create-brand-context"><span class="eyebrow">RECRUITER WORKSPACE</span><b>Create a brief</b><span>Turn the original request into a clear, evidence-backed brief.</span></div><span class="create-brand-step">01 <i></i> 02 <i></i> 03</span></div>
 ${heading('CREATE · REQUEST ANALYSIS','Turn a client message into a clear brief.','Paste the original request. BriefReady separates what is stated from what still needs a decision.')}
 <div class="create-layout"><section class="panel compose-panel"><div class="panel-head"><div><span class="eyebrow">STEP 01 · ORIGINAL REQUEST</span><h2>What did the client say?</h2><p>Paste one message from a chat, email or project enquiry.</p></div><span class="pill pill-neutral">${icon('clipboard',12)} Source text</span></div><div class="field"><label for="request-input">CLIENT REQUEST</label><textarea class="request-textarea" id="request-input" placeholder="Paste the client's original message here…">${esc(appState.createText)}</textarea><span class="hint">Keep the original wording intact. Do not pre-fill missing details yourself.</span></div><div class="sample-row"><span>Need an example to explore the workflow?</span><button class="text-button" data-action="load-sample-request">Load sample request ${icon('arrow',12)}</button></div><button class="btn btn-primary btn-lg btn-block" data-action="analyse-request">${icon('spark',17)} Analyse request ${icon('arrow',15)}</button><div class="analyse-note">${icon('info',16)}<p>Gemini analyses the request on the server and returns a factual summary, missing details and clarification questions. Original wording is kept for evidence checks.</p></div></section>${renderWorkflowCard()}</div>
 ${result?renderAnalysisResults(result):''}`;}
function renderAnalysisResults(result){const groups=getEvidenceGroups(result);const counts=result.counts;const confirmed=result.items.filter(i=>i.label==='Confirmed'&&['feature','tech'].includes(i.category));if(!appState.briefText)appState.briefText=makeBrief(result.text,result);if(!appState.questions.length)appState.questions=result.questions.map(q=>q.text);if(!appState.checklist.length)appState.checklist=confirmed.map(i=>({text:i.point,done:true}));return `<div class="analysis-wrap"><div class="analysis-banner"><div><span class="eyebrow">STEP 02 · ANALYSIS COMPLETE</span><h3>${esc(result.title)}</h3><p>${esc(result.summary)}</p></div><div class="analysis-score"><strong>${result.clarity}%</strong><span>Clarity score</span></div></div>
 <div class="analysis-columns"><section class="panel original-panel"><div class="panel-head"><div><span class="eyebrow">SOURCE MATERIAL</span><h3>Original request</h3></div><span class="pill pill-neutral">Exact wording</span></div><div class="original-copy">${highlightSource(result.text,result.items)}</div><div class="legend"><span><i class="lg-confirmed"></i> Confirmed wording</span><span><i class="lg-unclear"></i> Unclear wording</span><span><i class="lg-missing"></i> Missing details</span></div></section><section class="panel evidence-panel"><div class="panel-head"><div><span class="eyebrow">STEP 03 · EVIDENCE REVIEW</span><h3>What we found</h3></div></div><div class="evidence-counts"><span class="pill pill-green">${counts.Confirmed} Confirmed</span><span class="pill pill-gold">${counts.Unclear} Unclear</span><span class="pill pill-red">${counts.Missing} Missing</span></div>${groups.map(g=>`<div class="evidence-group-title">${g.label} · ${g.items.length}</div><div class="evidence-list">${g.items.length?g.items.map(it=>`<article class="evidence-item"><div class="evidence-item-top">${badgeFor(it.label)}<b>${esc(it.point)}</b></div>${it.quote?`<blockquote>“${esc(it.quote)}”</blockquote>`:`<div class="evidence-help">No supporting wording in the original request.</div>`}</article>`).join(''):`<span class="muted small">No ${g.label.toLowerCase()} points found.</span>`}</div>`).join('')}</section></div>
 <div class="editors-grid"><section class="panel editor-panel"><div class="panel-head"><div><span class="eyebrow">STEP 04 · EDITABLE DOCUMENT</span><h3>Project brief</h3><p>Adjust the wording before sharing it with freelancers.</p></div><button class="btn btn-secondary btn-sm" data-action="copy-brief">${icon('copy',13)} Copy</button></div><div class="field"><textarea class="brief-editor" id="brief-editor">${esc(appState.briefText)}</textarea></div></section><section class="panel editor-panel"><div class="panel-head"><div><span class="eyebrow">DELIVERABLES</span><h3>Checklist</h3><p>Confirm what is actually included.</p></div></div><div class="checklist">${appState.checklist.map((c,i)=>`<label class="check-row"><input type="checkbox" data-check-index="${i}" ${c.done?'checked':''}><span>${esc(c.text)}</span></label>`).join('')||'<span class="muted small">No confirmed deliverables yet. Add them after reviewing the source.</span>'}</div><div class="divider"></div><div class="field"><label>QUESTIONS FOR THE CLIENT</label><div class="question-list">${appState.questions.map((q,i)=>`<div class="question-item"><span class="priority">${i+1}</span><textarea data-question-index="${i}" rows="2">${esc(q)}</textarea></div>`).join('')||'<span class="muted small">No open questions detected.</span>'}</div></div></section></div>
 <div class="publish-row"><p><b>Ready to share?</b><br/>The original message, verified evidence and unanswered questions stay attached to this brief.</p><button class="btn btn-primary" data-action="publish-brief">Publish project brief ${icon('arrow',15)}</button></div></div>`;}
function renderProjectsPage(){const list=data.briefs.filter(b=>b.owner==='recruiter'||!b.sample).sort((a,b)=>b.createdAt-a.createdAt);return `${heading('PROJECTS · YOUR WORK','Projects, with the context intact.','Every published brief keeps the source request, evidence, checklist and client questions together.',`<button class="btn btn-primary" data-action="navigate" data-page="create">${icon('plus',15)} Create brief</button>`)}${list.length?`<div class="request-grid">${list.map(renderBriefCard).join('')}</div>`:`<section class="panel"><div class="empty-state"><div class="empty-icon">${icon('file',22)}</div><h3>No published projects</h3><p>Create a brief and publish it to start receiving clear, considered proposals.</p><button class="btn btn-primary" data-action="navigate" data-page="create">Create your first brief</button></div></section>`}`;}
function renderProposalCard(p){const b=getBrief(p.briefId);return `<article class="proposal-card"><div class="proposal-card-head"><div class="proposal-person">${avatar(p.freelancerName,'sm')}<div><b>${esc(p.freelancerName)}</b><span>${(p.freelancerSkills||[]).map(esc).join(' · ')||'Freelancer'} · ${timeAgo(p.createdAt)}</span></div></div>${statusPill(p.status)}</div><p>${esc(p.message)}</p>${p.questions?.length?`<div class="muted small" style="margin-bottom:10px"><b style="color:var(--ink)">Questions raised</b><br/>${p.questions.map((q,i)=>`${i+1}. ${esc(q)}`).join('<br/>')}</div>`:''}<div class="status-line"><span>${icon('file',12)}</span>${esc(b?.title||'Project brief')}</div>${p.status==='pending'?`<div class="divider" style="margin:12px 0"></div><div class="proposal-actions"><button class="btn btn-primary btn-sm" data-action="accept-proposal" data-id="${esc(p.id)}">${icon('check',13)} Accept proposal</button><button class="btn btn-danger btn-sm" data-action="decline-proposal" data-id="${esc(p.id)}">Decline</button><button class="btn btn-secondary btn-sm" data-action="open-brief" data-id="${esc(p.briefId)}">View brief</button></div>`:''}</article>`;}
function renderProposalsPage(){const proposals=[...data.proposals].sort((a,b)=>b.createdAt-a.createdAt);const pending=proposals.filter(p=>p.status==='pending').length;return `${heading('INCOMING · RESPONSES','Meet the people behind the proposals.','Review each freelancer’s approach and questions against the same verified brief.',`<span class="pill pill-gold">${pending} awaiting review</span>`)}${proposals.length?`<div style="max-width:900px">${proposals.map(renderProposalCard).join('')}</div>`:`<section class="panel"><div class="empty-state"><div class="empty-icon">${icon('inbox',22)}</div><h3>No proposals yet</h3><p>When freelancers respond to your published briefs, their proposals will appear here.</p><button class="btn btn-secondary" data-action="navigate" data-page="projects">View projects</button></div></section>`}`;}
function renderInsightsPage(){const published=data.briefs.filter(b=>b.owner==='recruiter'||!b.sample);const allItems=published.flatMap(b=>b.result.items);const totals={Confirmed:allItems.filter(x=>x.label==='Confirmed').length,Unclear:allItems.filter(x=>x.label==='Unclear').length,Missing:allItems.filter(x=>x.label==='Missing').length};const max=Math.max(1,...Object.values(totals));return `${heading('INSIGHTS · PROJECT HEALTH','See where clarity is missing.','A small view of what your project requests tend to include — and what they often leave unanswered.')}
 <div class="metric-grid"><div class="metric-card"><div class="metric-top"><span>Requests analysed</span><span class="metric-icon">${icon('file',16)}</span></div><div class="metric-value">${published.length}</div><div class="metric-foot">Across your workspace</div></div><div class="metric-card"><div class="metric-top"><span>Confirmed details</span><span class="metric-icon">${icon('check',16)}</span></div><div class="metric-value">${totals.Confirmed}</div><div class="metric-foot">Quote-backed facts</div></div><div class="metric-card"><div class="metric-top"><span>Open decisions</span><span class="metric-icon">${icon('message',16)}</span></div><div class="metric-value">${totals.Unclear+totals.Missing}</div><div class="metric-foot">Questions to resolve</div></div><div class="metric-card"><div class="metric-top"><span>Published proposals</span><span class="metric-icon">${icon('inbox',16)}</span></div><div class="metric-value">${data.proposals.length}</div><div class="metric-foot">Freelancer responses</div></div></div>
 <div class="insights-grid"><section class="panel panel-pad"><div class="panel-head"><div><span class="eyebrow">EVIDENCE MIX</span><h2>What requests include</h2><p>All points detected across your project briefs.</p></div></div>${[['Confirmed',totals.Confirmed,'#286b57'],['Unclear',totals.Unclear,'#c08b45'],['Missing',totals.Missing,'#ba6a58']].map(([label,val])=>`<div class="trend-row"><div class="trend-label"><span>${label}</span><b>${val}</b></div><div class="trend-track ${label==='Unclear'?'gold':''}"><span style="width:${val/max*100}%"></span></div></div>`).join('')}</section><section class="panel panel-pad"><div class="panel-head"><div><span class="eyebrow">MOST COMMON GAPS</span><h2>Questions to ask earlier</h2><p>Patterns from missing decisions in your briefs.</p></div></div>${['Exact deadline','Budget range','Definition of done','Hosting and domain','Content owner (text, images, logo)'].map((x,i)=>`<div class="brief-row"><span class="priority">${i+1}</span><div class="brief-row-main"><b>${x}</b><span>Common scope decision</span></div><span class="muted small">Ask early</span></div>`).join('')}</section></div>`;}
function renderDiscoverPage(){let list=[...data.briefs].filter(b=>b.status!=='completed');if(appState.query){const q=appState.query.toLowerCase();list=list.filter(b=>[b.title,b.summary,b.ownerName,...(b.tags||[])].join(' ').toLowerCase().includes(q));}list.sort((a,b)=>appState.sort==='clearest'?getClarity(b.result)-getClarity(a.result):b.createdAt-a.createdAt);return `${heading('DISCOVER · WORK THAT STARTS WITH CLARITY','Know what you’re signing up for.','Explore opportunities where the original request, confirmed details and open questions are visible before you apply.')}
 <div class="welcome-strip" style="margin-bottom:19px"><div class="welcome-strip-copy"><span class="eyebrow">BETTER PROJECT FIT, FROM DAY ONE</span><h2>Less guessing. Better work.</h2><p>Review the evidence, understand the gaps and ask useful questions before you commit.</p></div><span style="font:italic 24px var(--serif);color:#d6b77d;position:relative;z-index:1">Clarity is a skill.</span></div>
 <div class="toolbar"><label class="searchbar">${icon('search',16)}<input id="discover-search" value="${esc(appState.query)}" placeholder="Search briefs, skills or keywords…" aria-label="Search briefs"></label><span class="toolbar-spacer"></span><select class="filter-select" id="discover-sort"><option value="newest" ${appState.sort==='newest'?'selected':''}>Newest first</option><option value="clearest" ${appState.sort==='clearest'?'selected':''}>Clearest first</option></select><span class="muted small">${list.length} briefs</span></div>
 ${list.length?`<div class="request-grid">${list.map(renderBriefCard).join('')}</div>`:`<section class="panel"><div class="empty-state"><div class="empty-icon">${icon('search',22)}</div><h3>No matching briefs</h3><p>Try a different keyword or clear your search.</p><button class="btn btn-secondary btn-sm" data-action="clear-search">Clear search</button></div></section>`}`;}
function renderSavedPage(){const list=data.briefs.filter(b=>data.saved.includes(b.id));return `${heading('SHORTLIST · YOUR SAVED WORK','Keep the right opportunities close.','A shortlist of briefs you want to come back to.')}${list.length?`<div class="request-grid">${list.map(renderBriefCard).join('')}</div>`:`<section class="panel"><div class="empty-state"><div class="empty-icon">${icon('bookmark',22)}</div><h3>Your shortlist is empty</h3><p>Save a brief from Discover to keep it here while you compare opportunities.</p><button class="btn btn-primary" data-action="navigate" data-page="discover">Explore briefs</button></div></section>`}`;}
function renderMyProposalsPage(){const list=data.proposals.filter(p=>p.freelancerName===currentName());return `${heading('APPLICATIONS · YOUR ACTIVITY','Your proposals, all in one place.','Track the responses you have sent and the questions attached to each project.')}${list.length?`<div style="display:grid;gap:12px;max-width:850px">${list.map(p=>`<section class="panel panel-pad"><div class="proposal-card-head"><div class="proposal-person">${avatar(p.freelancerName)}<div><b>${esc(getBrief(p.briefId)?.title||'Project brief')}</b><span>Submitted ${timeAgo(p.createdAt)}</span></div></div>${statusPill(p.status)}</div><p class="muted small" style="white-space:pre-wrap;margin:14px 0">${esc(p.message)}</p><button class="text-button" data-action="open-brief" data-id="${esc(p.briefId)}">Open original brief ${icon('arrow',12)}</button></section>`).join('')}</div>`:`<section class="panel"><div class="empty-state"><div class="empty-icon">${icon('send',22)}</div><h3>No proposals sent yet</h3><p>When you find a project that fits, review its brief and send a proposal with the questions you need answered.</p><button class="btn btn-primary" data-action="navigate" data-page="discover">Discover opportunities</button></div></section>`}`;}
function renderProfilePage(){const p=data.profile;return `${heading('PROFILE · YOUR PROFESSIONAL INTRODUCTION','Show clients how you work.','Keep your profile specific. Your skills and the way you think should do the talking.')}
 <div class="profile-layout"><section class="panel" style="overflow:hidden"><div class="profile-cover"><div class="profile-avatar-wrap">${avatar(currentName(),'lg')}</div></div><form id="profile-form" class="profile-form"><div style="display:flex;justify-content:space-between;gap:10px;align-items:center"><div><span class="eyebrow">PUBLIC FREELANCER PROFILE</span><h2 style="font:500 23px var(--serif);margin:3px 0">Your introduction</h2></div><span class="pill pill-green">Demo profile</span></div><div class="field"><label for="profile-name">Display name</label><input id="profile-name" name="name" value="${esc(p.name||currentName())}" required></div><div class="field"><label for="profile-bio">Short bio</label><textarea id="profile-bio" name="bio" rows="4">${esc(p.bio||'')}</textarea></div><div class="field"><label for="profile-skills">Skills · separated by commas</label><input id="profile-skills" name="skills" value="${esc((p.skills||[]).join(', '))}"></div><div style="display:flex;justify-content:space-between;align-items:center;gap:10px"><span class="muted small">Visible to recruiters when they review your proposal.</span><button class="btn btn-primary" type="submit">Save profile ${icon('check',14)}</button></div></form></section>
 <aside class="panel profile-side"><div class="metric-icon">${icon('file',18)}</div><span class="eyebrow" style="display:block;margin-top:15px">YOUR ACTIVITY</span><h3>${data.proposals.filter(x=>x.freelancerName===currentName()).length} proposals sent</h3><p>Every proposal stays attached to the brief you reviewed, including the questions you raised before committing.</p><div class="divider"></div><b class="small">Your skills</b><div class="skill-chips">${(p.skills||[]).map(s=>`<span class="skill-tag">${esc(s)}</span>`).join('')||'<span class="muted small">Add your skills to get started.</span>'}</div></aside></div>`;}
function renderTrendsPage(){const list=data.briefs;const tags={};const gaps={};list.forEach(b=>{(b.result.features||[]).forEach(x=>tags[x]=(tags[x]||0)+1);b.result.items.filter(i=>i.label==='Missing').forEach(x=>gaps[x.point]=(gaps[x.point]||0)+1);});const topTags=Object.entries(tags).sort((a,b)=>b[1]-a[1]).slice(0,6);const topGaps=Object.entries(gaps).sort((a,b)=>b[1]-a[1]).slice(0,6);const max=Math.max(1,...topTags.map(x=>x[1]),...topGaps.map(x=>x[1]));return `${heading('MARKET TRENDS · VERIFIED DEMAND','Spot the shape of the work.','A lightweight view of skills and scope decisions mentioned in the demo briefs. Counts are based only on detected, confirmed details.')}
 <div class="metric-grid"><div class="metric-card"><div class="metric-top"><span>Sample briefs</span><span class="metric-icon">${icon('file',16)}</span></div><div class="metric-value">${list.length}</div><div class="metric-foot">Available in this demo</div></div><div class="metric-card"><div class="metric-top"><span>Skills detected</span><span class="metric-icon">${icon('spark',16)}</span></div><div class="metric-value">${Object.keys(tags).length}</div><div class="metric-foot">Across verified requests</div></div><div class="metric-card"><div class="metric-top"><span>Open scope gaps</span><span class="metric-icon">${icon('message',16)}</span></div><div class="metric-value">${Object.values(gaps).reduce((a,b)=>a+b,0)}</div><div class="metric-foot">Decisions still to clarify</div></div><div class="metric-card"><div class="metric-top"><span>Saved by you</span><span class="metric-icon">${icon('bookmark',16)}</span></div><div class="metric-value">${data.saved.length}</div><div class="metric-foot">Your personal shortlist</div></div></div>
 <div class="insights-grid"><section class="panel panel-pad"><div class="panel-head"><div><span class="eyebrow">SKILL SIGNALS</span><h2>Frequently requested</h2><p>Skills referenced directly in client text.</p></div></div>${topTags.length?topTags.map(([label,n])=>`<div class="trend-row"><div class="trend-label"><span>${esc(label)}</span><b>${n}</b></div><div class="trend-track"><span style="width:${n/max*100}%"></span></div></div>`).join(''):'<p class="muted small">No skill signals yet.</p>'}</section><section class="panel panel-pad"><div class="panel-head"><div><span class="eyebrow">SCOPE SIGNALS</span><h2>Common unanswered details</h2><p>Questions that come up across briefs.</p></div></div>${topGaps.length?topGaps.map(([label,n])=>`<div class="trend-row"><div class="trend-label"><span>${esc(label)}</span><b>${n}</b></div><div class="trend-track gold"><span style="width:${n/max*100}%"></span></div></div>`).join(''):'<p class="muted small">No missing details detected.</p>'}</section></div>`;}
function renderDetailPage(){const b=getBrief(appState.detailId);if(!b)return `<div class="empty-state"><div class="empty-icon">${icon('file',22)}</div><h3>Brief not found</h3><p>This item may have been removed from the local demo data.</p><button class="btn btn-secondary" data-action="navigate" data-page="${appState.workspace==='recruiter'?'projects':'discover'}">Back to workspace</button></div>`;const r=b.result;const score=getClarity(r);const mine=data.proposals.find(p=>p.briefId===b.id&&p.freelancerName===currentName());const comments=getComments(b.id);const proposalQs=r.questions.slice(0,4).map(q=>q.text).join('\n');const proposalText=proposalDraft(r,data.profile);const isRecruiter=appState.workspace==='recruiter';const proposalList=getProposals(b.id).sort((a,c)=>c.createdAt-a.createdAt);
 return `<div class="detail-topline"><button class="back-link" data-action="navigate" data-page="${isRecruiter?'projects':'discover'}">${icon('arrow',13)} Back to ${isRecruiter?'my projects':'discover'}</button><div style="display:flex;gap:7px;align-items:center">${statusPill(b.status)}<span class="pill pill-neutral">${score}% clarity</span></div></div>
 <div class="detail-layout"><div class="detail-main"><section class="panel detail-hero"><div class="detail-owner">${avatar(b.ownerName||'Client')}<div><b>${esc(b.ownerName||'Client')}</b><span>${b.sample?'BriefReady sample request':'Published project brief'} · ${dateLabel(b.createdAt)}</span></div></div><h2>${esc(b.title||r.title)}</h2><p>${esc(b.summary||r.summary)}</p><div class="detail-meta"><span class="pill pill-green">${r.counts.Confirmed} confirmed</span><span class="pill pill-gold">${r.counts.Unclear} unclear</span><span class="pill pill-red">${r.counts.Missing} missing</span>${(b.tags||[]).map(t=>`<span class="skill-tag">${esc(t)}</span>`).join('')}</div></section>
 <section class="panel detail-doc"><div class="panel-head"><div><span class="eyebrow">SOURCE MATERIAL</span><h3>Original client request</h3><p>Highlighted phrases are linked to the analysis.</p></div><span class="pill pill-neutral">Exact wording</span></div><div class="original-copy">${highlightSource(r.text,r.items)}</div><div class="legend"><span><i class="lg-confirmed"></i> Confirmed</span><span><i class="lg-unclear"></i> Unclear</span></div></section>
 <section class="panel detail-doc"><div class="panel-head"><div><span class="eyebrow">VERIFIED ANALYSIS</span><h3>Scope at a glance</h3></div><span class="pill pill-neutral">${score}% clarity</span></div>${getEvidenceGroups(r).map(g=>`<div class="evidence-group-title">${g.label} · ${g.items.length}</div><div class="evidence-list">${g.items.length?g.items.map(it=>`<article class="evidence-item"><div class="evidence-item-top">${badgeFor(it.label)}<b>${esc(it.point)}</b></div>${it.quote?`<blockquote>“${esc(it.quote)}”</blockquote>`:`<div class="evidence-help">No supporting wording in the original request.</div>`}</article>`).join(''):'<span class="muted small">Nothing in this category.</span>'}</div>`).join('')}</section>
 <section class="panel detail-doc"><div class="panel-head"><div><span class="eyebrow">PROJECT DOCUMENT</span><h3>Editable brief</h3></div><button class="btn btn-secondary btn-sm" data-action="copy-text" data-copy="brief" data-id="${esc(b.id)}">${icon('copy',13)} Copy brief</button></div><pre>${esc(b.brief||makeBrief(r.text,r))}</pre>${b.checklist?.length?`<div class="divider"></div><b class="small">Deliverables checklist</b><div class="checklist" style="margin-top:10px">${b.checklist.map(c=>`<label class="check-row"><input type="checkbox" ${c.done?'checked':''} disabled><span>${esc(c.text)}</span></label>`).join('')}</div>`:''}</section>
 ${isRecruiter?`<section class="panel detail-doc"><div class="panel-head"><div><span class="eyebrow">FREELANCER RESPONSES</span><h3>Proposals for this brief</h3><p>Review each approach against the same scope.</p></div><span class="pill pill-neutral">${proposalList.length} response(s)</span></div>${proposalList.length?proposalList.map(renderProposalCard).join(''):`<div class="empty-state" style="padding:22px 12px"><div class="empty-icon">${icon('inbox',20)}</div><h3>Waiting for responses</h3><p>Freelancer proposals will appear here when they apply.</p></div>`}</section>`:''}
 <section class="panel comment-panel"><div class="panel-head"><div><span class="eyebrow">DISCUSSION</span><h3>Project comments</h3></div><span class="pill pill-neutral">${comments.length}</span></div><div class="comment-list">${comments.length?comments.map(c=>`<div class="comment-row">${avatar(c.userName,'sm')}<div><b>${esc(c.userName)}</b><p>${esc(c.body)}</p></div></div>`).join(''):'<p class="muted small">No comments yet. Start the conversation.</p>'}</div><form id="comment-form" class="comment-form"><input name="comment" placeholder="Ask a question or leave a note…" required maxlength="400"><button type="submit" aria-label="Post comment">${icon('send',15)}</button></form></section></div>
 <aside class="detail-aside"><div class="detail-side-sticky">${isRecruiter?`<section class="panel apply-panel"><span class="eyebrow">PROJECT CONTROL</span><h3>Keep scope visible.</h3><p>Your project is shared with freelancers. Use the proposal list to choose who moves forward.</p><div class="divider"></div><div class="field"><label>PROJECT STATUS</label><select id="brief-status" class="input"><option value="open" ${b.status==='open'?'selected':''}>Open for proposals</option><option value="in_progress" ${b.status==='in_progress'?'selected':''}>In progress</option><option value="completed" ${b.status==='completed'?'selected':''}>Completed</option></select></div><button class="btn btn-primary btn-block" style="margin-top:13px" data-action="save-brief-status" data-id="${esc(b.id)}">Update status</button><div class="divider"></div><div class="status-line">${icon('users',14)} ${proposalList.length} freelancer response(s)</div><div class="status-line" style="margin-top:8px">${icon('clock',14)} Published ${dateLabel(b.createdAt)}</div></section>`:
 `<section class="panel apply-panel"><span class="eyebrow">YOUR NEXT STEP</span><h3>${mine?'Proposal submitted':'Interested in this project?'}</h3>${mine?`<p>Your proposal is linked to this verified brief. The recruiter can review your approach and questions.</p>${statusPill(mine.status)}<div class="divider"></div><b class="small">Your proposal</b><p style="white-space:pre-wrap">${esc(mine.message)}</p>`:`<p>Raise the right questions before you commit. Your draft uses confirmed details only.</p><form id="proposal-form"><div class="field"><label for="proposal-questions">QUESTIONS FOR THE CLIENT</label><textarea id="proposal-questions" name="questions" rows="6">${esc(proposalQs)}</textarea></div><div class="field" style="margin-top:13px"><label for="proposal-message">YOUR PROPOSAL</label><textarea class="proposal-textarea" id="proposal-message" name="message" rows="8">${esc(proposalText)}</textarea></div><button class="btn btn-primary btn-block" type="submit" style="margin-top:13px">Send proposal ${icon('send',14)}</button></form>`}</section>`}</div></aside></div>`;}

function resetViewportScroll(){
  // Views share one document, so explicitly reset the document scroll on major transitions.
  window.scrollTo(0,0);
  document.documentElement.scrollTop=0;
  document.body.scrollTop=0;
  requestAnimationFrame(()=>{window.scrollTo(0,0);document.documentElement.scrollTop=0;document.body.scrollTop=0;});
}
function navigate(page){appState.page=page;appState.detailId=null;appState.mobileNav=false;render();resetViewportScroll();}
function switchWorkspace(){appState.workspace=appState.workspace==='recruiter'?'freelancer':'recruiter';if(appState.user){appState.user.role=appState.workspace;if(!appState.user.custom)appState.user.name=appState.workspace==='recruiter'?'Meera Shah':'Sam Patel';}appState.page=appState.workspace==='recruiter'?'overview':'discover';appState.detailId=null;render();resetViewportScroll();toast(`Switched to ${appState.workspace} workspace.`);}
function signIn(role,name,email,custom=false){window.briefReadySetRingMode?.('workspace');appState.workspace=role;appState.user={name,role,email,custom};appState.page=role==='recruiter'?'overview':'discover';appState.analysis=null;appState.detailId=null;render();resetViewportScroll();toast(`Welcome to BriefReady, ${name.split(' ')[0]}.`);}
function publishBrief(){const r=appState.analysis;if(!r){toast('Analyse a request before publishing.','error');return;}const id=`br-${Date.now()}`;const title=r.title.slice(0,58)||'New project brief';const brief={id,owner:'recruiter',ownerName:currentName(),title,summary:r.summary,createdAt:Date.now(),status:'open',sample:false,result:r,brief:appState.briefText||makeBrief(r.text,r),checklist:appState.checklist.map(c=>({...c})),questions:appState.questions.filter(Boolean),tags:r.features.slice(0,4),budget:r.items.find(i=>i.point==='Budget'&&i.label==='Confirmed')?.quote||'To be discussed'};data.briefs.unshift(brief);saveData();appState.detailId=id;appState.page='detail';appState.analysis=null;appState.createText='';appState.briefText='';appState.questions=[];appState.checklist=[];render();toast('Your brief is live in the shared freelancer feed.');}
function updateProposalStatus(id,status){const p=data.proposals.find(x=>x.id===id);if(!p)return;p.status=status;if(status==='accepted'){const b=getBrief(p.briefId);if(b)b.status='in_progress';}saveData();render();toast(status==='accepted'?'Proposal accepted. Project marked in progress.':'Proposal declined.');}
function saveStatus(id){const b=getBrief(id);const sel=$('#brief-status');if(!b||!sel)return;b.status=sel.value;saveData();render();toast('Project status updated.');}
function toggleSave(id){data.saved=data.saved.includes(id)?data.saved.filter(x=>x!==id):[...data.saved,id];saveData();render();toast(data.saved.includes(id)?'Brief saved to your shortlist.':'Brief removed from your shortlist.');}
function showModal(title,body,actionLabel,action){appState.modal={title,body,actionLabel,action};render();}
function resetDemo(){localStorage.removeItem(STORE_KEY);data=defaultData();appState={...appState,user:null,page:'overview',workspace:'recruiter',mobileNav:false,createText:'',analysis:null,briefText:'',questions:[],checklist:[],query:'',sort:'newest',detailId:null,authMode:'welcome',selectedRole:'recruiter',modal:null,profileDraft:null};render();toast('Demo data reset to the original sample.');}

// Browser-history routing for the single-shell demo. Each visible view gets its own
// history entry, so Back/Forward works naturally without losing the local demo session.
let briefReadyLastRouteKey = null;
let briefReadyRestoringHistory = false;
function briefReadyRouteSnapshot(){
  return {
    user: appState.user ? {...appState.user} : null,
    page: appState.page,
    workspace: appState.workspace,
    authMode: appState.authMode,
    detailId: appState.detailId,
    scrollY: window.scrollY || document.documentElement.scrollTop || 0
  };
}
function briefReadyRouteKey(route){
  return JSON.stringify([!!route.user, route.user?.id || route.user?.email || '', route.workspace, route.page, route.detailId, route.authMode]);
}
function briefReadyRouteUrl(route){
  if(!route.user) return route.authMode && route.authMode !== 'welcome' ? `#/account/${route.authMode}` : '#/home';
  return `#/${route.workspace}/${route.page}${route.detailId ? `/${encodeURIComponent(route.detailId)}` : ''}`;
}
function briefReadySyncHistory(){
  const route = briefReadyRouteSnapshot();
  const key = briefReadyRouteKey(route);
  if(briefReadyRestoringHistory) {
    briefReadyLastRouteKey = key;
    return;
  }
  const state = {...(history.state || {}), briefReadyRoute: route};
  if(briefReadyLastRouteKey === null) {
    history.replaceState(state, '', briefReadyRouteUrl(route));
  } else if(key !== briefReadyLastRouteKey) {
    history.pushState(state, '', briefReadyRouteUrl(route));
  } else {
    history.replaceState(state, '', briefReadyRouteUrl(route));
  }
  briefReadyLastRouteKey = key;
}
window.addEventListener('popstate', event => {
  const route = event.state?.briefReadyRoute;
  if(!route) {
    // If the user navigates to a history entry from before BriefReady routing,
    // return to the public landing view rather than leaving the app in a stale state.
    appState.user = null;
    appState.authMode = 'welcome';
    appState.page = 'overview';
    appState.workspace = 'recruiter';
    appState.detailId = null;
    briefReadyRestoringHistory = true;
    render();
    briefReadyRestoringHistory = false;
    resetViewportScroll();
    return;
  }
  appState.user = route.user ? {...route.user} : null;
  appState.workspace = route.workspace || route.user?.role || 'recruiter';
  appState.page = route.page || (appState.workspace === 'recruiter' ? 'overview' : 'discover');
  appState.authMode = route.authMode || 'welcome';
  appState.detailId = route.detailId || null;
  appState.modal = null;
  briefReadyRestoringHistory = true;
  render();
  briefReadyRestoringHistory = false;
  briefReadyLastRouteKey = briefReadyRouteKey(route);
  requestAnimationFrame(() => {
    window.scrollTo(0, Number(route.scrollY) || 0);
    document.documentElement.scrollTop = Number(route.scrollY) || 0;
    document.body.scrollTop = Number(route.scrollY) || 0;
  });
});
window.addEventListener('scroll', () => {
  if(!briefReadyLastRouteKey || briefReadyRestoringHistory || !history.state?.briefReadyRoute) return;
  const route = {...history.state.briefReadyRoute, scrollY: window.scrollY || document.documentElement.scrollTop || 0};
  history.replaceState({...history.state, briefReadyRoute: route}, '', location.href);
}, {passive:true});

function render(){briefReadySyncHistory();const root=$('#app');if(!appState.user){window.briefReadySetRingMode?.('landing');root.innerHTML=appState.authMode==='welcome'?renderLanding():renderAuth();}else{window.briefReadySetRingMode?.('workspace');root.innerHTML=renderApp();}window.briefReadyApplyTheme?.(window.briefReadyActiveTheme || 'burgundy');if(appState.modal){const m=appState.modal;root.insertAdjacentHTML('beforeend',`<div class="modal-backdrop" data-action="dismiss-modal"><section class="modal" role="dialog" aria-modal="true"><h3>${esc(m.title)}</h3><p>${esc(m.body)}</p><div class="modal-actions"><button class="btn btn-secondary btn-sm" data-action="dismiss-modal">Cancel</button><button class="btn btn-primary btn-sm" data-action="confirm-modal">${esc(m.actionLabel||'Continue')}</button></div></section></div>`);}}

/* Event delegation — no inline handlers and no external integrations. */
document.addEventListener('click',event=>{
 const target=event.target.closest('[data-action]');if(!target)return;const action=target.dataset.action;const id=target.dataset.id;
 switch(action){
  case'go-home':{event.preventDefault();window.briefReadySetRingMode?.('landing');const hadAuth=!!appState.user?.custom;appState.user=null;appState.authMode='welcome';appState.modal=null;render();resetViewportScroll();if(hadAuth)void window.briefReadyBackend?.auth.signOut();break;}
  case'show-auth':event.preventDefault();appState.authMode='signin';render();break;
  case'show-signup':event.preventDefault();appState.authMode='signup';render();break;
  case'back-auth':appState.authMode='signin';render();break;
  case'demo-login':{const role=target.dataset.role;signIn(role,role==='recruiter'?'Meera Shah':'Sam Patel',role==='recruiter'?'meera@briefready.demo':'sam@briefready.demo');break;}
  case'demo-view-brief':{signIn('recruiter','Meera Shah','meera@briefready.demo');appState.createText=sampleRequest;appState.analysis=null;appState.detailId=null;appState.page='create';render();resetViewportScroll();break;}
  case'choose-role':appState.selectedRole=target.dataset.role;$$('.role-option').forEach(el=>el.classList.toggle('selected',el.dataset.role===appState.selectedRole));break;
  case'logout':{window.briefReadySetRingMode?.('landing');const hadAuth=!!appState.user?.custom;appState.user=null;appState.authMode='welcome';appState.modal=null;render();resetViewportScroll();if(hadAuth)void window.briefReadyBackend?.auth.signOut();toast('You have signed out of BriefReady.');break;}
  case'toggle-mobile-nav':appState.mobileNav=!appState.mobileNav;render();break;
  case'switch-workspace':switchWorkspace();break;
  case'navigate':navigate(target.dataset.page);break;
  case'load-sample-request':appState.createText=sampleRequest;appState.analysis=null;appState.detailFields=null;appState.briefText='';appState.questions=[];appState.checklist=[];render();toast('Sample client request loaded.');break;
  case'analyse-request':{const textarea=$('#request-input');appState.createText=textarea?.value||appState.createText;if(appState.createText.trim().length<20){toast('Paste a little more of the client request first.','error');return;}const analyseButton=target;analyseButton.disabled=true;analyseButton.dataset.originalText=analyseButton.innerHTML;analyseButton.innerHTML=`${icon('spark',15)} Waiting for Gemini…`;toast('Gemini is analysing the request. This can take a few seconds.');void (async()=>{const result=analyseRequest(appState.createText);if(window.briefReadyBackend?.configured){try{const ai=await window.briefReadyBackend.analyseRequest(appState.createText);result.aiReview=ai;if(ai.summary)result.summary=ai.summary;const aiQuestions=(ai.clarifyingQuestions||[]).filter(q=>!result.questions.some(existing=>norm(existing.text)===norm(q)));result.questions=[...result.questions,...aiQuestions.map(text=>({priority:8,text,about:'AI review'}))];}catch(error){result.aiError=error.message;toast(`Gemini is not ready: ${error.message}. Check GEMINI_API_KEY in Vercel and redeploy. Local evidence analysis is still available.`, 'error');}}appState.analysis=result;appState.detailFields=null;appState.briefText=makeBrief(appState.createText,result);appState.questions=result.questions.map(q=>q.text);appState.checklist=result.items.filter(i=>i.label==='Confirmed'&&['feature','tech'].includes(i.category)).map(i=>({text:i.point,done:true}));render();toast(appState.analysis.aiReview?'Gemini summary and gap review are ready. Quotes remain locally verified.':'Evidence analysis is ready. Gemini is unavailable; check the API key before relying on AI review.');})().catch(error=>toast(`Analysis failed: ${error.message}`,'error')).finally(()=>{const button=$('[data-action="analyse-request"]');if(button){button.disabled=false;button.innerHTML=button.dataset.originalText||'Analyse request';}});break;}
  case'publish-brief':{const editor=$('#brief-editor');if(editor)appState.briefText=editor.value;$$('[data-question-index]').forEach(el=>appState.questions[Number(el.dataset.questionIndex)]=el.value);$$('[data-check-index]').forEach(el=>{const i=Number(el.dataset.checkIndex);if(appState.checklist[i])appState.checklist[i].done=el.checked;});publishBrief();break;}
  case'open-brief':appState.detailId=id;appState.page='detail';render();break;
  case'toggle-save':toggleSave(id);break;
  case'accept-proposal':updateProposalStatus(id,'accepted');break;
  case'decline-proposal':updateProposalStatus(id,'declined');break;
  case'save-brief-status':saveStatus(id);break;
  case'copy-brief':{const text=$('#brief-editor')?.value||appState.briefText;if(!text){toast('There is no brief text to copy.','error');return;}copyText(text);break;}
  case'copy-text':{const b=getBrief(id);if(b)copyText(b.brief||makeBrief(b.result.text,b.result));break;}
  case'clear-search':appState.query='';render();break;
  case'forgot-password':event.preventDefault();toast('Password recovery is not connected in this frontend prototype.','error');break;
  case'notifications':toast('You are all caught up.');break;
  case'dismiss-modal':if(event.target===target||target.closest('[data-action="dismiss-modal"]')){appState.modal=null;render();}break;
  case'confirm-modal':{const fn=appState.modal?.action;appState.modal=null;if(fn==='reset')resetDemo();else render();break;}
  case'reset-demo':showModal('Reset this demo?','This will remove locally saved prototype changes and restore the original sample briefs, proposals and profile.','Reset demo','reset');break;
 }
});

function copyText(text){if(navigator.clipboard?.writeText){navigator.clipboard.writeText(text).then(()=>toast('Copied to clipboard.')).catch(()=>fallbackCopy(text));}else fallbackCopy(text);}
function fallbackCopy(text){const el=document.createElement('textarea');el.value=text;el.style.position='fixed';el.style.opacity='0';document.body.appendChild(el);el.select();try{document.execCommand('copy');toast('Copied to clipboard.');}catch{toast('Clipboard access is unavailable in this browser.','error');}el.remove();}

document.addEventListener('input',event=>{
 const t=event.target;
 if(t.id==='request-input')appState.createText=t.value;
 if(t.id==='brief-editor')appState.briefText=t.value;
 if(t.dataset.questionIndex!==undefined)appState.questions[Number(t.dataset.questionIndex)]=t.value;
 if(t.id==='discover-search')appState.query=t.value;
});
document.addEventListener('change',event=>{
 const t=event.target;
 if(t.dataset.checkIndex!==undefined){const i=Number(t.dataset.checkIndex);if(appState.checklist[i])appState.checklist[i].done=t.checked;}
 if(t.id==='discover-sort'){appState.sort=t.value;render();}
 if(t.id==='discover-search'){appState.query=t.value;render();}
});
document.addEventListener('submit',event=>{
 const form=event.target;
 if(form.id==='auth-form'){
  event.preventDefault();const fd=new FormData(form);const email=String(fd.get('email')||'').trim();const password=String(fd.get('password')||'');const backend=window.briefReadyBackend;if(!email){toast('Enter your email address.','error');return;}if(!backend?.configured){toast('The app is still starting. Please try again.','error');return;}
  void (async()=>{try{if(appState.authMode==='signup'){const name=String(fd.get('name')||'').trim();if(!name){toast('Add your name to create a local profile.','error');return;}const result=await backend.auth.signUp({email,password,name,role:appState.selectedRole});if(result.error)throw new Error(result.error);if(!result.session||!result.user){toast('Account created. Check your email to confirm the address, then sign in.');return;}if(appState.selectedRole==='freelancer'){data.profile={id:result.user.id,name,bio:'',skills:[],projects:[]};syncFreelancerRoster();}else if(data.profile){data.profile.name=name;}saveData();signIn(appState.selectedRole,name,email,true);appState.user.id=result.user.id;await loadRemoteProjects();}else{const result=await backend.auth.signIn({email,password});if(result.error)throw new Error(result.error);if(!result.user)throw new Error('Sign in did not return a user.');const role=result.user.user_metadata?.role==='freelancer'?'freelancer':'recruiter';const name=result.user.user_metadata?.full_name||email.split('@')[0].replace(/[._-]+/g,' ').replace(/\b\w/g,c=>c.toUpperCase());signIn(role,name,email,true);appState.user.id=result.user.id;await loadRemoteProjects();}}catch(error){toast(error instanceof Error?error.message:'Authentication failed.','error');}})();return;
 }
 if(form.id==='proposal-form'){
  event.preventDefault();const fd=new FormData(form);const message=String(fd.get('message')||'').trim();const questions=String(fd.get('questions')||'').split('\n').map(x=>x.trim()).filter(Boolean);if(message.length<20){toast('Add a little more detail to your proposal.','error');return;}const b=getBrief(appState.detailId);if(!b)return;const exists=data.proposals.some(p=>p.briefId===b.id&&p.freelancerName===currentName());if(exists){toast('You have already submitted a proposal for this brief.','error');return;}data.proposals.unshift({id:`pr-${Date.now()}`,briefId:b.id,freelancerName:currentName(),freelancerSkills:data.profile.skills||[],message,questions,status:'pending',createdAt:Date.now(),sample:false});saveData();render();toast('Proposal sent to the recruiter.');return;
 }
 if(form.id==='comment-form'){
  event.preventDefault();const body=String(new FormData(form).get('comment')||'').trim();if(!body)return;data.comments.push({id:`cm-${Date.now()}`,briefId:appState.detailId,userName:currentName(),body,createdAt:Date.now()});saveData();render();toast('Comment added to the brief.');return;
 }
 if(form.id==='profile-form'){
  event.preventDefault();const fd=new FormData(form);data.profile={...data.profile,name:String(fd.get('name')||'').trim(),bio:String(fd.get('bio')||'').trim(),skills:String(fd.get('skills')||'').split(',').map(x=>x.trim()).filter(Boolean)};if(appState.user?.custom){appState.user.name=data.profile.name;}saveData();render();toast('Profile saved in this browser.');return;
 }
});

/* -------------------------------------------------------------------------
   MARKET DATA + EVIDENCE-BACKED SKILLS + 75% PUBLISH GATE
   Local-only seed data. No database, APIs or external services.
------------------------------------------------------------------------- */
const REQUIRED_BRIEF_FIELDS = [
  {key:'projectGoal',label:'Project goal',hint:'What outcome should this project achieve?',kind:'textarea'},
  {key:'deliverables',label:'Core deliverables',hint:'List the pages, features or outputs.',kind:'textarea'},
  {key:'requiredSkills',label:'Required skills / tools',hint:'Example: Python, FastAPI, PostgreSQL',kind:'input'},
  {key:'deadline',label:'Deadline',hint:'Exact date or agreed time window',kind:'input'},
  {key:'budget',label:'Budget range',hint:'Fixed amount or expected range',kind:'input'},
  {key:'assets',label:'Content and assets',hint:'Who supplies text, images, data and brand assets?',kind:'input'},
  {key:'hosting',label:'Hosting / deployment',hint:'Hosting, domain, deployment or state N/A.',kind:'input'},
  {key:'acceptance',label:'Acceptance criteria',hint:'How will the client decide the work is complete?',kind:'textarea'}
];
const PUBLISH_COMPLETENESS_MIN = 75;
const SKILL_CATALOG = ['Python','React','JavaScript','Node.js','FastAPI','Django','PostgreSQL','SQL','Figma','UI/UX Design','Machine Learning','Pandas','TypeScript','AWS','Docker','Java','Spring Boot','Tailwind CSS','TensorFlow','Webflow','Flutter','WordPress','Shopify','MongoDB','Scikit-learn','Excel','Data Visualization','Prototyping','HTML/CSS','Next.js','Express'];
const MARKET_RECRUITERS = [
  'Meera Shah','Olivia Chen','Aarav Mehta','Nina Kapoor','Rohan Iyer','Maya Fernandes','Kabir Khan','Sana Qureshi','Dev Malhotra','Priya Nair','Ethan Brooks','Aisha Rao','Rahul Desai','Tara Joshi','Vikram Shah'
];
const MARKET_FREELANCER_SEEDS = [
  ['Sam Patel',['Python','React','JavaScript','Figma','Pandas','SQL']],
  ['Riya Desai',['Python','React','Node.js','PostgreSQL','TypeScript']],
  ['Devika Menon',['Python','Machine Learning','Pandas','Scikit-learn']],
  ['Kabir Sethi',['Python','Django','PostgreSQL','AWS']],
  ['Nisha Rao',['React','JavaScript','Tailwind CSS','Figma']],
  ['Arjun Bose',['Python','FastAPI','SQL','Docker']],
  ['Sara Khan',['UI/UX Design','Figma','Prototyping','Webflow']],
  ['Ishaan Gupta',['Python','Machine Learning','TensorFlow','SQL']],
  ['Mira Shah',['React','Node.js','MongoDB','TypeScript']],
  ['Aditya Nair',['Python','Pandas','Excel','Data Visualization']],
  ['Tara Kapoor',['Java','Spring Boot','Python','PostgreSQL']],
  ['Zoya Mehta',['Figma','UI/UX Design','Webflow','Prototyping']],
  ['Rohan Das',['JavaScript','Node.js','React','AWS']],
  ['Ananya Pillai',['Python','Django','React','PostgreSQL']],
  ['Vikram Rao',['AWS','Docker','Node.js','Python']]
];
const MARKET_PROJECT_SEEDS = [
  {title:'Inventory & sales analytics dashboard',owner:0,tags:['Python','React','PostgreSQL','Figma'],text:'Build an inventory and sales analytics dashboard using Python, React and PostgreSQL. Include role-based login, charts, filters and an exportable report. Delivery in 4 weeks. Budget ₹45,000. Client will provide sample sales data and brand assets. Deploy to the existing cloud account. Complete when the dashboard calculations match the supplied test data.'},
  {title:'AI resume screening prototype',owner:1,tags:['Python','FastAPI','Machine Learning','SQL'],text:'Create a Python resume screening prototype with a FastAPI backend and a machine learning ranking model. Include candidate upload, skill extraction and recruiter review. Deadline 30 January. Budget ₹60,000. We will provide anonymised sample resumes. Hosting will be arranged by our team. Acceptance requires a documented evaluation set and explainable ranking output.'},
  {title:'Creator portfolio and content manager',owner:2,tags:['React','Node.js','JavaScript','Figma'],text:'Develop a React portfolio and content manager with a Node.js API and JavaScript frontend. Deliver a home page, gallery, creator profile and admin editor. Timeline is 3 weeks. Budget ₹38,000. We will provide photographs and copy. Domain is already available. Done when the owner can update portfolio items without code.'},
  {title:'Clinic appointment platform',owner:3,tags:['Python','Django','PostgreSQL','AWS'],text:'Build a clinic appointment platform with Python, Django and PostgreSQL. Include patient registration, appointment booking and a staff calendar. Need 5 screens by 15 February. Budget ₹75,000. Clinic supplies logo, service list and copy. Deploy to AWS. Acceptance requires patients to book, cancel and receive a booking confirmation.'},
  {title:'Brand storefront redesign',owner:4,tags:['Figma','UI/UX Design','Webflow','JavaScript'],text:'Redesign our brand storefront in Figma and Webflow with a responsive JavaScript interaction layer. Deliver a home page, category page, product page and contact page. Deadline in 3 weeks. Budget ₹32,000. We provide product photography and brand guidelines. Hosting is on our current Webflow plan. Acceptance is based on mobile review and approved Figma screens.'},
  {title:'Retail demand forecasting report',owner:5,tags:['Python','Pandas','Machine Learning','SQL'],text:'Create a retail demand forecasting report using Python, Pandas, SQL and machine learning. Deliver data cleaning, a baseline forecast, evaluation metrics and a short dashboard. Timeline 4 weeks. Budget ₹55,000. We will share six months of anonymised sales data. Run it in our cloud workspace. Complete when the forecast report includes documented error metrics.'},
  {title:'Team collaboration dashboard',owner:6,tags:['Python','React','Node.js','PostgreSQL'],text:'Create a team collaboration dashboard with Python services, React UI, Node.js notifications and PostgreSQL storage. Include login, project boards, activity feed and team roles. Deadline 20 February. Budget ₹85,000. Our team supplies logos and workflow notes. Hosting will use our VPS. Sign-off requires role permissions and board updates to pass the test checklist.'},
  {title:'API modernisation and deployment',owner:7,tags:['Python','FastAPI','Docker','AWS'],text:'Modernise two internal APIs in Python with FastAPI, Docker and AWS deployment. Deliver endpoint documentation, health checks, container files and a migration note. Finish in 2 weeks. Budget ₹40,000. We provide repository access and API examples. Use our AWS account. Acceptance requires all agreed endpoints to pass the supplied integration test cases.'},
  {title:'Learning management frontend',owner:8,tags:['JavaScript','React','Tailwind CSS','Figma'],text:'Build a learning management frontend using JavaScript, React and Tailwind CSS from the supplied Figma designs. Deliver course listing, lesson view, quiz screen and learner progress. Deadline 1 March. Budget ₹50,000. We provide illustrations, course copy and design files. Hosting is handled internally. Done when the four flows work at desktop and mobile widths.'},
  {title:'Computer vision quality checker',owner:9,tags:['Python','Machine Learning','TensorFlow','SQL'],text:'Prototype a computer vision quality checker using Python and TensorFlow. Store inspection outcomes in SQL and show a review table. Deliver image upload, model inference, result history and a short evaluation report. Deadline 28 February. Budget ₹90,000. We provide labelled sample images and acceptance labels. Deploy to the team test server. Success means reporting precision and recall on the held-out set.'},
  {title:'Cloud monitoring portal',owner:10,tags:['Node.js','AWS','Docker','PostgreSQL'],text:'Build a cloud monitoring portal using Node.js, AWS, Docker and PostgreSQL. Deliver service status, alert history, user roles and exportable logs. Timeline 5 weeks. Budget ₹95,000. We will supply AWS sandbox access and alert rules. The application must deploy through Docker. Acceptance requires alert history and role access to work in the sandbox.'},
  {title:'Wellness app UX prototype',owner:11,tags:['Figma','UI/UX Design','React','Prototyping'],text:'Design a wellness app UX prototype in Figma with a clickable prototype and a small React proof of concept. Deliver onboarding, daily check-in, progress and reminder screens. Deadline 12 February. Budget ₹42,000. We supply brand colours and wellbeing content. No production hosting is required. Acceptance is a reviewed prototype covering all four journeys.'},
  {title:'Research data explorer',owner:12,tags:['Python','Django','Pandas','PostgreSQL'],text:'Create a research data explorer with Python, Django, Pandas and PostgreSQL. Deliver dataset import, filters, summary charts and downloadable CSV. Complete within 4 weeks. Budget ₹58,000. We provide research datasets and field definitions. Deploy to our university server. Done when the filters and summary values match the reference workbook.'},
  {title:'Marketplace admin console',owner:13,tags:['Python','React','Node.js','TypeScript','AWS'],text:'Build a marketplace admin console using Python services, React, Node.js and TypeScript, deployed on AWS. Deliver seller review, listing moderation, user search and an audit log. Deadline 10 March. Budget ₹1,10,000. We provide sample marketplace records and brand assets. Acceptance requires all four admin flows and role permissions to pass review.'},
  {title:'Event website and booking flow',owner:14,tags:['JavaScript','Webflow','UI/UX Design','Figma'],text:'Create an event website and booking flow using Webflow, JavaScript and Figma. Deliver event listing, detail page, registration form and confirmation page. Timeline 3 weeks. Budget ₹36,000. We supply event copy, speaker images and logo. Hosting is through our Webflow workspace. Complete when a user can register and receive a confirmation screen.'}
];
function cloneObject(value){return JSON.parse(JSON.stringify(value));}
function portfolioForFreelancer(name,skills,index){
  const split=Math.max(2,Math.ceil(skills.length/2));
  const projectTitles=[['Campus data explorer','Student club event portal'],['Research assistant dashboard','Freelance storefront build'],['Academic ML classifier','Retail sales analysis'],['Department resource portal','Cloud database coursework'],['Student community website','Design system practicum'],['Academic API service','Containerised lab tracker'],['Wellness journey prototype','UX research case study'],['Image classifier study','TensorFlow metrics dashboard'],['Marketplace UI build','Inventory API project'],['Academic performance analysis','CSV reporting toolkit'],['Library management system','Service booking backend'],['Non-profit website redesign','Mobile app prototype'],['Event registration site','Cloud deployment exercise'],['Research paper dashboard','Coursework management portal'],['Cloud lab automation','Node service monitor']][index%15];
  const first=skills.slice(0,split),second=skills.slice(split);
  return [
    {id:`port-${index+1}-a`,title:projectTitles[0],type:index%3===0?'Academic project':'Personal project',description:`A past ${index%3===0?'academic':'independent'} project by ${name}. The work included planning, implementation and a short outcome review.`,skills:first,createdAt:Date.now()-((index+2)*86400000)},
    {id:`port-${index+1}-b`,title:projectTitles[1],type:index%2===0?'Personal project':'Academic project',description:`A separate portfolio example showing how ${name} applied the listed skills in practice.`,skills:second.length?second:first.slice(0,2),createdAt:Date.now()-((index+5)*86400000)}
  ];
}
function getVerifiedSkills(profile){
  const projects=profile?.projects||[];
  return [...new Set(projects.flatMap(p=>Array.isArray(p.skills)?p.skills:[]).map(s=>String(s).trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b));
}
function syncFreelancerRoster(){
  if(!data.profile)return;
  data.profile.skills=getVerifiedSkills(data.profile);
  data.freelancers=data.freelancers||[];
  const item={...cloneObject(data.profile),verifiedSkills:getVerifiedSkills(data.profile)};
  const index=data.freelancers.findIndex(f=>f.id===item.id);
  if(index>=0)data.freelancers[index]=item;else data.freelancers.push(item);
}
function initialiseMarketSeed(){
  if(data.marketSeedVersion===2)return;
  data.recruiters=MARKET_RECRUITERS.map((name,i)=>({id:`rec-${String(i+1).padStart(3,'0')}`,name,company:['Northstar Studio','Olive Works','Mehta Labs','Carewell Clinic','Fable Commerce','Fern Analytics','Kabir Systems','Sana Digital','Malhotra Learning','Nair Research','Brooks Cloud','Aisha Health','Desai Insights','Tara Marketplace','Vikram Events'][i],joinedAt:Date.now()-((i+4)*86400000)}));
  data.freelancers=MARKET_FREELANCER_SEEDS.map(([name,skills],i)=>({id:`fr-${String(i+1).padStart(3,'0')}`,name,bio:`${name} is an independent builder with academic and personal project experience.`,projects:portfolioForFreelancer(name,skills,i),joinedAt:Date.now()-((i+2)*86400000)})).map(f=>({...f,skills:getVerifiedSkills(f)}));
  data.profile=cloneObject(data.freelancers[0]);
  data.briefs=MARKET_PROJECT_SEEDS.map((seed,i)=>{
    const recruiter=data.recruiters[seed.owner];
    const result=analyseRequest(seed.text);
    const detailFields={
      projectGoal:`Deliver ${seed.title.toLowerCase()} for the recruiter's team.`,
      deliverables:`${seed.tags.slice(0,3).join(', ')} implementation and agreed handover.`,
      requiredSkills:seed.tags.join(', '),
      deadline:(seed.text.match(/(?:deadline|finish|complete|delivery|timeline)[^.]{0,40}/i)||['Agreed project timeline'])[0],
      budget:(seed.text.match(/Budget\s+[^.]+/i)||['To be agreed'])[0],
      assets:(seed.text.match(/(?:We|Our|Client) (?:will )?(?:provide|suppl(?:y|ies)|share)[^.]+/i)||['Assets to be agreed with client'])[0],
      hosting:(seed.text.match(/(?:Deploy|Hosting|host|cloud)[^.]+/i)||['Hosting / deployment to be agreed'])[0],
      acceptance:(seed.text.match(/(?:Acceptance|Complete when|Done when|Success means|Sign-off requires|Sign-off is)[^.]+/i)||['Acceptance checklist agreed before work begins'])[0]
    };
    return {...makeSeedBrief(`br-${101+i}`,recruiter.name,seed.text,Date.now()-((i+1)*3600e3),{title:seed.title,tags:seed.tags}),owner:'recruiter',ownerId:recruiter.id,requiredSkills:seed.tags,detailFields,completeness:100,budget:detailFields.budget};
  });
  data.proposals=[{id:'pr-sample-1',briefId:'br-101',freelancerName:'Riya Desai',freelancerSkills:getVerifiedSkills(data.freelancers[1]),message:'I have built analytics dashboards and data-backed product interfaces. My academic and personal projects include Python, React and PostgreSQL work, which map closely to this brief. I would confirm the exact data schema and the expected export format before estimating the final milestones.',questions:['Which sales metrics should appear on the first dashboard view?','Do you have a preferred chart or export format?'],status:'pending',createdAt:Date.now()-55*60000,sample:true}];
  data.comments=[{id:'cm-sample-1',briefId:'br-101',userName:'Riya Desai',body:'I can share a small dashboard example from my portfolio. Will the first release need separate admin and analyst roles?',createdAt:Date.now()-38*60000}];
  data.saved=[];data.likes=[];data.marketSeedVersion=2;saveData();
}
initialiseMarketSeed();
appState.detailFields=appState.detailFields||null;

function getFreelancerRoster(){
  syncFreelancerRoster();
  return data.freelancers||[];
}
function canonicalSkills(raw){
  const values=String(raw||'').split(/[,\n;]/).map(s=>s.trim()).filter(Boolean);
  return [...new Set(values.map(value=>SKILL_CATALOG.find(skill=>skill.toLowerCase()===value.toLowerCase())||value))];
}
function getSkillTags(brief){return canonicalSkills((brief.requiredSkills||[]).length?(brief.requiredSkills||[]).join(', '):(brief.tags||[]).join(', '));}
function buildMarketSkillStats(){
  const projects=(data.briefs||[]);
  const talent=getFreelancerRoster();
  const skillSet=new Set([...SKILL_CATALOG,...projects.flatMap(getSkillTags),...talent.flatMap(getVerifiedSkills)]);
  return [...skillSet].map(skill=>{
    const demandCount=projects.filter(b=>getSkillTags(b).some(s=>s.toLowerCase()===skill.toLowerCase())).length;
    const talentCount=talent.filter(f=>getVerifiedSkills(f).some(s=>s.toLowerCase()===skill.toLowerCase())).length;
    return {skill,demandCount,projectTotal:projects.length,demandPct:projects.length?Math.round(demandCount/projects.length*100):0,talentCount,talentTotal:talent.length,supplyPct:talent.length?Math.floor(talentCount/talent.length*100):0,gapPct:projects.length&&talent.length?Math.round(demandCount/projects.length*100)-Math.floor(talentCount/talent.length*100):0};
  }).filter(x=>x.demandCount||x.talentCount).sort((a,b)=>b.demandCount-a.demandCount||b.gapPct-a.gapPct||a.skill.localeCompare(b.skill));
}
function getPortfolioEvidence(profile,skill){return (profile?.projects||[]).filter(p=>(p.skills||[]).some(s=>s.toLowerCase()===skill.toLowerCase()));}
function renderSkillMarketPage(){
  const stats=buildMarketSkillStats();const recruiters=data.recruiters||[];const projects=(data.briefs||[]);const freelancers=getFreelancerRoster();
  const python=stats.find(s=>s.skill.toLowerCase()==='python');
  return `${heading('MARKET INTELLIGENCE · SKILL DEMAND & SUPPLY','See what the market is asking for.','Compare skills requested across recruiter projects with skills demonstrated in freelancer portfolios. Percentages use actual demo dataset denominators, not estimates.')}
  <div class="market-stat-grid"><article class="metric-card"><div class="metric-top"><span>Recruiters</span><span class="metric-icon">${icon('briefcase',16)}</span></div><div class="metric-value">${recruiters.length}</div><div class="metric-foot">Sample recruiter accounts</div></article><article class="metric-card"><div class="metric-top"><span>Posted projects</span><span class="metric-icon">${icon('file',16)}</span></div><div class="metric-value">${projects.length}</div><div class="metric-foot">Project skill demand base</div></article><article class="metric-card"><div class="metric-top"><span>Freelancers</span><span class="metric-icon">${icon('users',16)}</span></div><div class="metric-value">${freelancers.length}</div><div class="metric-foot">Portfolio-backed talent pool</div></article><article class="metric-card"><div class="metric-top"><span>Tracked skills</span><span class="metric-icon">${icon('spark',16)}</span></div><div class="metric-value">${stats.length}</div><div class="metric-foot">Skills with demand or supply</div></article></div>
  ${python?`<div class="market-example panel panel-pad"><div><span class="eyebrow">HOW TO READ THE DATA · PYTHON EXAMPLE</span><h3>Python is requested in ${python.demandCount} of ${python.projectTotal} projects (${python.demandPct}%) and appears in ${python.talentCount} of ${python.talentTotal} freelancer portfolios (${python.supplyPct}%).</h3><p>Demand = projects mentioning the skill ÷ all active projects. Supply = freelancers with at least one past project proving the skill ÷ all freelancer profiles.</p></div><div class="market-example-rings"><div><b>${python.demandPct}%</b><span>Demand</span></div><div><b>${python.supplyPct}%</b><span>Supply</span></div></div></div>`:''}
  <section class="panel panel-pad market-table-panel"><div class="panel-head"><div><span class="eyebrow">SKILL MARKET MAP</span><h2>Recruiter demand vs freelancer supply</h2><p>Demand is counted per project. Supply is counted per freelancer, once per skill.</p></div><span class="pill pill-neutral">${stats.length} skills tracked</span></div><div class="market-table-head"><span>Skill</span><span>Recruiter demand</span><span>Talent supply</span><span>Market gap</span></div>${stats.map(row=>`<div class="market-skill-row"><div class="market-skill-name"><b>${esc(row.skill)}</b><small>${row.demandCount}/${row.projectTotal} projects · ${row.talentCount}/${row.talentTotal} freelancers</small></div><div class="market-bar-cell"><div class="market-value-line"><b>${row.demandPct}%</b><span>${row.demandCount} projects</span></div><div class="market-track"><i style="width:${row.demandPct}%"></i></div></div><div class="market-bar-cell"><div class="market-value-line"><b>${row.supplyPct}%</b><span>${row.talentCount} people</span></div><div class="market-track supply"><i style="width:${row.supplyPct}%"></i></div></div><div><span class="market-gap ${row.gapPct>0?'gap-high':row.gapPct<0?'gap-low':''}">${row.gapPct>0?'+':''}${row.gapPct} pts</span></div></div>`).join('')}</section>
  <section class="panel panel-pad recruiter-roster-panel"><div class="panel-head"><div><span class="eyebrow">RECRUITER DIRECTORY</span><h2>15 recruiters · 15 posted projects</h2><p>Each seeded recruiter has one active sample project. Additional projects posted in the demo join the same market dataset.</p></div></div><div class="recruiter-roster-grid">${recruiters.map(r=>{const count=projects.filter(b=>b.ownerId===r.id).length;return `<div class="recruiter-roster-item">${avatar(r.name,'sm')}<div><b>${esc(r.name)}</b><span>${esc(r.company||'Independent team')} · ${count} project${count===1?'':'s'}</span></div></div>`;}).join('')}</div></section>
  <section class="panel panel-pad recruiter-roster-panel"><div class="panel-head"><div><span class="eyebrow">FREELANCER DIRECTORY</span><h2>${freelancers.length} portfolio-backed freelancers</h2><p>Each profile has past project evidence. The same verified skills power the supply percentages above.</p></div></div><div class="talent-roster-grid">${freelancers.map(f=>`<article class="talent-roster-item"> <div class="talent-roster-head">${avatar(f.name,'sm')}<div><b>${esc(f.name)}</b><span>${(f.projects||[]).length} past projects · ${getVerifiedSkills(f).length} evidenced skills</span></div></div><div class="skill-chips">${getVerifiedSkills(f).slice(0,5).map(s=>`<span class="skill-tag">${esc(s)}</span>`).join('')}</div></article>`).join('')}</div></section>
  <p class="market-footnote">Prototype dataset: 15 seeded recruiters, 15 seeded freelancer accounts and 15 posted projects. Freelancer skills only enter supply when supported by at least one academic, personal, internship or client project in that freelancer’s portfolio.</p>`;
}
function renderSkillMatchPage(){
  const profile=data.profile||{};const skills=getVerifiedSkills(profile);const projects=(data.briefs||[]).filter(b=>b.status!=='completed').map(b=>{const required=getSkillTags(b);const matched=required.filter(s=>skills.some(x=>x.toLowerCase()===s.toLowerCase()));const missing=required.filter(s=>!matched.includes(s));const score=required.length?Math.round(matched.length/required.length*100):0;return {brief:b,required,matched,missing,score};}).sort((a,b)=>b.score-a.score||b.brief.createdAt-a.brief.createdAt);
  return `${heading('FREELANCER TOOLS · SKILL MATCH','Find projects that fit your proven skills.','Your match is calculated only from skills backed by past projects in your portfolio — academic, personal, internship and client work all count.',`<button class="btn btn-secondary btn-sm" data-action="navigate" data-page="profile">${icon('plus',14)} Add project evidence</button>`)}
  <div class="match-summary panel panel-pad"><div><span class="eyebrow">YOUR VERIFIED SKILLS</span><h2>${skills.length} skills backed by ${profile.projects?.length||0} past projects</h2><p>Skills you list without a supporting project are not counted in the match or market supply.</p><div class="skill-chips">${skills.map(s=>`<span class="skill-tag">${esc(s)}</span>`).join('')||'<span class="muted small">Add past project evidence to calculate matches.</span>'}</div></div><div class="match-stat"><b>${projects.length}</b><span>Projects compared</span></div></div>
  <div class="match-list">${projects.map(({brief,required,matched,missing,score})=>`<article class="panel match-card"><div class="match-card-main"><div class="match-card-owner">${avatar(brief.ownerName,'sm')}<span>${esc(brief.ownerName)} · ${esc(brief.title)}</span></div><p>${esc(brief.summary||'Review the full brief to understand the scope.')}</p><div class="match-chip-row"><span class="match-chip-label">Matched</span>${matched.map(s=>`<span class="skill-tag skill-match">${esc(s)}</span>`).join('')||'<span class="muted small">No direct skill match yet</span>'}</div><div class="match-chip-row"><span class="match-chip-label">To develop</span>${missing.map(s=>`<span class="skill-tag skill-gap">${esc(s)}</span>`).join('')||'<span class="muted small">No missing skills in this brief</span>'}</div></div><div class="match-score-box"><b>${score}%</b><span>${matched.length} / ${required.length} skills</span><div class="market-track"><i style="width:${score}%"></i></div><button class="btn btn-primary btn-sm" data-action="open-brief" data-id="${esc(brief.id)}">Review project ${icon('arrow',12)}</button></div></article>`).join('')}</div>
  <p class="market-footnote">Match score = required skills found in your portfolio ÷ total skills requested by the project. It is a guide to fit, not a guarantee of selection.</p>`;
}
function renderPortfolioProject(project){const link=/^https?:\/\//i.test(project.link||'')?`<a class="portfolio-project-link" href="${esc(project.link)}" target="_blank" rel="noopener noreferrer">Open project evidence ${icon('arrow',11)}</a>`:'';return `<article class="portfolio-project"><div class="portfolio-project-top"><div><b>${esc(project.title)}</b><span>${esc(project.type||'Past project')}</span></div><button class="icon-btn" data-action="remove-portfolio-project" data-id="${esc(project.id)}" title="Remove project">${icon('close',14)}</button></div><p>${esc(project.description||'')}</p><div class="skill-chips">${(project.skills||[]).map(s=>`<span class="skill-tag">${esc(s)}</span>`).join('')}</div>${link}</article>`;}
function renderProfilePage(){
  const profile=data.profile||{};const projects=profile.projects||[];const skills=getVerifiedSkills(profile);
  return `${heading('PROFILE · PORTFOLIO-BACKED SKILLS','Show the work behind your skills.','Add projects you completed anywhere — college assignments, academic work, personal builds, internships or client projects. Skills are counted only when linked to a project.')}
  <div class="profile-layout"><section class="panel" style="overflow:hidden"><div class="profile-cover"><div class="profile-avatar-wrap">${avatar(currentName(),'lg')}</div></div><form id="profile-form" class="profile-form"><div style="display:flex;justify-content:space-between;gap:10px;align-items:center"><div><span class="eyebrow">FREELANCER PROFILE</span><h2 style="font:500 23px var(--serif);margin:3px 0">Your introduction</h2></div><span class="pill pill-green">Demo profile</span></div><div class="field"><label for="profile-name">Display name</label><input id="profile-name" name="name" value="${esc(profile.name||currentName())}" required></div><div class="field"><label for="profile-bio">Short bio</label><textarea id="profile-bio" name="bio" rows="3">${esc(profile.bio||'')}</textarea></div><input type="hidden" name="skills" value="${esc(skills.join(', '))}"><div style="display:flex;justify-content:flex-end"><button class="btn btn-primary" type="submit">Save profile ${icon('check',14)}</button></div></form>
  <div class="portfolio-section"><div class="portfolio-section-heading"><div><span class="eyebrow">YOUR PAST WORK</span><h3>Project evidence</h3><p>These projects can come from anywhere — they do not need to have been posted on BriefReady.</p></div><span class="pill pill-neutral">${projects.length} projects</span></div>${projects.length?`<div class="portfolio-project-list">${projects.map(renderPortfolioProject).join('')}</div>`:'<div class="empty-state portfolio-empty"><h3>No past projects added</h3><p>Add an academic, personal, internship or client project to prove your skills.</p></div>'}</div></section>
  <aside class="profile-side-stack"><section class="panel profile-side"><div class="metric-icon">${icon('shield',18)}</div><span class="eyebrow" style="display:block;margin-top:15px">VERIFIED SKILLS</span><h3>${skills.length} skills evidenced</h3><p>A skill appears in your market profile only after at least one past project lists it.</p><div class="skill-chips">${skills.map(s=>`<span class="skill-tag">${esc(s)}</span>`).join('')||'<span class="muted small">No evidenced skills yet.</span>'}</div></section>
  <section class="panel add-project-panel"><span class="eyebrow">ADD PORTFOLIO EVIDENCE</span><h3>Add a past project</h3><p>It can be academic work, a personal build, an internship task or a client project.</p><form id="portfolio-project-form"><div class="field"><label for="portfolio-title">Project title</label><input id="portfolio-title" name="title" placeholder="e.g. Student performance predictor" required></div><div class="field"><label for="portfolio-type">Project type</label><select id="portfolio-type" name="type" class="input"><option>Academic project</option><option>Personal project</option><option>Internship project</option><option>Client project</option><option>Open-source contribution</option></select></div><div class="field"><label for="portfolio-description">What did you build?</label><textarea id="portfolio-description" name="description" rows="3" placeholder="Briefly describe your contribution…" required></textarea></div><div class="field"><label for="portfolio-skills">Skills used</label><input id="portfolio-skills" name="skills" placeholder="Python, Pandas, SQL" required><span class="hint">Separate skills with commas. They will be linked to this project.</span></div><div class="field"><label for="portfolio-link">Project link / evidence · optional</label><input id="portfolio-link" name="link" type="url" placeholder="https://github.com/you/project"></div><button class="btn btn-primary btn-block" type="submit">Add project evidence ${icon('plus',14)}</button></form></section></aside></div>`;
}
function createDetailFields(result){
  const source=result?.text||'';const getPoint=point=>result?.items?.find(i=>i.point===point&&i.label==='Confirmed')?.quote||'';
  const tech=SKILL_CATALOG.filter(skill=>source.toLowerCase().includes(skill.toLowerCase()));
  return {projectGoal:(source.split(/[.!?\n]/)[0]||'').trim().slice(0,220),deliverables:(result?.features||[]).slice(0,8).join(', '),requiredSkills:tech.join(', '),deadline:getPoint('Deadline'),budget:getPoint('Budget'),assets:getPoint('Client provides content'),hosting:/\b(host|hosting|domain|deploy|deployment)\b/i.test(source)?(source.match(/\b(?:hosting|host|domain|deploy|deployment)[^,.\n]*/i)||['Mentioned in original request'])[0]:'',acceptance:getPoint('Definition of done')};
}
function calculateCompleteness(fields){const complete=REQUIRED_BRIEF_FIELDS.filter(field=>String(fields?.[field.key]||'').trim().length>0).length;return {complete,total:REQUIRED_BRIEF_FIELDS.length,percent:Math.round(complete/REQUIRED_BRIEF_FIELDS.length*100),ready:complete>=Math.ceil(REQUIRED_BRIEF_FIELDS.length*PUBLISH_COMPLETENESS_MIN/100)};}
function renderBriefCompletenessPanel(){
  if(!appState.detailFields&&appState.analysis)appState.detailFields=createDetailFields(appState.analysis);
  const fields=appState.detailFields||{};const meter=calculateCompleteness(fields);
  return `<section class="panel detail-completeness-panel"><div class="detail-completeness-head"><div><span class="eyebrow">PUBLISH REQUIREMENT · SCOPE CHECK</span><h3>Complete at least 75% of the project details.</h3><p>Fill at least 6 of these 8 fields before the project can be posted. Client quotes remain separate from details you add here.</p></div><div class="completeness-score"><b id="detail-coverage-label">${meter.complete}/${meter.total}</b><span>details filled</span><strong id="detail-coverage-percent">${meter.percent}%</strong></div></div><div class="detail-coverage-track"><i id="detail-coverage-fill" style="width:${meter.percent}%"></i></div><div class="detail-fields-grid">${REQUIRED_BRIEF_FIELDS.map(field=>`<div class="field detail-field ${field.kind==='textarea'?'wide':''}"><label for="detail-${field.key}">${esc(field.label)}</label>${field.kind==='textarea'?`<textarea id="detail-${field.key}" data-detail-field="${field.key}" rows="2" placeholder="${esc(field.hint)}">${esc(fields[field.key]||'')}</textarea>`:`<input id="detail-${field.key}" data-detail-field="${field.key}" value="${esc(fields[field.key]||'')}" placeholder="${esc(field.hint)}">`}</div>`).join('')}</div><div class="detail-completeness-foot"><span id="detail-coverage-message" class="${meter.ready?'ready':'not-ready'}">${meter.ready?'Minimum detail requirement met.':'Complete '+Math.max(0,6-meter.complete)+' more field(s) to unlock publishing.'}</span><span>Required: 6 / 8 fields</span></div></section>`;
}
const renderAnalysisResultsBase=renderAnalysisResults;
renderAnalysisResults=function(result){
  const fieldsHtml=renderBriefCompletenessPanel();
  let html=renderAnalysisResultsBase(result);
  const meter=calculateCompleteness(appState.detailFields);
  html=html.replace('<div class="analysis-wrap">',`${fieldsHtml}<div class="analysis-wrap">`);
  if(result.aiReview){const review=result.aiReview;const list=(values,empty)=>values?.length?`<ul>${values.map(value=>`<li>${esc(value)}</li>`).join('')}</ul>`:`<p class="ai-review-empty">${empty}</p>`;const aiPanel=`<section class="panel briefready-ai-review"><div class="ai-review-heading"><div><span class="eyebrow">GEMINI · SCOPE REVIEW</span><h3>AI summary & missing-detail check</h3></div><span class="pill pill-green">AI reviewed</span></div><p class="ai-review-summary">${esc(review.summary||'No summary returned.')}</p><div class="ai-review-columns"><div><b>Still missing</b>${list(review.missingDetails,'No additional missing details flagged.')}</div><div><b>Needs clarification</b>${list([...(review.unclearDetails||[]),...(review.riskFlags||[])],'No additional ambiguity flagged.')}</div></div><small>Gemini suggestions are a review aid. Check the original request and confirm the scope yourself.</small></section>`;html=html.replace('<div class="analysis-wrap">',`${aiPanel}<div class="analysis-wrap">`);}
  html=html.replace('data-action="publish-brief"',`data-action="publish-brief" ${meter.ready?'':'disabled title="Complete at least 6 of 8 project details to publish."'}`);
  return html;
};
const renderDetailPageBase=renderDetailPage;
renderDetailPage=function(){
  let html=renderDetailPageBase();const brief=getBrief(appState.detailId);if(!brief?.detailFields)return html;
  const fields=REQUIRED_BRIEF_FIELDS.map(field=>({label:field.label,value:brief.detailFields[field.key]})).filter(field=>String(field.value||'').trim());
  const summary=`<section class="panel detail-completion-summary"><div class="detail-completion-summary-head"><div><span class="eyebrow">PUBLISH READINESS</span><h3>${brief.completeness||100}% detail fulfilment</h3><p>This project met the 75% minimum before it was published. These structured details sit alongside the original source evidence.</p></div><span class="pill pill-green">Publish requirement met</span></div><div class="detail-completion-summary-grid">${fields.map(field=>`<div><b>${esc(field.label)}</b><span>${esc(field.value)}</span></div>`).join('')}</div></section>`;
  const ai=brief.aiReview?`<section class="panel briefready-ai-review"><div class="ai-review-heading"><div><span class="eyebrow">GEMINI · FINAL CHECK</span><h3>Summary & follow-up checks</h3></div><span class="pill pill-green">Reviewed at publishing</span></div><p class="ai-review-summary">${esc(brief.aiReview.summary||brief.summary||'')}</p>${(brief.aiReview.missingDetails||[]).length?`<b>Still to confirm</b><ul>${brief.aiReview.missingDetails.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}${(brief.aiReview.unclearDetails||[]).length?`<b>Unclear details</b><ul>${brief.aiReview.unclearDetails.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}</section>`:'';
  return html.replace('<div class="detail-layout">',`${summary}${ai}<div class="detail-layout">`);
};

const renderCurrentPageBase=renderCurrentPage;
renderCurrentPage=function(){
  if(appState.page==='market'||appState.page==='trends')return renderSkillMarketPage();
  if(appState.page==='match')return renderSkillMatchPage();
  return renderCurrentPageBase();
};
const renderAuthBase=renderAuth;
renderAuth=function(){
  let html=renderAuthBase();
  html=html.replace(/<div class="auth-divider">OR EXPLORE WITHOUT SIGNING UP<\/div><div class="demo-entry-grid">[\s\S]*?<\/div>/,'<p class="auth-footnote">Create an account to choose a workspace. The single shared demo is available on the sign-in screen.</p>');
  html=html.replace(/<div class="auth-divider">OR CONTINUE WITH A DEMO PROFILE<\/div><div class="demo-entry-grid">[\s\S]*?<\/div>/,`<div class="auth-divider">OR TRY THE SHARED DEMO</div><div class="demo-entry-grid single-demo"><button class="demo-entry" data-action="demo-login" data-role="recruiter">${avatar('Meera')}<span><b>Try the full demo</b><small>Start as recruiter · switch to freelancer inside the app</small></span>${icon('arrow',15)}</button></div>`);
  return html;
};

/* Extend the existing navigation without changing the app shell. */
NAVS.recruiter[NAVS.recruiter.length-1].items.push(['market','Skill market','chart']);
NAVS.freelancer[0].items.push(['match','Skill match','trend']);
NAVS.freelancer[NAVS.freelancer.length-1].items=[['profile','My profile','user'],['market','Skill market','chart']];
PAGE_TITLES.market='Skill market';PAGE_TITLES.match='Skill match';

/* Replace the publish action with a hard 75% fulfilment check. */
publishBrief=async function(){
  const r=appState.analysis;if(!r){toast('Analyse a request before publishing.','error');return;}
  const fields={...(appState.detailFields||{})};$$('[data-detail-field]').forEach(el=>fields[el.dataset.detailField]=el.value.trim());
  const meter=calculateCompleteness(fields);
  if(!meter.ready){toast(`Publishing is locked. Complete at least 6 of 8 details (${meter.complete}/8 completed).`,'error');return;}
  const tags=canonicalSkills(fields.requiredSkills||r.features.join(', '));
  let brief;
  {
    try{
      const saved=await window.briefReadyBackend.publishProject({ownerName:currentName(),title:(fields.projectGoal||r.title||'New project brief').slice(0,90),summary:r.summary,originalRequest:r.text,detailFields:fields,analysis:r,brief:appState.briefText||makeBrief(r.text,r),checklist:appState.checklist.map(c=>({...c})),questions:appState.questions.filter(Boolean),requiredSkills:tags});
      brief=saved.project;
      if(saved.aiReview)brief.aiReview=saved.aiReview;
      if(brief.result?.aiReview===undefined&&saved.aiReview)brief.result={...(brief.result||r),aiReview:saved.aiReview};
    }catch(error){toast(error instanceof Error?error.message:'Project could not be published.','error');return;}
  }
  data.briefs=data.briefs.filter(item=>item.id!==brief.id);data.briefs.unshift(brief);saveData();appState.detailId=brief.id;appState.page='detail';appState.analysis=null;appState.createText='';appState.briefText='';appState.questions=[];appState.checklist=[];appState.detailFields=null;render();toast('Gemini reviewed your project. It is saved in this browser only.');
};

/* Keep portfolio-backed skills in sync with proposal and market views. */
const proposalDraftBase=proposalDraft;
proposalDraft=function(result,profile){return proposalDraftBase(result,{...profile,skills:getVerifiedSkills(profile)});};
const switchWorkspaceBase=switchWorkspace;
switchWorkspace=function(){switchWorkspaceBase();if(appState.workspace==='freelancer'&&data.profile?.name)appState.user.name=data.profile.name;};
resetDemo=function(){localStorage.removeItem(STORE_KEY);data=defaultData();data.marketSeedVersion=undefined;initialiseMarketSeed();appState={user:null,page:'overview',workspace:'recruiter',mobileNav:false,createText:'',analysis:null,briefText:'',questions:[],checklist:[],query:'',sort:'newest',detailId:null,authMode:'welcome',selectedRole:'recruiter',modal:null,profileDraft:null,detailFields:null};render();toast('Demo data reset to the 15 recruiters, 15 freelancers and 15 projects.');};

/* Extra interaction handlers for the added prototype features. */
document.addEventListener('click',event=>{
  const target=event.target.closest('[data-action]');if(!target)return;
  if(target.dataset.action==='remove-portfolio-project'){
    const id=target.dataset.id;data.profile.projects=(data.profile.projects||[]).filter(p=>p.id!==id);data.profile.skills=getVerifiedSkills(data.profile);syncFreelancerRoster();saveData();render();toast('Project evidence removed. Skills were recalculated.');
  }
});
document.addEventListener('input',event=>{
  const target=event.target;if(!target.dataset.detailField)return;
  appState.detailFields=appState.detailFields||{};appState.detailFields[target.dataset.detailField]=target.value;
  const meter=calculateCompleteness(appState.detailFields);const label=$('#detail-coverage-label'),percent=$('#detail-coverage-percent'),fill=$('#detail-coverage-fill'),message=$('#detail-coverage-message'),button=$('[data-action="publish-brief"]');
  if(label)label.textContent=`${meter.complete}/${meter.total}`;if(percent)percent.textContent=`${meter.percent}%`;if(fill)fill.style.width=`${meter.percent}%`;
  if(message){message.textContent=meter.ready?'Minimum detail requirement met.':`Complete ${Math.max(0,6-meter.complete)} more field(s) to unlock publishing.`;message.classList.toggle('ready',meter.ready);message.classList.toggle('not-ready',!meter.ready);}
  if(button){button.disabled=!meter.ready;button.title=meter.ready?'':'Complete at least 6 of 8 project details to publish.';}
});
document.addEventListener('submit',event=>{
  const form=event.target;
  if(form.id==='portfolio-project-form'){
    event.preventDefault();const fd=new FormData(form);const title=String(fd.get('title')||'').trim();const description=String(fd.get('description')||'').trim();const skills=canonicalSkills(fd.get('skills'));
    if(!title||!description||!skills.length){toast('Add a title, description and at least one skill.','error');return;}
    data.profile.projects=data.profile.projects||[];data.profile.projects.unshift({id:`portfolio-${Date.now()}`,title,type:String(fd.get('type')||'Personal project'),description,skills,link:String(fd.get('link')||'').trim(),createdAt:Date.now()});data.profile.skills=getVerifiedSkills(data.profile);syncFreelancerRoster();saveData();render();toast(`${skills.length} skill(s) added with project evidence.`);return;
  }
  if(form.id==='profile-form'){
    setTimeout(()=>{data.profile.projects=data.profile.projects||[];data.profile.skills=getVerifiedSkills(data.profile);syncFreelancerRoster();saveData();},0);
  }
});


async function loadRemoteProjects(){
  if(!appState.user?.custom||!window.briefReadyBackend?.configured)return;
  try{const workspaceResponse=await window.briefReadyBackend.loadWorkspace();const workspace=workspaceResponse.workspace;if(workspace){for(const key of ['proposals','comments','saved','likes','profile'])if(workspace[key]!==undefined)data[key]=workspace[key];}const response=await window.briefReadyBackend.listProjects();const remote=response.projects||[];const remoteIds=new Set(remote.map(project=>project.id));data.briefs=data.briefs.filter(project=>!remoteIds.has(project.id));data.briefs.push(...remote);data.briefs.sort((a,b)=>(b.createdAt||0)-(a.createdAt||0));try{localStorage.setItem(STORE_KEY,JSON.stringify(data));}catch{}render();}
  catch(error){toast(error instanceof Error?`Your shared workspace could not be loaded: ${error.message}`:'Your shared workspace could not be loaded.','error');}
}
window.addEventListener('briefready:restore-session',event=>{
  const user=event.detail?.user;if(!user)return;const role=user.user_metadata?.role==='freelancer'?'freelancer':'recruiter';const name=user.user_metadata?.full_name||user.email?.split('@')[0]||'BriefReady user';signIn(role,name,user.email||'',true);appState.user.id=user.id;void loadRemoteProjects();
});

/* Apply seeded data changes immediately after startup. */
if(appState.page==='overview'&&!appState.user)appState.detailFields=null;

/* Start on the public landing page, before sign-in. */
render();

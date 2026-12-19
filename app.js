/* ===== SETTINGS: edit here ===== */
const SITE={name:"JobNest USA",email:"contact@example.com",
 smartLink:"",                                   // PASTE smart link URL here (used only by "Continue to application")
 formAction:"https://example.com/FORM-ACTION-PLACEHOLDER", // PASTE MailerLite/Brevo/Mailchimp form URL
 emailField:"email",
 analytics:""};                                  // PASTE analytics <script> snippet here
const SLOTS={H1:true,H2:true,H3:true,H4:true,H5:true,H6:true,C1:true,C2:true,C3:true,C4:true,C5:true,
 J1:true,J2:true,J3:true,J4:true,J5:true,J6:true,R1:true,R2:true,E1:true,E2:true}; // true = on, false = off
const ADCODE={ // PASTE ad network code per slot, e.g. H1:'<script async src="..."></script>'
 H1:"",H2:"",H3:"",H4:"",H5:"",H6:"",C1:"",C2:"",C3:"",C4:"",C5:"",J1:"",J2:"",J3:"",J4:"",J5:"",J6:"",R1:"",R2:"",E1:"",E2:""};
const CATS={warehouse:"Warehouse Jobs",remote:"Remote Jobs",noexp:"No Experience Jobs"};
/* ===== END SETTINGS ===== */
(async()=>{
const P=document.body.dataset.page,q=new URLSearchParams(location.search),A=document.getElementById("app");
let J=[];try{J=await(await fetch("jobs.json")).json()}catch(e){}
J.forEach(j=>{if(j.ago!=null){const d=new Date();d.setDate(d.getDate()-j.ago);j.posted=d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")}});
let pool=J,base=null;
const E=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const days=d=>Math.max(0,Math.round((new Date().setHours(0,0,0,0)-new Date(d+"T00:00"))/864e5));
const fmt=d=>new Date(d+"T00:00").toLocaleDateString("en-US",{month:"long",day:"numeric",year:"numeric"});
const ago=d=>{const n=days(d);return n==0?"Posted today":n==1?"Posted 1 day ago":"Posted "+n+" days ago"};
const ad=(s,t)=>SLOTS[s]?`<div class="ad ${t}" data-slot="${s}"><small>Advertisement</small><div class="adin">${ADCODE[s]?"":"Slot "+s+": paste ad code"}</div></div>`:"";
const I={pin:'<path d="M12 21s7-6.2 7-11a7 7 0 10-14 0c0 4.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>',pay:'<circle cx="12" cy="12" r="9"/><path d="M12 7v10M9.5 9.5c0-1 1-1.7 2.5-1.7s2.5.7 2.5 1.7-1 1.5-2.5 1.9-2.5.9-2.5 1.9 1 1.7 2.5 1.7 2.5-.7 2.5-1.7"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',job:'<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a1 1 0 011-1h4a1 1 0 011 1v2M3 13h18"/>'};
const ic=n=>`<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n]}</svg>`;
const card=j=>`<a class="card" href="job.html?id=${j.id}"><b>${E(j.title)}${days(j.posted)<=3?'<span class="badge">New</span>':""}</b><div class="meta">${ic("job")}${E(j.company)} <span class="tag">Sample</span></div><div class="meta">${ic("pin")}${E(j.city)}, ${E(j.state)}</div><div class="pay">${ic("pay")}${E(j.pay)}</div><div class="meta">${ic("clock")}${ago(j.posted)}</div></a>`;
const bar=()=>`<div class="bar"><input id="q" type="search" placeholder="Job title, company or city" aria-label="Search jobs"><div class="row"><select id="fs" aria-label="State"><option value="">All states</option>${[...new Set(pool.map(j=>j.state))].sort().map(s=>`<option>${s}</option>`).join("")}</select><select id="fp" aria-label="Minimum pay"><option value="0">Any pay</option><option value="16">$16/hour+</option><option value="18">$18/hour+</option><option value="20">$20/hour+</option></select></div></div>`;
const list=(a,ads)=>a.map((j,i)=>card(j)+(ads[i+1]||"")).join("");
const crumb=(...x)=>`<div class="crumbs"><a href="index.html">Home</a>${x.map(y=>" › "+y).join("")}</div>`;
const trust='<p class="trust"><span>✔ Updated daily</span><span>✔ Free to use</span><span>✔ Official employer links only</span></p>';
const job=J.find(j=>j.id==q.get("id"));
let body="",title=SITE.name,sticky="";
if(P=="home"){title="Fresh US Jobs, Updated Daily";const s=J.slice(0,7);
 base=()=>list(s,{2:ad("H2","native"),4:ad("H3","rect")})+ad("H4","native");
 body=`<section class="hero"><h1>Now Hiring Near You</h1><p>Fresh US jobs, updated daily. Free to use.</p>${bar()}<div class="chips"><span>${J.length} jobs</span><span>Updated daily</span><span>Official employer links only</span></div></section>
 ${ad("H1","banner")}<h2>Latest Jobs</h2><p class="small" id="cnt"></p><div id="res">${base()}</div>
 <h2>Browse by Type</h2><div class="tiles">${Object.keys(CATS).map(k=>`<a class="tile" href="category.html?c=${k}">${ic("job")}<span>${CATS[k]}</span></a>`).join("")}</div>
 ${ad("H5","rect")}<div class="box"><h2 style="margin-top:0">Get new jobs by email</h2><p>Free. Unsubscribe any time.</p><a class="btn" href="subscribe.html">Get job alerts</a></div>`;sticky="H6"}
else if(P=="category"){const c=CATS[q.get("c")]?q.get("c"):"warehouse";title=CATS[c];pool=J.filter(j=>j.category==c);
 base=()=>list(pool,{3:ad("C2","native"),6:ad("C3","rect")})+ad("C4","native");
 body=`${crumb(CATS[c])}<h1>${CATS[c]}</h1>${bar()}${ad("C1","banner")}<p class="small" id="cnt"></p><div id="res">${base()}</div>`;sticky="C5"}
else if(P=="job"){ if(!job)body="<h1>Job not found</h1><a class='btn' href='index.html'>Back to jobs</a>"; else{
 title=job.title+" at "+job.company;const k=J.findIndex(j=>j.id==job.id);
 let sim=J.filter(j=>j.category==job.category&&j.id!=job.id);sim=sim.concat(J.filter(j=>j.category!=job.category&&j.id!=job.id)).slice(0,3);
 const m=Math.ceil(job.requirements.length/2),li=a=>"<ul>"+a.map(r=>`<li>${E(r)}</li>`).join("")+"</ul>";
 body=`${crumb(`<a href="category.html?c=${job.category}">${CATS[job.category]}</a>`,E(job.title))}<h1>${E(job.title)}</h1>
 <p class="meta">🏢 ${E(job.company)} · 📍 ${E(job.city)}, ${E(job.state)}<br>💵 ${E(job.pay)} · 📅 ${fmt(job.posted)} (${ago(job.posted)})</p>
 <p>${E(job.summary)}</p>${ad("J1","banner")}<h2>Requirements and Duties</h2>${li(job.requirements.slice(0,m))}${ad("J2","rect")}${li(job.requirements.slice(m))}${ad("J3","native")}
 ${ad("J4","rect")}<h2>Similar Jobs</h2>${sim.map(card).join("")}${ad("J5","native")}
 <div class="actions"><a class="btn alt" href="check.html?id=${job.id}">Check requirements</a><a class="btn apply" href="subscribe.html?id=${job.id}">Apply on company site</a>
 <p class="note">Apply only on the employer’s official website. Never pay to apply for a job.</p></div>
 <div class="pn">${k>0?`<a href="job.html?id=${J[k-1].id}">‹ Previous job</a>`:"<span></span>"}${k<J.length-1?`<a href="job.html?id=${J[k+1].id}">Next job ›</a>`:"<span></span>"}</div>`;sticky="J6"}}
else if(P=="check"){title="Check Requirements";
 body=job?`${crumb(`<a href="job.html?id=${job.id}">${E(job.title)}</a>`,"Check requirements")}<h1>Check Requirements</h1><p>${E(job.title)}, ${E(job.company)}</p>${ad("R1","banner")}
 <div class="box"><b>Employers usually ask for:</b><ul><li>Age 18 or older</li><li>Right to work in the US</li><li>Resume (if the job asks for one)</li><li>A phone number and email</li><li>Background check (some jobs)</li></ul>${li2(job)}</div>${ad("R2","rect")}
 <a class="btn" id="smart" href="${SITE.smartLink||"#"}" target="_blank" rel="noopener sponsored">Continue to application</a>
 <div class="actions" style="margin-top:80px"><a class="btn apply" href="subscribe.html?id=${job.id}">Apply on company site</a></div>`:"<h1>Job not found</h1>"}
else if(P=="subscribe"){title="Job Alerts";const u=job?job.apply:"index.html";
 body=`<h1>Get Job Alerts</h1>${ad("E1","banner")}<div class="box"><p><b>Get new US jobs in your email.</b> Free, unsubscribe any time.</p>
 <form id="f" method="post" action="${E(SITE.formAction)}" target="hf"><label>Email address<input type="email" name="${SITE.emailField}" required autocomplete="email"></label>
 <label>What kind of job do you want? (optional)<select name="job_type"><option>Warehouse</option><option>Remote</option><option>No Experience</option><option>Other</option></select></label>
 <button class="btn" type="submit">Get job alerts</button></form>
 <a class="btn alt" href="${E(u)}" target="_blank" rel="noopener">Skip, go to application</a>
 <p class="small">We use your email only to send job alerts. See our <a href="privacy.html">Privacy Policy</a>.</p></div><iframe name="hf" hidden title="form"></iframe>${ad("E2","banner")}`}
else{const T={about:["About Us",`<p>${SITE.name} is a free job list for US job seekers. We link only to official employer career pages.</p><p>We are not the employer.</p>`],
 contact:["Contact",`<p>Questions or corrections? Email <a href="mailto:${SITE.email}">${SITE.email}</a>.</p>`],
 privacy:["Privacy Policy",`<p>We collect your email only if you choose to sign up for job alerts. We use it only to send job alerts and you can unsubscribe at any time. We never ask for your phone number, address, date of birth or Social Security number.</p><p>Our ad partners and analytics tools may use cookies to show ads and count visits. Employer sites have their own privacy rules.</p>`],
 terms:["Terms",`<p>Use this site at your own risk. Listings can change or close at any time. Always confirm details on the employer’s official site.</p>`],
 disclaimer:["Disclaimer",`<p><b>We are not the employer and we do not charge applicants.</b> We do not guarantee any job. Never pay to apply for a job.</p>`]}[P];title=T[0];body=`<h1>${T[0]}</h1>${T[1]}`}
function li2(j){return"<b>For this job:</b><ul>"+j.requirements.map(r=>`<li>${E(r)}</li>`).join("")+"</ul>"}
const fl=["about","contact","privacy","terms","disclaimer"].map(p=>`<a href="${p}.html">${{about:"About",contact:"Contact",privacy:"Privacy Policy",terms:"Terms",disclaimer:"Disclaimer"}[p]}</a>`).join("");
A.innerHTML=`<header><div class="w"><a class="logo" href="index.html">${E(SITE.name)}</a><nav><a href="index.html">Home</a>${Object.keys(CATS).map(k=>`<a href="category.html?c=${k}">${CATS[k]}</a>`).join("")}</nav></div></header>
<main class="w">${body}</main><footer><div class="w">${fl}<p class="small">We are not the employer. Never pay to apply.</p></div></footer>
${sticky&&SLOTS[sticky]?`<div class="ad sticky" id="st" data-slot="${sticky}"><small>Advertisement</small><div class="adin">${ADCODE[sticky]?"":"Slot "+sticky}</div><button aria-label="Close ad" onclick="this.parentNode.remove()">×</button></div>`:""}`;
document.title=title+" | "+SITE.name;
const f=document.getElementById("f");if(f&&job)f.addEventListener("submit",()=>window.open(job.apply,"_blank","noopener"));
const sm=document.getElementById("smart");if(sm&&!SITE.smartLink)sm.addEventListener("click",e=>e.preventDefault());
const st=document.getElementById("st");if(st)addEventListener("scroll",()=>st.classList.toggle("on",scrollY>innerHeight),{passive:true});
const inj=r=>r.querySelectorAll(".ad[data-slot]").forEach(el=>{const c=ADCODE[el.dataset.slot];if(c){const t=el.querySelector(".adin");t.innerHTML="";t.appendChild(document.createRange().createContextualFragment(c))}});inj(document);
const qi=document.getElementById("q");if(qi){const rs=document.getElementById("res"),cn=document.getElementById("cnt"),fs=document.getElementById("fs"),fp=document.getElementById("fp");
 const go=()=>{const t=qi.value.trim().toLowerCase(),s=fs.value,p=+fp.value,on=t||s||p;const m=pool.filter(j=>(!t||(j.title+" "+j.company+" "+j.city+" "+j.state).toLowerCase().includes(t))&&(!s||j.state==s)&&(j.payMin||0)>=p);
  rs.innerHTML=on?(m.length?list(m,{}):'<div class="box">No jobs match. Try a different search.</div>'):base();cn.textContent=on?m.length+" jobs found":"";inj(rs)};
 qi.addEventListener("input",go);fs.addEventListener("change",go);fp.addEventListener("change",go)}
if(SITE.analytics)document.body.appendChild(document.createRange().createContextualFragment(SITE.analytics));
})();

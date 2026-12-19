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
const E=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const days=d=>Math.max(0,Math.round((new Date().setHours(0,0,0,0)-new Date(d+"T00:00"))/864e5));
const fmt=d=>new Date(d+"T00:00").toLocaleDateString("en-US",{month:"long",day:"numeric",year:"numeric"});
const ago=d=>{const n=days(d);return n==0?"Posted today":n==1?"Posted 1 day ago":"Posted "+n+" days ago"};
const ad=(s,t)=>SLOTS[s]?`<div class="ad ${t}" data-slot="${s}"><small>Advertisement</small><div class="adin">${ADCODE[s]?"":"Slot "+s+": paste ad code"}</div></div>`:"";
const card=j=>`<a class="card" href="job.html?id=${j.id}"><b>${E(j.title)}${days(j.posted)<=3?'<span class="badge">New</span>':""}</b>
<div class="meta">🏢 ${E(j.company)} · 📍 ${E(j.city)}, ${E(j.state)}</div><div class="meta">💵 ${E(j.pay)} · 🕒 ${ago(j.posted)} <span class="tag">Sample</span></div></a>`;
const list=(a,ads)=>a.map((j,i)=>card(j)+(ads[i+1]||"")).join("");
const crumb=(...x)=>`<div class="crumbs"><a href="index.html">Home</a>${x.map(y=>" › "+y).join("")}</div>`;
const trust='<p class="trust"><span>✔ Updated daily</span><span>✔ Free to use</span><span>✔ Official employer links only</span></p>';
const job=J.find(j=>j.id==q.get("id"));
let body="",title=SITE.name,sticky="";
if(P=="home"){const s=J.slice(0,7);title="Fresh US Jobs, Updated Daily";
 body=`<h1>Now Hiring Near You</h1><p><b>Fresh US jobs, updated daily.</b></p>${trust}${ad("H1","banner")}
 ${list(s,{2:ad("H2","native"),4:ad("H3","rect")})}${ad("H4","native")}
 <h2>Browse by Type</h2>${Object.keys(CATS).map(k=>`<a class="btn alt" href="category.html?c=${k}">${CATS[k]}</a>`).join("")}
 ${ad("H5","rect")}<div class="box"><h2 style="margin-top:0">Get new jobs by email</h2><p>Free. Unsubscribe any time.</p><a class="btn" href="subscribe.html">Get job alerts</a></div>`;sticky="H6"}
else if(P=="category"){const c=CATS[q.get("c")]?q.get("c"):"warehouse";title=CATS[c];
 body=`${crumb(CATS[c])}<h1>${CATS[c]}</h1>${ad("C1","banner")}${list(J.filter(j=>j.category==c),{3:ad("C2","native"),6:ad("C3","rect")})}${ad("C4","native")}`;sticky="C5"}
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
document.querySelectorAll(".ad[data-slot]").forEach(el=>{const c=ADCODE[el.dataset.slot];if(c){const t=el.querySelector(".adin");t.innerHTML="";t.appendChild(document.createRange().createContextualFragment(c))}});
if(SITE.analytics)document.body.appendChild(document.createRange().createContextualFragment(SITE.analytics));
})();

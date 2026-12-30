"use strict";
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
/* theme */
const root=document.documentElement;
if(localStorage.getItem("tn-theme")==="dark")root.dataset.theme="dark";
const tb=$("#themeBtn");if(tb)tb.onclick=()=>{const d=root.dataset.theme!=="dark";root.dataset.theme=d?"dark":"light";localStorage.setItem("tn-theme",d?"dark":"light");};
/* homepage search + filter */
const search=$("#toolSearch");
if(search){const cards=$$(".toolcard");let cat="all";
 const apply=()=>{const q=search.value.trim().toLowerCase();let n=0;cards.forEach(c=>{const ok=(cat==="all"||c.dataset.cat===cat)&&(!q||c.dataset.name.includes(q));c.style.display=ok?"":"none";if(ok)n++;});const e=$("#noResults");if(e)e.hidden=n>0;};
 search.addEventListener("input",apply);
 $$(".pill").forEach(p=>p.onclick=()=>{$$(".pill").forEach(x=>x.classList.remove("on"));p.classList.add("on");cat=p.dataset.cat;apply();});}
/* helpers */
const fmtB=b=>b<1024?b+" B":b<1048576?(b/1024).toFixed(1)+" KB":(b/1048576).toFixed(2)+" MB";
function msg(t,cls){const m=$("#msg");if(m){m.textContent=t;m.className="msg "+(cls||"");}}
function download(blob,name){const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000);}
function loadImg(file){return new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=()=>rej(new Error("bad"));i.src=URL.createObjectURL(file);});}
function canvasBlob(c,type,q){return new Promise(r=>c.toBlob(r,type,q));}
function drawScaled(img,w,h,bg){const c=document.createElement("canvas");c.width=w;c.height=h;const x=c.getContext("2d");if(bg){x.fillStyle=bg;x.fillRect(0,0,w,h);}x.drawImage(img,0,0,w,h);return c;}
async function compressTo(img,targetKB,type){let scale=1,best=null;
 for(let s=0;s<7;s++){const w=Math.max(20,Math.round(img.naturalWidth*scale)),h=Math.max(20,Math.round(img.naturalHeight*scale));
  const c=drawScaled(img,w,h,type==="image/jpeg"?"#fff":null);
  if(type==="image/png"){const b=await canvasBlob(c,type);best=b;if(b.size<=targetKB*1024)return b;}
  else{let lo=.05,hi=.95,fit=null;for(let i=0;i<9;i++){const q=(lo+hi)/2,b=await canvasBlob(c,type,q);if(b.size<=targetKB*1024){fit=b;lo=q;}else hi=q;}
   if(fit)return fit;best=await canvasBlob(c,type,.05);}
  scale*=.72;}
 return best;}
function dropSetup(onFiles,multiple){const d=$("#drop"),f=$("#file");if(!d||!f)return;
 d.onclick=()=>f.click();d.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();f.click();}};
 ["dragover","dragenter"].forEach(ev=>d.addEventListener(ev,e=>{e.preventDefault();d.classList.add("over");}));
 ["dragleave","drop"].forEach(ev=>d.addEventListener(ev,e=>{e.preventDefault();d.classList.remove("over");}));
 d.addEventListener("drop",e=>onFiles([...e.dataTransfer.files]));
 f.onchange=()=>onFiles([...f.files]);}
const tool=document.body.dataset.tool;
/* ---- image tools ---- */
if(["compress","compress50","compress100","resize","convert","crop"].includes(tool)){
 let img=null,file=null,outBlob=null,outName="toolbhai-output.jpg";
 const target=tool==="compress50"?50:tool==="compress100"?100:0;
 dropSetup(async files=>{file=files[0];if(!file)return;
  if(!file.type.startsWith("image/")){msg("Please choose an image file (JPG, PNG or WebP).","err");return;}
  if(file.size>30*1048576){msg("That image is over 30 MB. Please choose a smaller file so your browser stays fast.","err");return;}
  try{img=await loadImg(file);}catch(e){msg("This image could not be opened. It may be damaged or in an unsupported format.","err");return;}
  $("#origInfo").textContent=file.name+" · "+img.naturalWidth+" × "+img.naturalHeight+" px · "+fmtB(file.size);
  const pv=$("#origPreview");if(pv){pv.src=img.src;pv.hidden=false;}
  if(tool==="resize"){$("#w").value=img.naturalWidth;$("#h").value=img.naturalHeight;}
  if(tool==="crop")setupCrop();
  $("#goBtn").disabled=false;msg("Image loaded. Now press the button below.","ok");});
 const q=$("#quality");if(q)q.oninput=()=>$("#qVal").textContent=q.value+"%";
 if(tool==="resize"){const lock=()=>$("#lock").checked;
  $("#w").oninput=()=>{if(img&&lock())$("#h").value=Math.max(1,Math.round($("#w").value*img.naturalHeight/img.naturalWidth));};
  $("#h").oninput=()=>{if(img&&lock())$("#w").value=Math.max(1,Math.round($("#h").value*img.naturalWidth/img.naturalHeight));};}
 let crop={x:.15,y:.15,w:.7,h:.7};
 function setupCrop(){const wrap=$("#cropWrap"),im=$("#cropImg"),box=$("#cropBox");im.src=img.src;wrap.hidden=false;
  const place=()=>{const r=im.getBoundingClientRect();box.style.left=crop.x*r.width+"px";box.style.top=crop.y*r.height+"px";box.style.width=crop.w*r.width+"px";box.style.height=crop.h*r.height+"px";};
  im.onload=place;place();addEventListener("resize",place);
  $$("[data-ratio]").forEach(b=>b.onclick=()=>{const[a,bb]=b.dataset.ratio.split(":").map(Number);const ir=img.naturalWidth/img.naturalHeight;
   if(a===0){crop={x:.1,y:.1,w:.8,h:.8};}else{let w=.8,h=w*ir/(a/bb);if(h>.9){h=.9;w=h*(a/bb)/ir;}crop={x:(1-w)/2,y:(1-h)/2,w,h};}place();});
  let drag=null;box.onpointerdown=e=>{drag={x:e.clientX,y:e.clientY,cx:crop.x,cy:crop.y};box.setPointerCapture(e.pointerId);};
  box.onpointermove=e=>{if(!drag)return;const r=im.getBoundingClientRect();
   crop.x=Math.min(1-crop.w,Math.max(0,drag.cx+(e.clientX-drag.x)/r.width));
   crop.y=Math.min(1-crop.h,Math.max(0,drag.cy+(e.clientY-drag.y)/r.height));place();};
  box.onpointerup=()=>drag=null;}
 $("#goBtn").onclick=async()=>{if(!img)return;$("#goBtn").disabled=true;msg("Working…");
  try{const base=file.name.replace(/\.[^.]+$/,"");
   if(tool==="compress"||target){const type=file.type==="image/png"&&!target?"image/png":file.type==="image/webp"?"image/webp":"image/jpeg";
    if(target){outBlob=await compressTo(img,target,"image/jpeg");outName=base+"-"+target+"kb.jpg";}
    else{const c=drawScaled(img,img.naturalWidth,img.naturalHeight,type==="image/jpeg"?"#fff":null);
     outBlob=await canvasBlob(c,type,(+q.value)/100);outName=base+"-compressed."+(type==="image/png"?"png":type==="image/webp"?"webp":"jpg");}}
   else if(tool==="resize"){const w=Math.max(1,+$("#w").value||img.naturalWidth),h=Math.max(1,+$("#h").value||img.naturalHeight);
    const type=$("#fmt").value;const c=drawScaled(img,w,h,type==="image/jpeg"?"#fff":null);
    outBlob=await canvasBlob(c,type,.92);outName=base+"-"+w+"x"+h+"."+(type==="image/png"?"png":type==="image/webp"?"webp":"jpg");}
   else if(tool==="convert"){const type=document.body.dataset.out;const c=drawScaled(img,img.naturalWidth,img.naturalHeight,type==="image/jpeg"?"#fff":null);
    outBlob=await canvasBlob(c,type,.92);outName=base+"."+(type==="image/png"?"png":type==="image/webp"?"webp":"jpg");}
   else if(tool==="crop"){const sx=Math.round(crop.x*img.naturalWidth),sy=Math.round(crop.y*img.naturalHeight),
     sw=Math.max(1,Math.round(crop.w*img.naturalWidth)),sh=Math.max(1,Math.round(crop.h*img.naturalHeight));
    const c=document.createElement("canvas");c.width=sw;c.height=sh;c.getContext("2d").drawImage(img,sx,sy,sw,sh,0,0,sw,sh);
    outBlob=await canvasBlob(c,"image/jpeg",.92);outName=base+"-cropped.jpg";}
   const saved=file.size-outBlob.size,pct=file.size?Math.round(saved/file.size*100):0;
   $("#outInfo").innerHTML="Output: <b>"+fmtB(outBlob.size)+"</b> · Original: "+fmtB(file.size)+(saved>0?" · <b>"+pct+"% smaller</b>":"");
   const op=$("#outPreview");if(op){op.src=URL.createObjectURL(outBlob);op.hidden=false;}
   $("#dlBtn").hidden=false;
   msg(target&&outBlob.size>target*1024?"Done, but this image could not reach "+target+" KB without destroying it. Actual size is shown above.":"Done. Your file is ready to download.","ok");
  }catch(e){msg("Something went wrong with this image. Please try another file.","err");}
  $("#goBtn").disabled=false;};
 $("#dlBtn").onclick=()=>{if(outBlob)download(outBlob,outName);};}
/* ---- PDF tools ---- */
if(["mergepdf","splitpdf","jpgpdf"].includes(tool)){
 let files=[];
 const list=()=>{$("#fileList").innerHTML=files.map((f,i)=>"<div><span>"+(i+1)+". "+f.name.replace(/</g,"&lt;")+"</span><span>"+fmtB(f.size)+"</span></div>").join("");
  $("#goBtn").disabled=!files.length;};
 dropSetup(fs=>{const ok=tool==="jpgpdf"?fs.filter(f=>f.type.startsWith("image/")):fs.filter(f=>f.type==="application/pdf"||/\.pdf$/i.test(f.name));
  if(!ok.length){msg(tool==="jpgpdf"?"Please choose JPG or PNG images.":"Please choose PDF files.","err");return;}
  files=tool==="splitpdf"?[ok[0]]:files.concat(ok);list();msg(files.length+" file(s) ready.","ok");},true);
 $("#clearBtn").onclick=()=>{files=[];list();msg("");};
 $("#goBtn").onclick=async()=>{if(!window.PDFLib){msg("The PDF engine is still loading. Wait a moment and try again.","err");return;}
  $("#goBtn").disabled=true;msg("Working on your device…");
  try{const{PDFDocument}=PDFLib;let out,name;
   if(tool==="mergepdf"){if(files.length<2){msg("Add at least two PDF files to merge.","err");$("#goBtn").disabled=false;return;}
    const doc=await PDFDocument.create();
    for(const f of files){const src=await PDFDocument.load(await f.arrayBuffer());
     const pages=await doc.copyPages(src,src.getPageIndices());pages.forEach(p=>doc.addPage(p));}
    out=await doc.save();name="toolbhai-merged.pdf";}
   else if(tool==="splitpdf"){const src=await PDFDocument.load(await files[0].arrayBuffer());
    const total=src.getPageCount();$("#pageInfo").textContent="This PDF has "+total+" page(s).";
    const spec=$("#range").value.trim();let idx=[];
    if(!spec||/^all$/i.test(spec))idx=src.getPageIndices();
    else{for(const part of spec.split(",")){const m=part.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/);if(!m)throw new Error("range");
      const a=+m[1],b=m[2]?+m[2]:a;for(let p=Math.min(a,b);p<=Math.max(a,b);p++)if(p>=1&&p<=total)idx.push(p-1);}}
    if(!idx.length){msg("Those page numbers are outside this PDF (1–"+total+").","err");$("#goBtn").disabled=false;return;}
    const doc=await PDFDocument.create();const pages=await doc.copyPages(src,idx);pages.forEach(p=>doc.addPage(p));
    out=await doc.save();name="toolbhai-pages.pdf";}
   else{const doc=await PDFDocument.create();
    for(const f of files){const bytes=await f.arrayBuffer();let im;
     try{im=f.type==="image/png"?await doc.embedPng(bytes):await doc.embedJpg(bytes);}
     catch(e){const img=await loadImg(f);const c=drawScaled(img,img.naturalWidth,img.naturalHeight,"#fff");
      im=await doc.embedJpg(await (await canvasBlob(c,"image/jpeg",.92)).arrayBuffer());}
     const page=doc.addPage([595.28,841.89]);const s=Math.min(595.28/im.width,841.89/im.height);
     page.drawImage(im,{x:(595.28-im.width*s)/2,y:(841.89-im.height*s)/2,width:im.width*s,height:im.height*s});}
    out=await doc.save();name="toolbhai-images.pdf";}
   download(new Blob([out],{type:"application/pdf"}),name);
   msg("Done. Your PDF ("+fmtB(out.length)+") has downloaded.","ok");
  }catch(e){msg(e.message==="range"?"Use page numbers like 1-3, 5, 8.":"This file could not be processed. It may be damaged or password-protected; protected PDFs are not bypassed.","err");}
  $("#goBtn").disabled=false;};}
/* ---- text counters ---- */
if(tool==="wordcount"||tool==="charcount"){const ta=$("#ta");
 const upd=()=>{const t=ta.value;const words=(t.match(/\S+/g)||[]).length;
  $("#sWords").textContent=words;$("#sChars").textContent=t.length;
  $("#sNoSpace").textContent=t.replace(/\s/g,"").length;
  $("#sSent").textContent=(t.match(/[^.!?]+[.!?]+/g)||[]).length;
  $("#sPara").textContent=t.trim()?t.trim().split(/\n\s*\n/).length:0;
  $("#sRead").textContent=words?Math.max(1,Math.round(words/200))+" min":"0 min";};
 ta.oninput=upd;upd();
 $("#sampleBtn").onclick=()=>{ta.value="ToolNest gives you free online tools that run in your browser. Your files stay on your device, so you can compress images, merge PDFs and count words privately.";upd();};
 $("#clearBtn").onclick=()=>{ta.value="";upd();ta.focus();};
 $("#copyBtn").onclick=async()=>{await navigator.clipboard.writeText(ta.value);msg("Text copied.","ok");};}
/* ---- calculators ---- */
const num=id=>{const v=parseFloat(($("#"+id)||{}).value);return isNaN(v)?null:v;};
if(tool==="age"){const upd=()=>{const d=$("#dob").value;if(!d){$("#out").innerHTML="Pick your date of birth.";return;}
  const b=new Date(d+"T00:00:00"),now=new Date();if(b>now){$("#out").innerHTML="That date is in the future.";return;}
  let y=now.getFullYear()-b.getFullYear(),m=now.getMonth()-b.getMonth(),dd=now.getDate()-b.getDate();
  if(dd<0){m--;dd+=new Date(now.getFullYear(),now.getMonth(),0).getDate();}
  if(m<0){y--;m+=12;}
  const days=Math.floor((now-b)/864e5);
  const next=new Date(now.getFullYear(),b.getMonth(),b.getDate());if(next<now)next.setFullYear(now.getFullYear()+1);
  $("#out").innerHTML="<span class=num>"+y+" years</span>, "+m+" months, "+dd+" days<br>Total: "+days.toLocaleString()+" days · Next birthday in "+Math.ceil((next-now)/864e5)+" days";};
 $("#dob").onchange=upd;}
if(tool==="percentage"){const upd=()=>{const a=num("a"),b=num("b"),c=num("c"),d=num("d");let parts=[];
  if(a!==null&&b!==null)parts.push(a+"% of "+b+" = <b>"+(a*b/100).toLocaleString(undefined,{maximumFractionDigits:4})+"</b>");
  if(c!==null&&d!==null&&d!==0)parts.push(c+" is <b>"+(c/d*100).toLocaleString(undefined,{maximumFractionDigits:2})+"%</b> of "+d);
  $("#out").innerHTML=parts.length?parts.join("<br>"):"Enter numbers above.";};
 ["a","b","c","d"].forEach(id=>$("#"+id).oninput=upd);upd();}
if(tool==="discount"){const upd=()=>{const p=num("price"),d=num("off");if(p===null||d===null){$("#out").innerHTML="Enter the price and discount.";return;}
  const save=p*d/100;$("#out").innerHTML="You pay <span class=num>"+(p-save).toLocaleString(undefined,{maximumFractionDigits:2})+"</span><br>You save "+save.toLocaleString(undefined,{maximumFractionDigits:2})+" ("+d+"% off "+p.toLocaleString()+")";};
 ["price","off"].forEach(id=>$("#"+id).oninput=upd);upd();}
if(tool==="profit"){const upd=()=>{const cost=num("cost"),sell=num("sell"),qty=num("qty")||1;
  if(cost===null||sell===null){$("#out").innerHTML="Enter cost and selling price.";return;}
  const per=sell-cost,margin=sell?per/sell*100:0,markup=cost?per/cost*100:0;
  $("#out").innerHTML=(per>=0?"Profit":"Loss")+" per item: <span class=num>"+per.toLocaleString(undefined,{maximumFractionDigits:2})+"</span><br>Margin "+margin.toFixed(2)+"% · Markup "+markup.toFixed(2)+"% · Total for "+qty+" item(s): "+(per*qty).toLocaleString(undefined,{maximumFractionDigits:2});};
 ["cost","sell","qty"].forEach(id=>$("#"+id).oninput=upd);upd();}
/* ---- QR ---- */
if(tool==="qr"){let blob=null;
 const make=()=>{const t=$("#qrText").value.trim();if(!t){msg("Type a link or text first.","err");return;}
  try{const qr=qrcode(0,"M");qr.addData(t);qr.make();const n=qr.getModuleCount(),size=560,cell=size/n;
   const c=$("#qrCanvas");c.width=size;c.height=size;const x=c.getContext("2d");
   x.fillStyle=$("#qrBg").value;x.fillRect(0,0,size,size);x.fillStyle=$("#qrFg").value;
   for(let r=0;r<n;r++)for(let col=0;col<n;col++)if(qr.isDark(r,col))x.fillRect(col*cell,r*cell,Math.ceil(cell),Math.ceil(cell));
   c.hidden=false;$("#dlBtn").hidden=false;msg("QR code ready. Scan it with your phone camera to test.","ok");
   c.toBlob(b=>blob=b,"image/png");
  }catch(e){msg("That text is too long for one QR code. Shorten it and try again.","err");}};
 $("#goBtn").onclick=make;$("#qrFg").oninput=()=>{if(!$("#qrCanvas").hidden)make();};$("#qrBg").oninput=()=>{if(!$("#qrCanvas").hidden)make();};
 $("#dlBtn").onclick=()=>{if(blob)download(blob,"toolbhai-qr.png");};}
/* ---- YouTube thumbnail preview ---- */
if(tool==="ytthumb"){const show=src=>{$("#ytImg").src=src;$("#ytMock").hidden=false;};
 dropSetup(async fs=>{const f=fs[0];if(!f||!f.type.startsWith("image/")){msg("Choose a JPG or PNG thumbnail image.","err");return;}
  show(URL.createObjectURL(f));msg("Preview ready. Check how the title and image look together at small size.","ok");});
 $("#ytTitle").oninput=e=>$("#ytTitleOut").textContent=e.target.value||"Your video title here";
 $("#ytChannel").oninput=e=>$("#ytChannelOut").textContent=e.target.value||"Your channel";
 $("#urlBtn").onclick=()=>{const v=$("#ytUrl").value.trim();
  const m=v.match(/(?:v=|youtu\.be\/|shorts\/|embed\/)([\w-]{11})/)||v.match(/^([\w-]{11})$/);
  if(!m){msg("Paste a YouTube video link or its 11-character video ID.","err");return;}
  show("https://i.ytimg.com/vi/"+m[1]+"/maxresdefault.jpg");
  msg("Showing the current thumbnail for that video. If it looks blank, the video may only have a smaller thumbnail.","ok");};}
/* ---- JSON ---- */
if(tool==="json"){const ta=$("#ta"),out=$("#outTa");
 const run=mode=>{try{const obj=JSON.parse(ta.value);
   out.value=mode==="min"?JSON.stringify(obj):JSON.stringify(obj,null,2);
   const keys=Array.isArray(obj)?obj.length+" item(s) in array":typeof obj==="object"&&obj?Object.keys(obj).length+" top-level key(s)":"a "+typeof obj;
   msg("Valid JSON ✓ · "+keys,"ok");
  }catch(e){out.value="";msg("Invalid JSON: "+e.message,"err");}};
 $("#fmtBtn").onclick=()=>run("fmt");$("#minBtn").onclick=()=>run("min");
 $("#sampleBtn").onclick=()=>{ta.value='{"name":"ToolNest","free":true,"tools":["image","pdf","calculator"]}';run("fmt");};
 $("#copyBtn").onclick=async()=>{await navigator.clipboard.writeText(out.value);msg("Result copied.","ok");};
 $("#dlBtn").onclick=()=>download(new Blob([out.value],{type:"application/json"}),"toolnest.json");}
/* ---- YouTube creator tools ---- */
const cap=s=>s.replace(/\b\w/g,c=>c.toUpperCase());
const cleanTopic=s=>s.trim().replace(/\s+/g," ");
async function copyText(t,label){try{await navigator.clipboard.writeText(t);msg((label||"Copied")+" ✓","ok");}catch(e){msg("Copy failed — select and copy manually.","err");}}
if(tool==="yttitle"){
 $("#goBtn").onclick=()=>{const t=cleanTopic($("#topic").value);if(!t){msg("Type your video topic first.","err");return;}
  const T=cap(t),type=$("#vtype").value,ur=$("#lang").value==="ur";let list=[];
  if(type==="shorts"){list=[`${T} 😱`,`Wait For It… ${T}`,`Nobody Tells You This About ${T}`,`${T} in 30 Seconds`,`Stop Doing ${T} Wrong!`,`The Secret of ${T} 🤫`,`${T} — Full Result!`,`POV: ${T}`,`3 Seconds of ${T} Magic ✨`,`${T} Challenge!`];
   if(ur)list.push(`${T} کا راز 😱`,`یہ دیکھو! ${T}`,`${T} صرف 30 سیکنڈ میں`);}
  else{list=[`How to ${t} (Step by Step for Beginners)`,`${T}: Complete Guide 2026`,`7 ${T} Tips Nobody Shares`,`I Tried ${T} for 30 Days — Honest Result`,`${T} Explained Simply (Full Tutorial)`,`Stop Making These ${T} Mistakes!`,`${T} for Beginners — Start to Finish`,`The Truth About ${T} Nobody Tells You`,`${T} in 10 Minutes (Easy Method)`,`Why ${T} Is Easier Than You Think`,`${T}: Do This, Not That`,`Everything About ${T} in One Video`];
   if(ur)list.push(`${T} مکمل طریقہ — شروع سے آخر تک`,`${T} کے 7 آسان طریقے`,`${T} میں یہ غلطی نہ کریں!`);}
  $("#outList").innerHTML=list.map(x=>`<div class="row" style="align-items:center;border-bottom:1px solid var(--line);padding:10px 0"><div style="flex:1"><b>${x.replace(/</g,"&lt;")}</b><br><small>${x.length} characters</small></div><button class="btn ghost copyOne">Copy</button></div>`).join("");
  $$(".copyOne").forEach((b,i)=>b.onclick=()=>copyText(list[i],"Title copied"));
  msg(list.length+" titles generated ✓","ok");};
}
if(tool==="ytkeywords"){
 $("#goBtn").onclick=()=>{const t=cleanTopic($("#topic").value).toLowerCase();if(!t){msg("Type your topic first.","err");return;}
  const base=[t,`${t} tutorial`,`how to ${t}`,`${t} for beginners`,`${t} step by step`,`${t} full guide`,`${t} tips`,`best ${t}`,`${t} explained`,`${t} at home`,`easy ${t}`,`${t} 2026`,`${t} complete`,`${t} tricks`,`${t} mistakes`,`learn ${t}`,`${t} course free`,`${t} in hindi`,`${t} in urdu`,`${t} shorts`,`viral ${t}`,`${t} secrets`,`${t} method`,`${t} easy way`,`${t} full tutorial`];
  let tags=[...new Set(base)];while(tags.join(", ").length>500)tags.pop();const joined=tags.join(", ");
  $("#outTa").value=joined;
  $("#hashTa").value=tags.slice(0,12).map(x=>"#"+x.replace(/[^a-z0-9 ]/gi,"").split(" ").map((w,i)=>i?cap(w):w).join("")).join(" ");
  $("#copyBtn").hidden=false;$("#copyHashBtn").hidden=false;
  msg(tags.length+" keywords · "+joined.length+" of 500 tag characters ✓","ok");};
 $("#copyBtn").onclick=()=>copyText($("#outTa").value,"Tags copied");
 $("#copyHashBtn").onclick=()=>copyText($("#hashTa").value,"Hashtags copied");
}
if(tool==="ytdesc"){
 $("#goBtn").onclick=()=>{const title=cleanTopic($("#vtitle").value),topic=cleanTopic($("#topic").value).toLowerCase();
  const pts=$("#points").value.split("\n").map(x=>x.trim()).filter(Boolean);
  const ch=cleanTopic($("#channel").value);
  if(!title||!topic){msg("Add the video title and topic first.","err");return;}
  const hash=topic.replace(/[^a-z0-9 ]/gi,"").split(" ").filter(Boolean);
  const tags=["#"+hash.map((w,i)=>i?cap(w):w).join(""),"#"+hash.join(""),"#tutorial","#howto","#forbeginners"].join(" ");
  const desc=`${title}\n\nIn this video, you will learn ${topic} in a simple, step-by-step way — no confusion, no wasted time. Watch till the end for the complete method and the mistakes you must avoid.\n\n📌 In this video:\n${(pts.length?pts:["Complete step-by-step method","Free tools and settings you need","Common mistakes and how to avoid them","Final result and pro tips"]).map(p=>"✅ "+p).join("\n")}\n\n⏱️ Chapters:\n00:00 Intro\n(Add your chapter timestamps here — use the free Timestamps Generator on ToolBhai)\n\n👍 If this video helped you, like it, share it with a friend, and subscribe${ch?" to "+ch:""} for more practical videos like this.\n💬 Have a question about ${topic}? Ask in the comments — I read every comment.\n\n🔔 Turn on notifications so you never miss a new upload.\n\n${tags}\n\n—\nMade with free tools from ToolBhai: https://toolbhai.github.io/`;
  $("#outTa").value=desc;$("#copyBtn").hidden=false;
  msg("Description ready · "+desc.length+" characters ✓","ok");};
 $("#copyBtn").onclick=()=>copyText($("#outTa").value,"Description copied");
}
if(tool==="ytchapters"){
 const vidId=u=>{const m=u.match(/(?:v=|youtu\.be\/|shorts\/|embed\/)([A-Za-z0-9_-]{6,})/);return m?m[1]:null;};
 const fmt=s=>{s=Math.round(s);const h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;
  return (h?h+":":"")+String(m).padStart(2,"0")+":"+String(x).padStart(2,"0");};
 $("#goBtn").onclick=()=>{const names=$("#chapters").value.split("\n").map(x=>x.trim()).filter(Boolean);
  const dur=parseFloat($("#dur").value);
  if(names.length<3){msg("Add at least 3 chapter names (YouTube requires 3 or more).","err");return;}
  if(!dur||dur<1){msg("Enter the video length in minutes.","err");return;}
  const total=dur*60,step=total/names.length;
  if(step<10){msg("Chapters would be under 10 seconds each — add fewer chapters or a longer video.","err");return;}
  const id=vidId($("#ytUrl").value.trim());
  $("#outTa").value=names.map((n,i)=>fmt(i*step)+" "+n).join("\n");
  $("#linksTa").value=id?names.map((n,i)=>`${n}: https://www.youtube.com/watch?v=${id}&t=${Math.round(i*step)}s`).join("\n")
   :"Paste your video link above to get clickable timestamp links.";
  $("#copyBtn").hidden=false;$("#copyLinksBtn").hidden=!id;
  msg(names.length+" chapters generated ✓","ok");};
 $("#copyBtn").onclick=()=>copyText($("#outTa").value,"Chapters copied");
 $("#copyLinksBtn").onclick=()=>copyText($("#linksTa").value,"Links copied");
}

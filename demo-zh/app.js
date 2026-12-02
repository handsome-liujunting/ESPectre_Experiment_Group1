"use strict";
const $ = id => document.getElementById(id);
window.addEventListener("error", e => {
  $("error").hidden = false;
  $("error").textContent = "页面加载出错，请确认 index.html、app.js、style.css、demo-data.js 在同一个文件夹中。" + (e.message || "");
});
if (!window.DEMO) throw new Error("缺少 demo-data.js");
const D = window.DEMO;
const byId = Object.fromEntries(D.sessions.map(s => [s.id, s]));
const names = {"empty":"空房","seated":"一人静坐","walking":"室内走动","through-door":"阳台门外走动"};
const stateName = {OCCUPIED:"有人",UNOCCUPIED:"无人",UNKNOWN:"未知"};
const colors = {OCCUPIED:"#4acb91",UNOCCUPIED:"#5da9ed",UNKNOWN:"#f3bb66"};
const tour = [
 ["我们的检测任务","先看宿舍空房的真实录制。系统从 Wi-Fi 信号中提取特征，逐秒判断室内是否有人。这里播放的是预先计算的实验记录，可拖动下方时间轴查看任一秒。","idle-02"],
 ["空房成功场次","真实标签为空房。该段共 90 个窗口，模型输出 81 个无人、9 个未知。全部空房误报集中在另外一段 idle-01，左侧可切过去核对。","idle-02"],
 ["静坐成功场次","人在室内坐着不动。这一段 90 个窗口里有 85 个判为有人、5 个未知。该场次没有参与对应模型拟合，成功率仅代表这一段。","static-presence-02"],
 ["同类场景也有漏检","这一段真实标签同样为静坐，但 0 个窗口判为有人，52 个判为无人、38 个未知。三段静坐合起来检出 174/270 个窗口，即 64.4%。","static-presence-01"],
 ["室内走动与历史试验","这是首轮试验中独立留出的室内走动记录。模型输出 59 个有人、1 个未知。走动相对容易检出，这个结果不能代替静坐或新房间的验证。","pilot-motion"],
 ["关闭阳台门后的区域外走动","室内无人，人只在关闭的阳台门外走动。该段输出 81 个无人、9 个未知，没有误报有人。两组都未参与模型拟合；风扇、窗帘等场景仍待测。","balcony-01"]
];
let index = 0, current, cursor = 0, playing = false, frame, free = false;
const heatCache = new Map();
function smooth(values) {
  let prior = null;
  return values.map(value => {
    if (!Number.isFinite(value)) { prior = null; return null; }
    prior = prior === null ? value : .3 * value + .7 * prior;
    return prior;
  });
}
function friendly(s) {
  const suffix = s.id.match(/-(\d+)$/)?.[1];
  return (s.source === "pilot-20261029" ? "首轮 · " : "") + names[s.label] + (suffix ? " " + Number(suffix) : "");
}
function setupCanvas(id, height) {
  const c = $(id), ratio = Math.min(devicePixelRatio || 1, 2);
  const width = Math.max(240, c.getBoundingClientRect().width);
  const w = Math.round(width * ratio), h = Math.round(height * ratio);
  if (c.width !== w) c.width = w;
  if (c.height !== h) c.height = h;
  c.style.height = height + "px";
  const ctx = c.getContext("2d");
  ctx.setTransform(ratio,0,0,ratio,0,0);
  ctx.clearRect(0,0,width,height);
  ctx.font = '12px "Microsoft YaHei",sans-serif';
  return {ctx,width,height};
}
function buildHeat(s) {
  if (heatCache.has(s.id)) return heatCache.get(s.id);
  const raw = atob(s.heat.b64), c = document.createElement("canvas");
  c.width = s.heat.h; c.height = s.heat.w;
  const ctx = c.getContext("2d"), im = ctx.createImageData(c.width,c.height);
  const stops = [[8,22,36],[12,65,85],[27,144,145],[94,208,169],[237,247,184]];
  for(let t=0;t<c.width;t++) for(let k=0;k<c.height;k++) {
    const v=raw.charCodeAt(t*c.height+k)/255*4, n=Math.min(3,Math.floor(v)), f=v-n;
    const offset=(k*c.width+t)*4;
    for(let channel=0;channel<3;channel++)
      im.data[offset+channel]=stops[n][channel]*(1-f)+stops[n+1][channel]*f;
    im.data[offset+3]=255;
  }
  ctx.putImageData(im,0,0);heatCache.set(s.id,c);return c;
}
function playhead(ctx,x,top,bottom) {
  ctx.strokeStyle="#ffffff";ctx.lineWidth=1.5;
  ctx.beginPath();ctx.moveTo(x,top);ctx.lineTo(x,bottom);ctx.stroke();
}
function draw() {
  if (!current) return;
  const s=current, duration=s.duration_s;
  const progress=Math.max(0,Math.min(1,cursor/duration));
  {
    const {ctx,width,height}=setupCanvas("heat",150), left=33, w=width-left-12;
    ctx.drawImage(buildHeat(s),left,8,w,112);
    ctx.fillStyle="#a4b8c4";ctx.fillText("1",5,19);ctx.fillText("64",2,119);
    for(let i=0;i<=4;i++){const sec=duration*i/4;ctx.fillText(sec.toFixed(0)+"s",left+w*i/4-(i===4?25:0),142);}
    playhead(ctx,left+w*progress,8,120);
  }
  {
    const {ctx,width}=setupCanvas("prob",150), left=33,w=width-left-12,top=9,h=111;
    for (const level of [0,.4,.6,1]) {
      const y=top+(1-level)*h;
      ctx.setLineDash(level===.4||level===.6?[4,4]:[]);
      ctx.strokeStyle=level===.4||level===.6?"#af854d":"#253d4c";
      ctx.beginPath();ctx.moveTo(left,y);ctx.lineTo(left+w,y);ctx.stroke();
      ctx.fillStyle="#a4b8c4";ctx.fillText(level.toFixed(1),3,y+4);
    }
    ctx.setLineDash([]);
    function curve(values,color,lineWidth) {
      ctx.beginPath();let active=false;
      values.forEach((v,i)=>{
        if (!Number.isFinite(v)) {active=false;return;}
        const x=left+w*(i+1)/s.windows,y=top+(1-v)*h;
        if(active)ctx.lineTo(x,y);else ctx.moveTo(x,y);
        active=true;
      });
      ctx.strokeStyle=color;ctx.lineWidth=lineWidth;ctx.stroke();ctx.lineWidth=1;
    }
    curve(s.score,"#8499ae",1);curve(s.ema,"#4ee0c1",2.2);
    ctx.fillStyle="#a4b8c4";ctx.fillText("0s",left,143);
    ctx.fillText(duration.toFixed(0)+"s",left+w-28,143);
    playhead(ctx,left+w*progress,top,top+h);
  }
  {
    const {ctx,width}=setupCanvas("ribbon",43),left=33,w=width-left-12;
    s.stable.forEach((state,i)=>{ctx.fillStyle=colors[state]||colors.UNKNOWN;ctx.fillRect(left+w*i/s.windows,4,Math.max(1,w/s.windows-.5),28);});
    playhead(ctx,left+w*progress,0,39);
  }
  const windowIndex=cursor<1?-1:Math.min(s.windows-1,Math.floor(cursor)-1);
  const state=windowIndex<0?"UNKNOWN":s.stable[windowIndex];
  $("state").textContent=cursor<1?"等待首个完整窗口":stateName[state]||"未知";
  $("state").style.color=colors[state]||colors.UNKNOWN;
  const score=windowIndex<0?null:s.score[windowIndex];
  $("currentInfo").textContent=windowIndex<0?"每录满 1 秒，产生一次判断":
    "第 "+(windowIndex+1)+" 秒 · 有人概率 "+(Number.isFinite(score)?(score*100).toFixed(1)+"%":"缺失");
  $("time").value=String(cursor);
  $("timeText").textContent=cursor.toFixed(1)+" / "+duration.toFixed(1)+" 秒";
}
function pause() { playing=false;cancelAnimationFrame(frame);$("play").textContent="播放"; }
function play() {
  if(playing){pause();return;}
  if(cursor>=current.duration_s)cursor=0;
  playing=true;$("play").textContent="暂停";
  let then=performance.now();
  function advance(now) {
    const delta=Math.min(1,(now-then)/1000);then=now;
    cursor=Math.min(current.duration_s,cursor+delta*Number($("speed").value));
    draw();
    if(cursor>=current.duration_s){pause();return;}
    frame=requestAnimationFrame(advance);
  }
  frame=requestAnimationFrame(advance);
}
function select(id) {
  pause();current=byId[id];cursor=0;
  current.ema=smooth(current.score);
  $("truth").textContent=names[current.label]+(current.label==="through-door"?" · 室内无人":"");
  $("recordMeta").textContent=current.duration_s.toFixed(1)+" 秒 · "+current.packets.toLocaleString()+" 包 · "+current.packet_rate.toFixed(1)+" 包/秒";
  $("captureId").textContent=current.id;
  $("time").max=String(current.duration_s);
  document.querySelectorAll(".session").forEach(b=>b.setAttribute("aria-current",String(b.dataset.id===id)));
  draw();
}
function showStep() {
  free=false;$("backTour").hidden=true;
  const [title,text,id]=tour[index];
  $("stepTag").textContent="讲解导览 · 第 "+(index+1)+" 步，共 "+tour.length+" 步";
  $("stepTitle").textContent=title;$("stepText").textContent=text;
  $("stepPosition").textContent=(index+1)+" / "+tour.length;
  $("prev").disabled=index===0;$("next").disabled=index===tour.length-1;
  select(id);
}
function openFree(id) {
  free=true;select(id);
  $("stepTag").textContent="自由查看 · 实验场次";
  $("stepTitle").textContent=friendly(current);
  const c=current.counts;
  $("stepText").textContent="整段 "+current.windows+" 个窗口，有人 "+c.occupied+" 个、无人 "+c.unoccupied+" 个、未知 "+c.unknown+" 个。"+
    (current.source==="pilot-20261029"?"首轮官方留出场次，由首轮模型评分。":
     current.label==="through-door"?"阳台场次未参与拟合，由冻结的新版模型评分。":"该段未参与对应留一折的模型拟合。");
  $("backTour").hidden=false;
  $("stepPosition").textContent="自由查看";
}
function build() {
  const groups=[["宿舍 · 空房",s=>s.source==="dorm-v2"&&s.label==="empty"],
    ["宿舍 · 静坐",s=>s.source==="dorm-v2"&&s.label==="seated"],
    ["宿舍 · 阳台门外走动",s=>s.label==="through-door"],
    ["首轮 · 官方留出场次",s=>s.source==="pilot-20261029"]];
  for(const [title,filter] of groups) {
    const h=document.createElement("h3");h.textContent=title;$("sessions").append(h);
    for(const s of D.sessions.filter(filter)){
      const b=document.createElement("button");b.className="session";b.dataset.id=s.id;
      const strong=document.createElement("strong");strong.textContent=friendly(s);
      const small=document.createElement("small");small.textContent="判为有人 "+s.counts.occupied+" / "+s.windows+" 秒";
      b.append(strong,small);b.onclick=()=>openFree(s.id);$("sessions").append(b);
    }
  }
  for(const s of D.sessions) {
    const tr=document.createElement("tr");
    [s.id,names[s.label],s.windows,s.counts.occupied,s.counts.unoccupied,s.counts.unknown].forEach(v=>{
      const td=document.createElement("td");td.textContent=v;tr.append(td);
    });
    $("resultRows").append(tr);
  }
  $("fp").textContent=D.results.v2.idle_false_positive_rate_pct.toFixed(1)+"%";
  $("recall").textContent=D.results.v2.seated_recall_pct.toFixed(1)+"%";
  $("provenance").textContent="来源为仓库 demo/demo-data.js，生成脚本 "+D.meta.generated_by+
    "。数据文件内记录的来源提交 "+D.meta.commit+"（不等于页面最新版提交）。源页面版本 ac99a76a4100。历史试验数据 SHA-256："+D.meta.data_sha256+
    "。该哈希对应历史试验数据，不应当作所有宿舍新录制的总哈希。";
}
build();showStep();
$("prev").onclick=()=>{if(free){showStep();return;}if(index>0){index--;showStep();}};
$("next").onclick=()=>{if(free){showStep();return;}if(index<tour.length-1){index++;showStep();}};
$("backTour").onclick=showStep;
$("play").onclick=play;
$("reset").onclick=()=>{pause();cursor=0;draw();};
$("time").oninput=e=>{pause();cursor=Number(e.target.value);draw();};
$("evidenceBtn").onclick=()=>{
  $("evidence").open=!$("evidence").open;
  if($("evidence").open)$("evidence").scrollIntoView({behavior:"smooth",block:"start"});
};
$("evidence").ontoggle=()=>{$("evidenceBtn").setAttribute("aria-expanded",String($("evidence").open));};
window.addEventListener("resize",draw);
window.addEventListener("keydown",e=>{
  if(["INPUT","SELECT","TEXTAREA","BUTTON","A"].includes(e.target.tagName))return;
  if(e.code==="Space"){e.preventDefault();play();}
  if(e.key==="ArrowRight"){e.preventDefault();$("next").click();}
  if(e.key==="ArrowLeft"){e.preventDefault();$("prev").click();}
});

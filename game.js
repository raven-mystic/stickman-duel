const socket = io();
const $ = id => document.getElementById(id);
const lobby = $("lobby"), game = $("game"), canvas = $("arena"), ctx = canvas.getContext("2d");
let slot = 0, roomCode = "", state = null, keys = {left:false,right:false,jump:false,attack:false};
let connected = false;

$("create").onclick = () => { $("error").textContent = ""; socket.emit("createRoom"); };
$("join").onclick = () => { $("error").textContent = ""; socket.emit("joinRoom", $("roomCode").value); };
$("roomCode").addEventListener("input", e => e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,""));
$("roomCode").addEventListener("keydown", e => { if(e.key==="Enter") $("join").click(); });
socket.on("joined", data => {
  roomCode = data.code; slot = data.slot; state = data.state;
  $("codeLabel").textContent = roomCode; $("slotLabel").textContent = `PLAYER ${slot+1}`;
  lobby.classList.add("hidden"); game.classList.remove("hidden");
  render(); updateOverlay();
});
socket.on("joinError", msg => $("error").textContent = msg);
socket.on("state", s => { state = s; render(); updateOverlay(); });
socket.on("opponentLeft", () => {
  $("status").textContent = "OPPONENT DISCONNECTED";
  $("overlay").classList.remove("hidden");
  $("overlay").innerHTML = "<h2>Your opponent left</h2><p>Share the room code to invite them back in a new room.</p>";
});
$("copy").onclick = async () => {
  try { await navigator.clipboard.writeText(roomCode); $("copy").textContent = "COPIED!"; }
  catch { $("copy").textContent = roomCode; }
  setTimeout(() => $("copy").textContent = "COPY", 1500);
};
$("rematch").onclick = () => socket.emit("rematch");

function setKey(k,v){ keys[k]=v; socket.emit("input", keys); }
const keyMap = {ArrowLeft:"left",a:"left",ArrowRight:"right",d:"right",ArrowUp:"jump",w:"jump"," ":"attack"};
window.addEventListener("keydown",e=>{const k=keyMap[e.key];if(k){e.preventDefault();setKey(k,true);}});
window.addEventListener("keyup",e=>{const k=keyMap[e.key];if(k){e.preventDefault();setKey(k,false);}});
document.querySelectorAll("[data-key]").forEach(btn=>{
  const k=btn.dataset.key;
  btn.addEventListener("pointerdown",e=>{e.preventDefault();btn.setPointerCapture(e.pointerId);setKey(k,true);});
  ["pointerup","pointercancel","lostpointercapture"].forEach(ev=>btn.addEventListener(ev,()=>setKey(k,false)));
});
function updateOverlay(){
  if(!state)return;
  const waiting=state.status!=="playing" && state.winner===null;
  $("overlay").classList.toggle("hidden",!waiting && state.winner===null);
  $("rematch").classList.toggle("hidden",state.winner===null);
  $("status").textContent=state.winner!==null?`PLAYER ${state.winner+1} WINS!`:(waiting?"WAITING FOR PLAYER 2…":"FIGHT!");
  if(state.winner!==null){
    $("overlay").classList.remove("hidden");
    $("overlay").innerHTML=`<div style="font-size:42px">🏆</div><h2>PLAYER ${state.winner+1} WINS!</h2><p>Ready for another round?</p>`;
  } else if(waiting) {
    $("overlay").innerHTML='<div class="spinner"></div><h2>Waiting for your opponent</h2><p>Share the room code to start the fight.</p>';
  }
}
function render(){
  if(!state)return;
  if(state.players[0])$("hp1").style.width=state.players[0].hp+"%";
  if(state.players[1])$("hp2").style.width=state.players[1].hp+"%";
  draw();
}
function line(x1,y1,x2,y2,color="#f4f6fb",w=7){
  ctx.strokeStyle=color;ctx.lineWidth=w;ctx.lineCap="round";ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
}
function fighter(p,index){
  if(!p)return;
  const x=p.x,y=p.y,dir=p.facing,c=index===0?"#c7f36b":"#ff765e";
  const flash=p.hitFlash>0?"#fff":c;
  ctx.save();ctx.translate(x,y);ctx.scale(dir,1);
  ctx.shadowColor=c;ctx.shadowBlur=10;
  ctx.fillStyle=flash;ctx.beginPath();ctx.arc(0,-65,13,0,Math.PI*2);ctx.fill();
  line(0,-50,0,-20,flash,7);
  line(0,-42,-17,-28,flash,6);
  if(p.attack>0){line(0,-44,34,-47,flash,7);line(34,-47,48,-47,flash,5);}
  else {line(0,-43,17,-28,flash,6);line(0,-22,-12,0,flash,7);line(0,-22,13,0,flash,7);}
  ctx.restore();
}
function draw(){
  ctx.clearRect(0,0,800,450);
  const g=ctx.createLinearGradient(0,0,0,450);g.addColorStop(0,"#17243b");g.addColorStop(1,"#101827");ctx.fillStyle=g;ctx.fillRect(0,0,800,450);
  ctx.strokeStyle="#26344b";ctx.lineWidth=1;
  for(let x=0;x<800;x+=40){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,390);ctx.stroke();}
  for(let y=30;y<390;y+=40){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(800,y);ctx.stroke();}
  ctx.fillStyle="#202c3e";ctx.fillRect(0,390,800,60);
  ctx.fillStyle="#40516a";ctx.fillRect(0,390,800,3);
  for(let x=20;x<800;x+=40){ctx.fillStyle="#35435a";ctx.fillRect(x,405,18,2);}
  if(state){fighter(state.players[0],0);fighter(state.players[1],1);}
  ctx.fillStyle="#9aa8bf";ctx.font="11px sans-serif";ctx.textAlign="center";ctx.fillText("FIGHT!",400,35);
}

// ---------- map 1 spectator: the free camera of map 2 (09d ow2Cam) over the showroom, switched by a button beside the exit ----------
// While it flies the robot waits hidden under it (the showroom stays on); back on foot it stands where the camera was.
const M1S={on:false,sp:{x:0,y:30,z:0},B:[0,0,0,0]};
function m1Spec(on){on=!!on;if(M1S.on===on)return;const F=FIGHTERS[0],P=F.P,S=M1S.sp;M1S.on=on;document.body.classList.toggle('m1s',on);$('m1s').textContent=on?'캐릭터':'관전';
  if(on){S.x=P.pos.x;S.y=P.pos.y+25;S.z=P.pos.z;camYawV=camYaw;camPitch=camPitchV=.3;F.H.root.visible=false}
  else{P.pos.set(S.x,S.y,S.z);const y=Math.max(groundAt(S.x,S.z,S.y),colTopAt(S.x,S.z,S.y,1.4));P.pos.set(S.x,y,S.z);P.vel.set(0,0,0);P.vy=0;P.face=camYawV+PI;F.H.root.visible=true;camYaw=camYawV;camPitch=camPitchV=.3}}
function m1SpecTick(){if(!M1S.on)return;if(!SHOW.on||!G.free){m1Spec(false);return}const S=M1S.sp,P=FIGHTERS[0].P;M1S.B=[SHX-400,SHOW.end+400,SHZ-500,SHOW.zEnd+300];
  P.pos.set(clamp(S.x,20001,59999),0,S.z);P.vel.set(0,0,0);P.vy=0;FIGHTERS[0].H.root.visible=false}
{const st=document.createElement('style');st.textContent='#m1s{display:none;position:fixed;top:calc(var(--sat,0px) + 14px);left:calc(50% + 70px);z-index:7;padding:8px 14px;border-radius:18px;font:800 14px sans-serif;color:#fff;background:#000a;border:2px solid #ffffffb0;touch-action:manipulation;user-select:none}body.showroom.playing #m1s{display:block}';document.head.appendChild(st);
  const b=document.createElement('button');b.id='m1s';b.textContent='관전';document.body.appendChild(b);b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();m1Spec(!M1S.on)})}

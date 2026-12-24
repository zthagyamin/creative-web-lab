export const WORKS=[
 {id:'stone',n:'01',name:'悬石',en:'Stone, suspended',pos:[-13,0,-2],material:'矿物颗粒 / 切割石面',movement:'断裂、悬置、聚合',statement:'把一道裂隙，留给穿过它的光。',body:'完整的圆环被分成十一段。它们之间的距离，使坚硬的石材显得轻盈。沿着作品侧面移动，切口与内部空隙会逐渐显露；引发共振时，断片向外舒展，再缓缓归于原位。',react:'按住，让断片舒展 ↗',detail:'查看细节：断裂切口 ↗',note:'按住响应圆环或 Space，让断片舒展；松开后缓慢归位。',detailOffset:[1.3,2.1,.4]},
 {id:'fold',n:'02',name:'折返',en:'A line returning',pos:[2,0,-20],material:'拉丝铝 / 抛光边缘',movement:'扭转、反射、回环',statement:'金属转过一个弯，光便有了方向。',body:'一条有厚度的金属带在空间里反复折返。表面以宽而柔的反射呈现弧度，边缘留下细窄的光。改变观看角度，前后的交叠便会重组。让光扫过作品，可以看清折面如何把同一束光分开。',react:'按住，让光扫过折面 ↗',detail:'查看细节：折带边缘 ↗',note:'按住响应圆环或 Space，让光扫过折面；松开后回到原方向。',detailOffset:[1.9,1.3,.5]},
 {id:'breath',n:'03',name:'息膜',en:'An almost breath',pos:[17,0,-3],material:'柔性薄膜 / 柔光表层',movement:'起伏、舒张、回弹',statement:'看不见的气流，借一个表面呼吸。',body:'三片薄膜围成一处没有被封闭的内部。褶皱以不同的节奏起伏，边缘比中心更容易被气流推动。靠近观察，或施加一阵气流，便能看到形变沿着表面传播；停止操作后，它回到安静的呼吸。',react:'按住，推动一阵气流 ↗',detail:'查看细节：薄膜褶皱 ↗',note:'按住响应圆环或 Space，推动薄膜气流；松开后平息。这是艺术化形变。',detailOffset:[.5,1.3,1.4]}
];
export const START={x:2,z:18};
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function nearestWork(x,z,works=WORKS){let work=null,distance=Infinity;for(const w of works){const d=Math.hypot(x-w.pos[0],z-w.pos[2]);if(d<distance){distance=d;work=w;}}return {work,distance};}
export function moveObserver(p,v,keys,yaw,dt){
 const forward=Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown'));
 const side=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'));
 const len=Math.hypot(forward,side)||1,speed=7.2;
 const tx=(-Math.sin(yaw)*forward+Math.cos(yaw)*side)/len*speed;
 const tz=(-Math.cos(yaw)*forward-Math.sin(yaw)*side)/len*speed;
 const t=1-Math.exp(-(forward||side?10:12)*dt);v.x+=(tx-v.x)*t;v.z+=(tz-v.z)*t;
 p.x=clamp(p.x+v.x*dt,-32,32);p.z=clamp(p.z+v.z*dt,-32,22);
 // Soft radial exclusion keeps the observer outside the sculpture, with tangent movement intact.
 for(const w of WORKS){const dx=p.x-w.pos[0],dz=p.z-w.pos[2],d=Math.hypot(dx,dz);if(d<4.9){const r=4.9/(d||1);p.x=w.pos[0]+(dx||1)*r;p.z=w.pos[2]+dz*r;}}
 return Math.hypot(v.x,v.z);
}

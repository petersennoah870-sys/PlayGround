import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const canvas = document.querySelector('#game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
scene.background = new THREE.Color('#b88b80');
scene.fog = new THREE.FogExp2('#b88b80', 0.0027);
const camera = new THREE.PerspectiveCamera(57, innerWidth / innerHeight, 0.1, 700);
const clock = new THREE.Clock();
const hemi = new THREE.HemisphereLight(0xb7dbdc, 0x553e36, 2.05); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffc49b, 3.5); sun.position.set(-90, 120, 40); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.camera.left = -150; sun.shadow.camera.right = 150; sun.shadow.camera.top = 150; sun.shadow.camera.bottom = -150; sun.shadow.bias = -.00015; scene.add(sun);
const fill = new THREE.DirectionalLight(0x6bc9cd, 1.15); fill.position.set(80, 34, -100); scene.add(fill);

const mat = (color, roughness=.8, metalness=0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
const asphalt = mat('#313d3e', .94), sidewalk = mat('#b0a49a'), curbMat = mat('#d4c8b7'), lineMat = mat('#d8c5a0'), waterMat = new THREE.MeshStandardMaterial({color:'#355c64', roughness:.28, metalness:.22});
const boxGeo = new THREE.BoxGeometry(1,1,1);
function box(parent, name, position, scale, material, cast=true, receive=true){const mesh=new THREE.Mesh(boxGeo,material);mesh.name=name;mesh.position.set(...position);mesh.scale.set(...scale);mesh.castShadow=cast;mesh.receiveShadow=receive;parent.add(mesh);return mesh;}
function seeded(seed){return ()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};}
const random=seeded(80624);

// Warm coastal district, built from a compact street grid.
const ground = new THREE.Mesh(new THREE.PlaneGeometry(520,520), mat('#797b6d')); ground.rotation.x=-Math.PI/2; ground.position.y=-.13; ground.receiveShadow=true; scene.add(ground);
const water=new THREE.Mesh(new THREE.PlaneGeometry(260,520,36,50),waterMat);water.rotation.x=-Math.PI/2;water.position.set(-245,-.2,0);scene.add(water);
const shore=box(scene,'shoreline',[-113,-.05,0],[2,.35,520],mat('#c4ad91')); shore.receiveShadow=true;
const roadCenters=[]; for(let p=-108;p<=108;p+=36) roadCenters.push(p);
for(const x of roadCenters){box(scene,'cross street',[x,.005,0],[11,.12,240],asphalt,false);box(scene,'sidewalk',[x-7,.09,0],[2,.18,240],sidewalk,false);box(scene,'sidewalk',[x+7,.09,0],[2,.18,240],sidewalk,false);for(let z=-112;z<112;z+=11)box(scene,'lane dash',[x,.075,z],[.16,.025,4.6],lineMat,false,false);}
for(const z of roadCenters){box(scene,'avenue',[0,.005,z],[240,.12,11],asphalt,false);box(scene,'sidewalk',[0,.09,z-7],[240,.18,2],sidewalk,false);box(scene,'sidewalk',[0,.09,z+7],[240,.18,2],sidewalk,false);for(let x=-112;x<112;x+=11)box(scene,'lane dash',[x,.075,z],[4.6,.025,.16],lineMat,false,false);}
// Crosswalks and corner paving
for(const x of roadCenters)for(const z of roadCenters){for(let n=-3;n<=3;n++)for(const axis of [-1,1]){box(scene,'crosswalk',[x+n*1.15,.083,z+axis*5.1],[.72,.035,1.15],mat('#d4c8b7'),false,false);box(scene,'crosswalk',[x+axis*5.1,.083,z+n*1.15],[1.15,.035,.72],mat('#d4c8b7'),false,false);}}

// City blocks, painted facades, lit windows, shops and roof details.
const facades=['#c88770','#d8b69a','#94a99f','#d5c38f','#b6a9a0','#d77f68','#859a9c','#dbc5a8'];
const windowMats=['#f2bd84','#abcac0','#546a6e','#f3d5a4'].map((c,i)=>new THREE.MeshStandardMaterial({color:c,emissive:i===0||i===3?c:'#000000',emissiveIntensity:i===0||i===3?.17:0,roughness:.43}));
const buildingMats=facades.map(c=>mat(c,.87));
const cityBounds=[];
for(let gx=0;gx<6;gx++)for(let gz=0;gz<6;gz++){
 const bx=-90+gx*36,bz=-90+gz*36; if(Math.abs(bx)<22&&Math.abs(bz)<22)continue;
 const width=17+random()*8, depth=16+random()*8, floors=2+Math.floor(random()*8), h=floors*(3+random()*.25);
 const bmat=buildingMats[Math.floor(random()*buildingMats.length)];
 const building=new THREE.Group();building.position.set(bx,0,bz);scene.add(building);
 const body=box(building,'building',[0,h/2,0],[width,h,depth],bmat,true,true);body.castShadow=true;
 // Facade ledges and parapet
 box(building,'roof parapet',[0,h+.35,0],[width+.5,.5,depth+.5],mat('#a99585'),true,true);
 box(building,'base trim',[0,.62,0],[width+.3,.38,depth+.3],mat('#ded0b9'),false,true);
 // Recessed-looking facade windows on the two street-facing sides.
 const cols=Math.max(2,Math.floor(width/3.4)), rows=Math.min(floors,8);
 for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
   const ww=1.08, wh=1.3, yy=1.55+row*3.05, xx=-width/2+1.9+col*((width-3.8)/Math.max(1,cols-1));
   const wm=windowMats[Math.floor(random()*windowMats.length)];
   box(building,'window',[xx,yy,depth/2+.012],[ww,wh,.05],wm,false,false);
   box(building,'window',[xx,yy,-depth/2-.012],[ww,wh,.05],wm,false,false);
   const sideCols=Math.max(1,Math.floor(depth/4));
   for(const side of [-1,1]){const zz=-depth/2+2+col%sideCols*((depth-4)/Math.max(1,sideCols-1));if(col<sideCols)box(building,'side window',[side*(width/2+.012),yy,zz],[.05,wh,ww],wm,false,false);}
 }
 if(random()>.47){const tank=new THREE.Mesh(new THREE.CylinderGeometry(1.2,1.2,2.4,12),mat('#b8b8a8'));tank.position.set(width*.22,h+1.5,-depth*.2);tank.castShadow=true;building.add(tank);}
 // colorful storefront canopy
 if(random()>.34){const aw=width*.68;box(building,'awning',[0,2.75,depth/2+.55],[aw,.24,1.2],mat(random()>.5?'#df836c':'#e5cfac'));box(building,'shop glass',[0,1.65,depth/2+.08],[aw*.84,1.5,.09],windowMats[1],false,false);}
 cityBounds.push({x:bx,z:bz,w:width,d:depth});
}
// Decorative trees with bending fronds.
const trunkMat=mat('#735848'), leafMat=mat('#355b4c'), leafLight=mat('#54775c');
function palm(x,z,s=1){const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.17*s,.3*s,5.4*s,7),trunkMat);trunk.position.y=2.7*s;trunk.castShadow=true;g.add(trunk);for(let i=0;i<8;i++){const a=i*Math.PI/4;const leaf=new THREE.Mesh(new THREE.ConeGeometry(.36*s,4*s,5),i%3?leafMat:leafLight);leaf.position.set(Math.cos(a)*1.35*s,5.3*s-Math.abs(Math.cos(a))*.5*s,Math.sin(a)*1.35*s);leaf.rotation.z=-Math.cos(a)*.68;leaf.rotation.x=Math.sin(a)*.68;leaf.rotation.y=a;leaf.castShadow=true;g.add(leaf);}return g;}
for(let z=-110;z<=110;z+=18){palm(-109,z,.85+random()*.35);palm(111,z,.8+random()*.4);}
for(const z of [-75,-39,33,69])for(const x of [-75,-39,33,69]){palm(x,z,1.05);}
// street lamps and small glowing heads
const lampMat=mat('#354044',.35,.65), glowMat=new THREE.MeshStandardMaterial({color:'#ffd9a4',emissive:'#ffb76d',emissiveIntensity:2});
for(const z of roadCenters)for(const x of roadCenters){for(const s of [-1,1]){const pole=new THREE.Mesh(new THREE.CylinderGeometry(.075,.12,5.8,7),lampMat);pole.position.set(x+s*8,2.9,z+8);scene.add(pole);box(scene,'lamp arm',[x+s*8.45,5.65,z+8],[.9,.11,.12],lampMat,false);const bulb=new THREE.Mesh(new THREE.SphereGeometry(.17,8,6),glowMat);bulb.position.set(x+s*8.8,5.6,z+8);scene.add(bulb);}}
// distant sunset disk and lightly layered clouds
const sunDisk=new THREE.Mesh(new THREE.CircleGeometry(21,48),new THREE.MeshBasicMaterial({color:'#ffd2a0',transparent:true,opacity:.8,depthWrite:false}));sunDisk.position.set(-82,52,-210);sunDisk.lookAt(0,25,0);scene.add(sunDisk);

// Playable coupe with readable body details and moving wheels.
const car=new THREE.Group();scene.add(car);car.position.set(5,0,4);car.rotation.y=-Math.PI/2;
const carPaint=new THREE.MeshStandardMaterial({color:'#c94f48',roughness:.27,metalness:.45});
const glass=new THREE.MeshPhysicalMaterial({color:'#263d43',roughness:.15,metalness:.25,transparent:true,opacity:.92});
const chrome=mat('#b8c8c5',.22,.82), tireMat=mat('#151b1b',.92), lightMat=new THREE.MeshStandardMaterial({color:'#fff1cb',emissive:'#ffe1a1',emissiveIntensity:1.6});
box(car,'lower chassis',[0,.7,0],[2.18,.55,4.5],carPaint);
const hood=box(car,'hood',[0,1.04,-1.35],[2.06,.28,1.65],carPaint);hood.castShadow=true;
box(car,'trunk',[0,1.03,1.65],[2.05,.28,1.08],carPaint);
box(car,'roof',[0,1.9,.15],[1.72,.88,2.1],carPaint);
// windshield and rear glass
const wind=box(car,'windshield',[0,1.77,-.97],[1.62,.68,.06],glass,false);wind.rotation.x=-.28;
const rearGlass=box(car,'rear glass',[0,1.77,1.23],[1.62,.65,.06],glass,false);rearGlass.rotation.x=.28;
for(const x of [-.87,.87])for(const z of [-.96,1.22])box(car,'pillar',[x,1.72,z],[.11,.9,.13],chrome,false);
for(const x of [-.99,.99]){box(car,'door',[x,1.18,.08],[.09,.66,1.55],carPaint);box(car,'side glass',[x*1.01,1.76,.08],[.035,.56,1.6],glass,false);box(car,'mirror',[x*1.18,1.72,-.62],[.22,.17,.3],carPaint);box(car,'headlamp',[x*.78,.95,-2.28],[.43,.27,.06],lightMat,false);box(car,'taillight',[x*.78,.97,2.27],[.42,.28,.06],mat('#ed5449'),false);}
box(car,'front grille',[0,.78,-2.29],[.65,.23,.06],chrome,false);box(car,'front bumper',[0,.54,-2.31],[2.12,.13,.15],chrome);box(car,'rear bumper',[0,.55,2.3],[2.12,.13,.15],chrome);
const wheels=[];for(const x of [-1.08,1.08])for(const z of [-1.48,1.48]){const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.43,.43,.24,18),tireMat);wheel.rotation.z=Math.PI/2;wheel.position.set(x,.53,z);wheel.castShadow=true;car.add(wheel);const hub=new THREE.Mesh(new THREE.CylinderGeometry(.22,.22,.255,12),chrome);hub.rotation.z=Math.PI/2;hub.position.copy(wheel.position);car.add(hub);wheels.push(wheel);}
// driver silhouette visible through windshield
const driver=new THREE.Group();driver.position.set(0,1.2,.15);car.add(driver);const driverMat=mat('#dfad88'), shirtMat=mat('#283c3d');const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.27,.55,4,8),shirtMat);torso.position.y=.46;driver.add(torso);const head=new THREE.Mesh(new THREE.SphereGeometry(.22,12,10),driverMat);head.position.set(0,.94,-.07);driver.add(head);

// Third-person avatar with articulated limbs and a looping walk/run cycle.
const avatar=new THREE.Group();scene.add(avatar);avatar.position.set(1.5,0,1.8);
const skin=mat('#c99170'), jacket=mat('#d9d1c3'), pants=mat('#26383a'), shoe=mat('#e8d8c5');
function limb(parent, material, length, radius, x,y,z){const pivot=new THREE.Group();pivot.position.set(x,y,z);parent.add(pivot);const mesh=new THREE.Mesh(new THREE.CapsuleGeometry(radius,length-radius*2,4,8),material);mesh.position.y=-length/2;mesh.castShadow=true;pivot.add(mesh);return pivot;}
const torsoMesh=new THREE.Mesh(new THREE.CapsuleGeometry(.33,.48,5,10),jacket);torsoMesh.position.y=1.27;torsoMesh.castShadow=true;avatar.add(torsoMesh);
const neck=new THREE.Mesh(new THREE.CylinderGeometry(.11,.13,.18,8),skin);neck.position.y=1.68;avatar.add(neck);const avatarHead=new THREE.Mesh(new THREE.SphereGeometry(.24,14,12),skin);avatarHead.position.set(0,1.91,0);avatarHead.castShadow=true;avatar.add(avatarHead);
const hair=new THREE.Mesh(new THREE.SphereGeometry(.245,12,8,0,Math.PI*2,0,Math.PI*.55),mat('#322d2a'));hair.position.set(0,2,.01);avatar.add(hair);
const arms=[limb(avatar,jacket,.66,.13,-.4,1.48,0),limb(avatar,jacket,.66,.13,.4,1.48,0)];const legs=[limb(avatar,pants,.76,.16,-.19,.93,0),limb(avatar,pants,.76,.16,.19,.93,0)];
for(const leg of legs){const foot=new THREE.Mesh(new THREE.BoxGeometry(.25,.14,.4),shoe);foot.position.set(0,-.69,-.08);foot.castShadow=true;leg.add(foot);}

// Marina goal marker; the bright ring and beacon react to proximity.
const goal=new THREE.Group();goal.position.set(95,0,-94);scene.add(goal);
const ringMat=new THREE.MeshBasicMaterial({color:'#f4a080',transparent:true,opacity:.88,side:THREE.DoubleSide});const ring=new THREE.Mesh(new THREE.TorusGeometry(4,.22,8,48),ringMat);ring.rotation.x=Math.PI/2;ring.position.y=.2;goal.add(ring);
const beacon=new THREE.Mesh(new THREE.CylinderGeometry(.16,.16,16,8,1,true),new THREE.MeshBasicMaterial({color:'#f39a7e',transparent:true,opacity:.26,depthWrite:false}));beacon.position.y=8;goal.add(beacon);
const goalTop=new THREE.Mesh(new THREE.ConeGeometry(.48,1,8),new THREE.MeshBasicMaterial({color:'#ffc4a2'}));goalTop.position.y=16.5;goal.add(goalTop);

// HUD minimap: simplified street map follows player position.
const mapCanvas=document.querySelector('#minimap'), mapCtx=mapCanvas.getContext('2d');
function drawMap(){const c=mapCtx,w=mapCanvas.width,h=mapCanvas.height,scale=.58;c.clearRect(0,0,w,h);c.fillStyle='#15282c';c.fillRect(0,0,w,h);c.save();c.translate(w/2,h/2);c.rotate(-avatar.rotation.y);c.translate(-avatar.position.x*scale,-avatar.position.z*scale);c.fillStyle='#28505a';c.fillRect(-250*scale,-260*scale,110*scale,520*scale);c.fillStyle='#66736e';for(const x of roadCenters){c.fillRect(x*scale-3.2, -250*scale,6.4,500*scale);}for(const z of roadCenters)c.fillRect(-250*scale,z*scale-3.2,500*scale,6.4);c.fillStyle='#827f70';for(const b of cityBounds)c.fillRect((b.x-b.w/2)*scale,(b.z-b.d/2)*scale,b.w*scale,b.d*scale);c.restore();const gx=w/2+(goal.position.x-avatar.position.x)*scale,gz=h/2+(goal.position.z-avatar.position.z)*scale;c.fillStyle='#f4977c';c.beginPath();c.arc(gx,gz,4,0,Math.PI*2);c.fill();c.fillStyle='#fff';c.beginPath();c.moveTo(w/2,h/2-6);c.lineTo(w/2-4,h/2+4);c.lineTo(w/2+4,h/2+4);c.closePath();c.fill();}

const keys={};let pointerDown=false,lastX=0,lastY=0,yaw=0,cameraPitch=.14,inCar=false,velocity=0,steer=0,started=false,missionDone=false,elapsed=0;
const prompt=document.querySelector('#prompt'),drivingHud=document.querySelector('#driving-hud'),speedEl=document.querySelector('#speed-value'),controls=document.querySelector('#controls-hint'),mobileControls=document.querySelector('#mobile-controls');
addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(e.key.toLowerCase()))e.preventDefault();if(e.key.toLowerCase()==='e')toggleVehicle();});
addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
canvas.addEventListener('pointerdown',e=>{pointerDown=true;lastX=e.clientX;lastY=e.clientY;canvas.setPointerCapture?.(e.pointerId);});
canvas.addEventListener('pointerup',()=>pointerDown=false);
canvas.addEventListener('pointermove',e=>{if(pointerDown){yaw-=(e.clientX-lastX)*.004;cameraPitch=THREE.MathUtils.clamp(cameraPitch+(e.clientY-lastY)*.002,-.1,.52);lastX=e.clientX;lastY=e.clientY;}});
function toggleVehicle(){if(!started)return;if(!inCar&&avatar.position.distanceTo(car.position)<4.6){inCar=true;avatar.visible=false;prompt.classList.remove('show');drivingHud.classList.add('active');controls.innerHTML='<span>W A S D</span> DRIVE <i></i><span>SPACE</span> BRAKE <i></i><span>E</span> EXIT';}else if(inCar){inCar=false;avatar.visible=true;avatar.position.set(car.position.x+Math.cos(car.rotation.y)*2.3,0,car.position.z-Math.sin(car.rotation.y)*2.3);yaw=car.rotation.y;drivingHud.classList.remove('active');controls.innerHTML='<span>W A S D</span> MOVE <i></i><span>SHIFT</span> SPRINT <i></i><span>E</span> ENTER CAR';}}

function collides(x,z){return cityBounds.some(b=>Math.abs(x-b.x)<b.w/2+1&&Math.abs(z-b.z)<b.d/2+1);}
function update(dt){elapsed+=dt;const moving=keys.w||keys.arrowup||keys.s||keys.arrowdown||keys.a||keys.arrowleft||keys.d||keys.arrowright;
 if(inCar){const throttle=(keys.w||keys.arrowup?1:0)-(keys.s||keys.arrowdown?1:0);const steerInput=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0);const braking=keys[' '];velocity+=throttle*dt*17;velocity*=Math.pow(braking?.91:.986,dt*60);velocity=THREE.MathUtils.clamp(velocity,-11,35);steer=THREE.MathUtils.damp(steer,steerInput,.09,dt);if(Math.abs(velocity)>.5)car.rotation.y-=steer*dt*velocity*.038;const nx=car.position.x+Math.sin(car.rotation.y)*velocity*dt,nz=car.position.z+Math.cos(car.rotation.y)*velocity*dt;if(!collides(nx,nz)&&Math.abs(nx)<119&&Math.abs(nz)<119){car.position.x=nx;car.position.z=nz;}else velocity*=-.2;wheels.forEach(w=>w.rotation.x+=velocity*dt*1.9);speedEl.textContent=String(Math.round(Math.abs(velocity)*3.6)).padStart(3,'0');}
 else if(started){let ix=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0),iz=(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0);const length=Math.hypot(ix,iz);if(length){ix/=length;iz/=length;const dirX=ix*Math.cos(yaw)-iz*Math.sin(yaw),dirZ=-ix*Math.sin(yaw)-iz*Math.cos(yaw);const speed=keys.shift?8:4.5;const nx=avatar.position.x+dirX*speed*dt,nz=avatar.position.z+dirZ*speed*dt;if(!collides(nx,nz)){avatar.position.x=nx;avatar.position.z=nz;}avatar.rotation.y=Math.atan2(dirX,dirZ);legs[0].rotation.x=Math.sin(elapsed*(keys.shift?13:9))*0.62;legs[1].rotation.x=-legs[0].rotation.x;arms[0].rotation.x=-legs[0].rotation.x*.65;arms[1].rotation.x=-legs[1].rotation.x*.65;torsoMesh.position.y=1.27+Math.abs(Math.sin(elapsed*9))*.035;}else{legs.forEach(l=>l.rotation.x=THREE.MathUtils.damp(l.rotation.x,0,8,dt));arms.forEach(a=>a.rotation.x=THREE.MathUtils.damp(a.rotation.x,0,8,dt));}}
 const p=inCar?car.position:avatar.position;const carNear=!inCar&&avatar.position.distanceTo(car.position)<5.4;prompt.classList.toggle('show',carNear&&started);if(!inCar)speedEl.textContent='000';
 const cameraYaw=inCar?car.rotation.y:yaw;const target=new THREE.Vector3(p.x, inCar?1.4:1.35,p.z);const distance=inCar?10.5:7.4;const desired=new THREE.Vector3(target.x-Math.sin(cameraYaw)*distance, target.y+(inCar?3.1:2.35)+cameraPitch*4,target.z-Math.cos(cameraYaw)*distance);camera.position.lerp(desired,1-Math.pow(.001,dt));camera.lookAt(target.x,target.y+.22,target.z);
 ring.position.y=.22+Math.sin(elapsed*2.2)*.12;ring.rotation.z=elapsed*.35;goalTop.position.y=16.5+Math.sin(elapsed*2)*.4;
 const distanceGoal=p.distanceTo(goal.position);if(distanceGoal<7&&!missionDone){missionDone=true;document.querySelector('#toast').classList.add('show');document.querySelector('.objective strong').textContent='Marina reached';document.querySelector('.objective>b').textContent='COMPLETE';setTimeout(()=>document.querySelector('#toast').classList.remove('show'),3800);}
 drawMap();
}
function render(){requestAnimationFrame(render);const dt=Math.min(clock.getDelta(),.05);update(dt);renderer.render(scene,camera);}
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));});

// Touch controls mirror keyboard inputs for mobile play.
document.querySelectorAll('.dpad button').forEach(btn=>{const key=btn.dataset.key;btn.addEventListener('pointerdown',e=>{e.preventDefault();keys[key]=true;btn.setPointerCapture(e.pointerId);});for(const ev of ['pointerup','pointercancel','lostpointercapture'])btn.addEventListener(ev,()=>keys[key]=false);});
document.querySelector('[data-action="sprint"]').addEventListener('pointerdown',e=>{e.preventDefault();keys.shift=true;});document.querySelector('[data-action="sprint"]').addEventListener('pointerup',()=>keys.shift=false);
document.querySelector('[data-action="enter"]').addEventListener('pointerdown',e=>{e.preventDefault();toggleVehicle();});
document.querySelector('#sound-toggle').addEventListener('click',e=>{const button=e.currentTarget;const off=button.dataset.off==='1';button.dataset.off=off?'0':'1';button.innerHTML=off?'♫ <span>SOUND ON</span>':'♫ <span>SOUND OFF</span>';});
document.querySelector('#start-button').addEventListener('click',()=>{started=true;document.querySelector('#game-shell').classList.add('playing');document.querySelector('#start-screen').classList.add('hidden');mobileControls.classList.add('active');canvas.focus();});
// First render is withheld until the procedural world and WebGL renderer are ready.
renderer.render(scene,camera);drawMap();document.querySelector('#loading').classList.add('done');render();

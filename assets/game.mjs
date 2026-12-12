// CONFIG · Always load the bundled MIT-licensed Three.js module directly for instant zero-CDN startup anywhere.
try { const g0=document.getElementById("go");if(g0&&g0.disabled&&!window.__preFetch)g0.textContent="载入引擎…";await boot(await import("./three.mjs")); }
catch(error){document.querySelector("#msg").textContent="启动失败，请使用支持 WebGL 2 的浏览器并开启图形加速。";console.error(error);}
async function boot(T){
const C={length:20,segments:14,width:7,drift:140,weather:240,cruise:35,fast:50,slow:14,radius:.43,cloudSteps:8,depth:34,nearCount:920,smallCount:425};
const el=id=>document.getElementById(id), clamp=T.MathUtils.clamp, mod=T.MathUtils.euclideanModulo, tau=2*Math.PI;
const assetUrl=s=>s.startsWith('./')?s:('data:image/webp;base64,'+s);
const _sharedTexLoader=new T.TextureLoader();
async function loadImgTex(s){
 const p=window.__preFetch&&s.startsWith('./')?window.__preFetch.get(s):null;
 if(p){const blob=await p,u=URL.createObjectURL(blob);try{return await _sharedTexLoader.loadAsync(u);}finally{URL.revokeObjectURL(u);}}
 return _sharedTexLoader.loadAsync(assetUrl(s));
}
const ease=(rate,dt)=>1-Math.exp(-rate*dt);
const hash=n=>{let a=Math.imul(n^(n>>>16),0x45d9f3b);a=Math.imul(a^(a>>>16),0x45d9f3b);return ((a^(a>>>16))>>>0)/4294967296};
const center=s=>12.3*Math.sin(s/66)+6.2*Math.sin(s/39);
const slope=s=>12.3/66*Math.cos(s/66)+6.2/39*Math.cos(s/39);
function height(x,s){const edge=Math.abs(x-center(s));const rise=Math.min(Math.max(0,edge-7),14.5),drop=T.MathUtils.smoothstep(edge,26,56);return Math.max(0,Math.min(1,(edge-3.5)/5))*(.24+.12*Math.sin(s*.065+x)+rise*(.18+.09*Math.sin(s*.035+x*.09)))*(1-.82*drop)-2.4*drop;}
const canvas=el("world"), R=new T.WebGLRenderer({canvas,antialias:true,powerPreference:"high-performance"});
// Inject fast IGN-rotated 4-tap blocker search + 6-tap Poisson PCSS contact-hardening soft shadows (2x faster GPU shading, silky soft penumbra!).
T.ShaderChunk.shadowmap_pars_fragment=T.ShaderChunk.shadowmap_pars_fragment.replace(
 /#elif defined\( SHADOWMAP_TYPE_PCF_SOFT \)[\s\S]*?#elif defined\( SHADOWMAP_TYPE_VSM \)/,
 `#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
  vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
  float pcssAng = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ) * 6.2831853;
  float pcssC = cos( pcssAng ), pcssS = sin( pcssAng );
  mat2 pcssRot = mat2( pcssC, -pcssS, pcssS, pcssC );
  vec2 pDisk[6];
  pDisk[0]=vec2(-0.613,0.617);pDisk[1]=vec2(0.170,-0.040);pDisk[2]=vec2(-0.299,0.791);
  pDisk[3]=vec2(0.645,0.532);pDisk[4]=vec2(-0.481,-0.470);pDisk[5]=vec2(0.556,-0.575);
  vec2 blkR = texelSize * 6.0;
  float blkSum = 0.0, blkCnt = 0.0;
  for ( int i = 0; i < 4; i++ ) {
   float bd = unpackRGBAToDepth( texture2D( shadowMap, shadowCoord.xy + ( pcssRot * pDisk[i] ) * blkR ) );
   if ( bd < shadowCoord.z ) { blkSum += bd; blkCnt += 1.0; }
  }
  if ( blkCnt < 0.5 ) {
   shadow = 1.0;
  } else {
   float avgBlk = blkSum / blkCnt;
   float penumbra = clamp( ( shadowCoord.z - avgBlk ) * 86.0, 1.1, 6.2 );
   vec2 filtR = texelSize * penumbra;
   float pcfSum = 0.0;
   for ( int i = 0; i < 6; i++ ) {
    pcfSum += texture2DCompare( shadowMap, shadowCoord.xy + ( pcssRot * pDisk[i] ) * filtR, shadowCoord.z );
   }
   shadow = pcfSum * ( 1.0 / 6.0 );
  }
 #elif defined( SHADOWMAP_TYPE_VSM )`
);
R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.toneMapping=T.AgXToneMapping;R.toneMappingExposure=1.12;R.outputColorSpace=T.SRGBColorSpace;
const scene=new T.Scene(),cam=new T.PerspectiveCamera(62,1,.1,1080), land=new T.Group(), castleEstate=new T.Group(), millEstate=new T.Group(), estateRight=new T.Group();
estateRight.position.x=5;millEstate.add(estateRight);scene.add(land,castleEstate,millEstate);
const vec=()=>new T.Vector3(), V=(x,y,z)=>new T.Vector3(x,y,z), col=n=>new T.Color(n);
const box=new T.BoxGeometry(1,1,1),cone=new T.ConeGeometry(1,1,8),rock=new T.IcosahedronGeometry(1,0),cyl=new T.CylinderGeometry(1,1,1,12);
const paint=new Map();function material(color){if(!paint.has(color))paint.set(color,new T.MeshStandardMaterial({color,roughness:.91}));return paint.get(color);}
function part(parent,g,color,x,y,z,sx,sy,sz){const m=new T.Mesh(g,material(color));m.position.set(x,y,z);m.scale.set(sx,sy,sz);parent.add(m);return m;}
const hemi=new T.HemisphereLight(0xbfe4ff,0xa3ac70,.85),sun=new T.DirectionalLight(0xffedd2,2.6);scene.add(hemi,sun,sun.target);sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-34,right:34,top:56,bottom:-18,near:1,far:175});sun.shadow.camera.updateProjectionMatrix();const shadowRes=matchMedia('(pointer:coarse)').matches?1024:2048;sun.shadow.mapSize.set(shadowRes,shadowRes);sun.shadow.normalBias=.028;sun.shadow.bias=-.00018;
scene.fog=new T.FogExp2(0xa7c6c4,.004);
part(land,box,"#81a753",0,-7,-230,680,8,760);
const fort=new T.Group();castleEstate.add(fort);fort.position.set(-74,0,-217);
const castleCrag=part(fort,new T.IcosahedronGeometry(1,2),"#8a9088",0,-2,0,37,40,27);part(fort,new T.IcosahedronGeometry(1,1),"#a3a187",0,23,0,28,12,19);
for(const [x,y,z,w,h] of [[0,42,0,7,25],[-13,37,2,4,15],[12,38,-2,5,19],[6,36,7,3,11]]){part(fort,cyl,"#dbc7a1",x,y,z,w,h,w);part(fort,cone,"#905140",x,y+h/2+4,z,w*1.24,8,w*1.24);for(let j=-1;j<=1;j++)part(fort,box,"#374c52",x+j*w*.5,y+h*.22,z+w*.94,.65,3,.3);}
part(fort,box,"#c6b594",0,36,1,27,6,5);for(let i=-6;i<=6;i++)part(fort,box,"#dfd3a6",i*2,40,3,1.25,2,1.3);
const arm=new T.Group();fort.add(arm);arm.position.set(0,62,0);part(arm,new T.TorusGeometry(3.9,.26,6,32),"#cf9640",0,0,0,1,1,1);part(arm,rock,"#ffe5a0",0,0,0,1.4,1.4,1.4);
// Fast 512x512 dirt, packed clay & river-pebble road base (4x faster CPU startup; Poly Haven CC0 roadNor/roadRough supply crisp micro-detail!).
const temp=document.createElement("canvas");temp.width=temp.height=512;const ctx=temp.getContext("2d");ctx.fillStyle="#c49760";ctx.fillRect(0,0,512,512);
for(let i=0;i<9000;i++){const r=hash(i*5+3);ctx.fillStyle=r<.40?"#66432828":r<.76?"#fae6be32":"#8770522c";const sz=.7+hash(i*5+2)*1.6;ctx.fillRect(hash(i*5)*512,hash(i*5+1)*512,sz,sz*(.68+.64*hash(i*5+4)));}
for(let i=0;i<900;i++){const x=hash(i*7+11)*512,y=hash(i*7+13)*512,rad=.6+hash(i*7+17)*1.5;ctx.fillStyle=i%5===0?"#eee0be68":i%3?"#7a674f58":"#d6bf9558";ctx.beginPath();ctx.arc(x,y,rad,0,tau);ctx.fill();}
for(const x of [156,356]){
 const band=ctx.createLinearGradient(x-28,0,x+28,0);band.addColorStop(0,"#ae834f00");band.addColorStop(.5,"#94693b52");band.addColorStop(1,"#ae834f00");ctx.fillStyle=band;ctx.fillRect(x-28,0,56,512);}
const dirt=ctx.getImageData(0,0,512,512);
for(let y=0;y<512;y++)for(let x=0;x<512;x++){
 const v=y*tau/512,noise=hash(x*3781+y*17),edge=Math.min(x,511-x);
 const drift=6.8*Math.sin(v)+4.2*Math.sin(v*3+x*.006);
 const rut=Math.exp(-((Math.abs(x-256-drift)-98)**2)/620);
 const centerGrass=Math.exp(-((x-248-drift)**2)/340)*(.5+.5*Math.cos(v+Math.sin(2*v)));
 const bank=1-T.MathUtils.smoothstep(edge,6,48+12*Math.sin(v*2)+14*noise);
 const i=(y*512+x)*4;
 for(let c=0;c<3;c++)dirt.data[i+c]=Math.round(dirt.data[i+c]*(1-.08*centerGrass)+rut*[14,15,13][c]+bank*[-44,4,-8][c]);
 dirt.data[i+3]=Math.round(255*T.MathUtils.smoothstep(edge+1.5,0,14+10*noise+6*Math.sin(v*2)+4*Math.cos(v*5)));
}
ctx.putImageData(dirt,0,0);
const tex=new T.CanvasTexture(temp);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=Math.min(8,R.capabilities.getMaxAnisotropy());
// Fast 512x512 painterly alpine meadow turf albedo (4x faster startup).
const turfCv=document.createElement("canvas");turfCv.width=turfCv.height=512;const tctx=turfCv.getContext("2d");
tctx.fillStyle="#d8dfc6";tctx.fillRect(0,0,512,512);
for(let i=0;i<6000;i++){
 const x=hash(i*11+5)*512,y=hash(i*13+7)*512,ang=(hash(i*17+3)-.5)*1.5,len=2+hash(i*19+9)*5,r=hash(i*23+1);
 tctx.strokeStyle=r<.30?"rgba(68,104,46,.36)":r<.62?"rgba(120,154,72,.34)":r<.86?"rgba(178,190,104,.30)":"rgba(112,92,58,.26)";
 tctx.lineWidth=.7+hash(i*29)*.8;tctx.beginPath();tctx.moveTo(x,y);tctx.lineTo(x+Math.sin(ang)*len,y-Math.cos(ang)*len);tctx.stroke();
}
for(let i=0;i<1000;i++){
 const x=hash(i*31+2)*512,y=hash(i*37+4)*512,rad=.6+hash(i*41)*1.2;
 tctx.fillStyle=i%4===0?"rgba(232,222,138,.26)":i%3?"rgba(84,120,54,.26)":"rgba(164,176,220,.20)";tctx.beginPath();tctx.arc(x,y,rad,0,tau);tctx.fill();
}
const turfTex=new T.CanvasTexture(turfCv);turfTex.colorSpace=T.SRGBColorSpace;turfTex.wrapS=turfTex.wrapT=T.RepeatWrapping;turfTex.anisotropy=Math.min(8,R.capabilities.getMaxAnisotropy());
const strip=new T.Group();scene.add(strip);const segs=C.segments,rows=segs*8+1;
function ribbon(xs,road){const pos=new Float32Array(rows*xs.length*3),uv=[],idx=[],colors=[];
 for(let i=0;i<rows;i++)for(let j=0;j<xs.length;j++){uv.push(j/(xs.length-1),i*.375);let c=col(road?"#ffffff":"#8bc34a");colors.push(c.r,c.g,c.b);if(i&&j){let k=i*xs.length+j;idx.push(k-xs.length-1,k-xs.length,k,k-xs.length-1,k,k-1);}}
 const g=new T.BufferGeometry();g.setAttribute("position",new T.BufferAttribute(pos,3));g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));g.setAttribute("color",new T.Float32BufferAttribute(colors,3));g.setIndex(idx);
 if(!road)g.setAttribute('roadOffset',new T.Float32BufferAttribute(Array.from({length:rows*xs.length},(_,i)=>xs[i%xs.length]),1));
 const m=new T.Mesh(g,new T.MeshStandardMaterial({map:road?tex:null,alphaTest:road?.45:0,vertexColors:true,roughness:road?1:.9,side:T.DoubleSide}));m.frustumCulled=false;m.receiveShadow=true;strip.add(m);
 const meadowColor=col(0),dark=col("#73965b"),light=col("#afba79");
 return chunk=>{const nrmArr=g.attributes.normal?g.attributes.normal.array:null;let nrm=nrmArr;if(!nrm){nrm=new Float32Array(rows*xs.length*3);g.setAttribute("normal",new T.BufferAttribute(nrm,3));}for(let i=0;i<rows;i++){let s=(chunk-1)*20+i*2.5;for(let j=0;j<xs.length;j++){let k=(i*xs.length+j)*3,x=center(s)+xs[j];if(road){x-=Math.sign(xs[j])*(.14+.105*Math.sin(s*.51+j*2)+.05*Math.cos(s*.95-j));pos[k]=x;pos[k+1]=.025;pos[k+2]=20-i*2.5;nrm[k]=0;nrm[k+1]=1;nrm[k+2]=0;}else{const h0=height(x,s);pos[k]=x;pos[k+1]=h0;pos[k+2]=20-i*2.5;const hx=(height(x-.65,s)-height(x+.65,s))/1.3,hz=(height(x,s+.65)-height(x,s-.65))/1.3,inv=1/Math.hypot(hx,1,hz);nrm[k]=hx*inv;nrm[k+1]=inv;nrm[k+2]=hz*inv;const tone=.44+.22*Math.sin(x*.27+s*.069)+.18*Math.cos(x*.079-s*.13)+.13*Math.sin(x*.71+s*.034);meadowColor.lerpColors(dark,light,clamp(tone,0,1));g.attributes.color.setXYZ(k/3,meadowColor.r,meadowColor.g,meadowColor.b);}}}g.attributes.position.needsUpdate=true;g.attributes.normal.needsUpdate=true;if(!road)g.attributes.color.needsUpdate=true;};}
const shoulderOffsets=[-65,-55,-48,-44,-40,-36,-32,-29,-26,-23,-20,-17,-14,-11,-8,-6,-4.7,-3.5,3.5,4.7,6,8,11,14,17,20,23,26,29,32,36,40,44,48,55,65];
const fillRoad=ribbon([-3.5,3.5],true),fillGrass=ribbon(shoulderOffsets,false);
const dummy=new T.Object3D();
function batch(g,color,n){let mesh=new T.InstancedMesh(g,material(color),n);mesh.frustumCulled=false;mesh.castShadow=true;strip.add(mesh);return mesh;}
const crown=new T.IcosahedronGeometry(1,1);
const trunks=batch(cyl,"#755139",168);
const posts=batch(box,"#8a6b48",140),rails=batch(box,"#ae865a",140),trees=batch(crown,"#518453",168),tops=batch(crown,"#76a356",168),boughs=batch(crown,"#689856",168),stones=batch(rock,"#a09d86",112);stones.castShadow=false;
function put(m,i,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0){dummy.position.set(x,y,z);dummy.scale.set(sx,sy,sz);dummy.rotation.set(rx,ry,rz);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix);}
function restock(chunk){meadowOrigin.value=chunk*20;fillRoad(chunk);fillGrass(chunk);
for(let i=0;i<70;i++){const s=(chunk-1)*20+i*4,z=20-i*4;for(let j=0;j<2;j++){const side=j*2-1,x=center(s)+side*4.25,k=i*2+j,h=height(x,s),x2=center(s+4)+side*4.25,h2=height(x2,s+4);
const run=mod(Math.floor(s/4)+j*13,29),clearBridge=Math.abs(mod(s-169+246,492)-246)>10.5,clearDepot=!(j===1&&Math.abs(mod(s-63+133,266)-133)<9.5),keep=run>=11&&run<=26&&clearBridge&&clearDepot&&(j!==0||Math.abs(mod(s-52+133,266)-133)>43),openGate=!keep||run===26;
put(posts,k,x,h+.51,z,keep?.13:0,keep?1.05:0,keep?.14:0);put(rails,k,(x+x2)/2,(h+h2)/2+.76,z-2,openGate?0:.11,openGate?0:.115,openGate?0:Math.hypot(4,x2-x,h2-h),Math.atan2(h2-h,4),-Math.atan2(x2-x,4));}}
placeGrove(chunk);stockWaypoints(chunk);stockPaintedGrass(chunk);stockSward(chunk);
for(let i=0;i<112;i++){let n=(chunk-1)*8+i,s=(chunk-1)*20+Math.floor(i/8)*20+20*hash(n*5),side=i%2?1:-1,off=5.55+11.5*hash(n*5+2),k=.22+hash(n*5+1)*.62;
const wallPhase=mod(s-48+133,266)-133;
if(side<0&&wallPhase>=-35&&wallPhase<=50&&off<8.2)off=8.6+4.5*hash(n*7+3);
if(Math.abs(mod(s-169+246,492)-246)<16)off=Math.max(off,26);
if(side>0&&Math.abs(mod(s-63+133,266)-133)<11.5)off=Math.max(off,18.5);
let x=center(s)+side*off;
put(stones,i,x,surface(x,s)-k*.16,chunk*20-s,k*1.05,k*.58,k*1.32,0,n);}
for(let m of [posts,rails,stones])m.instanceMatrix.needsUpdate=true;stockMeadow(chunk);}
const bike=new T.Group();scene.add(bike);const rubber="#222b31",brass="#d4a14f",bikePaint="#285456",ivory="#e4ddbe",red="#b6452f";
const wheels=[],forkSliders=[];
function bar(parent,color,a,b,width){
 const from=V(...a),to=V(...b),direction=to.clone().sub(from);
 const m=part(parent,cyl,color,0,0,0,width,direction.length(),width);
 m.position.addVectors(from,to).multiplyScalar(.5);m.quaternion.setFromUnitVectors(V(0,1,0),direction.normalize());
 return m;
}
for(const z of [-.87,.88]){
 const wheel=new T.Group();bike.add(wheel);wheel.position.set(0,C.radius,z);wheels.push(wheel);
 const isRear=z>0;
 const tire=part(wheel,new T.TorusGeometry(.344,.086,18,52),rubber,0,0,0,1,1,isRear?1.52:1.12);tire.rotation.y=Math.PI/2;
 const rim=part(wheel,new T.TorusGeometry(.281,.024,10,48),'#a4a69a',0,0,0,1,1,isRear?1.42:1.08);rim.rotation.y=Math.PI/2;
 // Sculpted drilled steel brake rotor disc + brass caliper glint inside each wheel hub!
 const rotor=part(wheel,cyl,'#b8bec0',isRear?-.11:.085,0,0,.165,.012,.165);rotor.rotation.z=Math.PI/2;
 part(wheel,cyl,'#69716b',0,0,0,.072,isRear?.22:.15,.072).rotation.z=Math.PI/2;
 // Cross-laced spokes anchor alternating sides of the hub to a single rim.
 const spokes=new T.InstancedMesh(cyl,material('#c0b9a1'),24),spokeFrom=vec(),spokeTo=vec(),axis=V(0,1,0);
 for(let i=0;i<24;i++){
  const a=i*tau/24,side=i%2?1:-1;
  spokeFrom.set(side*(isRear?.082:.056),.056*Math.cos(a+side*.67),.056*Math.sin(a+side*.67));
  spokeTo.set(0,.274*Math.cos(a),.274*Math.sin(a));
  dummy.position.addVectors(spokeFrom,spokeTo).multiplyScalar(.5);
  spokeTo.sub(spokeFrom);dummy.scale.set(.0075,spokeTo.length(),.0075);
  dummy.quaternion.setFromUnitVectors(axis,spokeTo.normalize());dummy.updateMatrix();spokes.setMatrixAt(i,dummy.matrix);
 }
 wheel.add(spokes);
}
material('#a4a69a').metalness=.48;material('#a4a69a').roughness=.32;material('#c0b9a1').metalness=.35;material('#b8bec0').metalness=.72;material('#b8bec0').roughness=.26;material(bikePaint).roughness=.34;material(bikePaint).metalness=.30;material(bikePaint).envMapIntensity=1.2;material(brass).metalness=.78;material(brass).roughness=.24;
for(const k of [-1,1]){
 forkSliders.push(bar(bike,'#828b87',[k*.132,.43,-.87],[k*.132,.755,-.754],.046));
 bar(bike,'#c3c6ba',[k*.132,.718,-.767],[k*.132,1.07,-.644],.030);
 bar(bike,bikePaint,[k*.132,.967,-.680],[k*.132,1.16,-.61],.045);
 // Beefy box-section rear swingarm clearing the wide expedition rear tire cleanly!
 forkSliders.push(bar(bike,'#475254',[k*.178,.43,.88],[k*.162,.595,.04],.052));
 const swingBlock=part(bike,box,'#7b8482',k*.182,.43,.895,.038,.064,.105);forkSliders.push(swingBlock);
 bar(bike,bikePaint,[k*.162,.59,.025],[k*.20,.96,.31],.040);
 bar(bike,'#776c58',[k*.19,.99,.27],[k*.18,.56,-.30],.042);
 bar(bike,'#958976',[k*.22,.53,-.04],[k*.33,.53,-.04],.036);
 // Sculpted dual chrome upswept exhaust pipes, dark heat-shields & brass tail-tips aligned with turbo afterburners!
 bar(bike,'#b8bec0',[k*.18,.50,.10],[k*.205,.52,1.02],.048);
 bar(bike,'#475254',[k*.215,.52,.36],[k*.225,.53,.82],.026);
 part(bike,cyl,brass,k*.205,.52,1.03,.052,.04,.052).rotation.x=Math.PI/2;
 // Twin rear coil-over shock absorbers & brass handlebar rearview mirrors!
 bar(bike,'#c3c6ba',[k*.205,.86,.56],[k*.188,.48,.82],.028);
 part(bike,cyl,brass,k*.202,.83,.58,.038,.05,.038);
 bar(bike,'#9a9e92',[k*.33,1.20,-.64],[k*.42,1.33,-.63],.014);
 part(bike,cyl,brass,k*.43,1.34,-.63,.068,.018,.068).rotation.x=Math.PI/2;
}
// Sculpted curved front mudguard fender arch hugging the front tire!
{const fnd=part(bike,new T.TorusGeometry(.46,.042,8,18,Math.PI*.62),bikePaint,0,.43,-.87,1,1,1.65);fnd.rotation.set(0,Math.PI/2,.42);}
const motorRound=new T.SphereGeometry(1,24,14);
const petrolTank=part(bike,motorRound,bikePaint,0,.93,-.38,.245,.22,.42);petrolTank.rotation.x=-.13;
// Vintage brass fuel filler cap, tank pinstripe trim & brass headlamp bezel!
part(bike,cyl,brass,0,1.14,-.42,.042,.024,.042);
part(bike,box,brass,0,1.03,-.38,.032,.018,.52).rotation.x=-.13;
part(bike,new T.TorusGeometry(.125,.014,8,24),brass,0,1.08,-.90,1,1,1);
part(bike,motorRound,'#483a32',0,1.03,.27,.215,.075,.44);
part(bike,motorRound,'#85857b',0,.61,-.03,.223,.164,.211);
for(let j=0;j<5;j++)part(bike,cyl,'#737b72',0,.68+j*.032,-.15,.186,.017,.147);
part(bike,box,'#9a9e92',0,1.20,-.64,.84,.039,.043);
for(const k of [-1,1])bar(bike,'#433d35',[k*.31,1.20,-.64],[k*.44,1.20,-.61],.038);
part(bike,motorRound,'#54625a',0,1.08,-.79,.137,.147,.147);
part(bike,motorRound,ivory,0,1.08,-.91,.117,.119,.037);
const roundHead=new T.SphereGeometry(1,32,22);const courierHead=part(bike,roundHead,'#dba880',0,1.915,-.095,.214,.258,.226);
courierHead.material=new T.MeshPhysicalMaterial({color:'#dca880',roughness:.76,metalness:0,sheen:.28,sheenRoughness:.68,sheenColor:new T.Color('#f4a684')});
const headlamp=new T.SpotLight(0xffe9cc,0,28,.48,.78,2);headlamp.position.set(0,.99,-.79);headlamp.target.position.set(0,.06,-13);bike.add(headlamp,headlamp.target);
const lamps=new T.Group();fort.add(lamps);const beaconMat=new T.MeshBasicMaterial({color:0xffd894});for(const x of [-13,0,12]){const y=x===0?47:40;const lamp=new T.Mesh(box,beaconMat);lamp.position.set(x,y,x===0?7.05:6);lamp.scale.set(.9,2.5,.22);lamps.add(lamp);}
// A painted envelope sits flush with the riding surface.
const stampMap=brushTexture(256,256,(g,w,h)=>{
 g.translate(w/2,h/2);g.scale(1,.88);g.fillStyle='#3e7469e5';g.strokeStyle='#fff1c4';g.lineWidth=6;
 g.beginPath();g.ellipse(0,0,87,92,0,0,tau);g.fill();g.stroke();
 g.lineWidth=2;g.beginPath();g.ellipse(0,0,77,81,0,0,tau);g.stroke();
 g.lineWidth=5;g.lineJoin='round';g.strokeRect(-47,-26,94,57);
 g.beginPath();g.moveTo(-47,-26);g.lineTo(0,8);g.lineTo(47,-26);g.stroke();
 g.fillStyle='#df8054';g.beginPath();g.arc(0,8,8,0,tau);g.fill();
 for(const side of [-1,1])for(let j=0;j<3;j++){const x=side*(62+j*12);g.fillStyle='#f5e8bd';g.fillRect(x-3,39-j*6,6,3);}
 g.globalCompositeOperation='destination-out';
 for(let i=0;i<1200;i++){g.fillStyle='rgba(0,0,0,'+(.14+.48*hash(i+17))+')';g.fillRect(hash(i*7)*186-93,hash(i*11+28)*199-99,.5+hash(i*17)*2.3,.5+hash(i*41)*1.1);}
 g.globalCompositeOperation='source-over';
});
const sealMat=new T.MeshStandardMaterial({map:stampMap,transparent:true,depthWrite:false,roughness:.88,metalness:.04,emissive:new T.Color('#8ec8b4'),emissiveMap:stampMap,emissiveIntensity:.14,polygonOffset:true,polygonOffsetFactor:-3});
const seal=new T.Mesh(new T.PlaneGeometry(2.35,3.25),sealMat);scene.add(seal);seal.rotation.order='YXZ';seal.rotation.x=-Math.PI/2;
bike.traverse(m=>{if(m.isMesh)m.castShadow=true;});
const shadowTex=document.createElement("canvas");shadowTex.width=shadowTex.height=64;let sc=shadowTex.getContext("2d"),grad=sc.createRadialGradient(32,32,0,32,32,32);grad.addColorStop(0,"#231c15aa");grad.addColorStop(1,"#231c1500");sc.fillStyle=grad;sc.fillRect(0,0,64,64);
const shadow=new T.Mesh(new T.PlaneGeometry(1.7,3.3),new T.MeshBasicMaterial({map:new T.CanvasTexture(shadowTex),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4}));scene.add(shadow);shadow.rotation.x=-Math.PI/2;


// Hand-shaped silhouettes around the riding corridor. The skyline moves with the landscape.
const round = new T.IcosahedronGeometry(1, 1);
function ridge(layer, baseZ, relief, colors) {
  const positions=[], shades=[], indices=[], stride=99;
  for(let row=0;row<12;row++){
    const depth=row/11;
    for(let i=0;i<stride;i++){
      const x=(i-49)*7, crest=.55+.17*Math.sin(x*.021+layer)+.14*Math.cos(x*.043+1.8*layer)+.10*Math.sin(x*.087+.6);
      const peak=layer===0? Math.max(0,1-Math.abs(x-82)/65)*.50+Math.max(0,1-Math.abs(x+105)/48)*.30:0;
      const ribs=Math.sin(x*.14+depth*9)*Math.cos(x*.042-depth*5);
      const clearance=T.MathUtils.smoothstep(Math.abs(x),25,56);
      const y=-6+clearance*relief*(crest+peak)*Math.sin(depth*Math.PI*.62)+ribs*depth*relief*.072;
      positions.push(x,y,baseZ-depth*(layer===0?90:46)+3*Math.sin(x*.053+row*.12));
      const c=col(colors[0]).lerp(col(colors[1]),clamp(.42+.29*ribs+.16*Math.sin(x*.023),0,1));
      if(layer===0)c.lerp(col('#f1f5ef'),T.MathUtils.smoothstep(y+8*ribs,relief*.54,relief*.68));
      shades.push(c.r,c.g,c.b);
      if(i&&row){let k=row*stride+i;indices.push(k-stride-1,k-stride,k,k-stride-1,k,k-1);}
    }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('color',new T.Float32BufferAttribute(shades,3));g.setIndex(indices);g.computeVertexNormals();
  const rmat=new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide});
  valleyFarMats.push(rmat);
  land.add(new T.Mesh(g,rmat));
}
const valleyFarMats=[];
// Replaced by the snow and exposed-rock relief in highlands.
// ridge(0,-249,109,['#697f94','#95a7bc']);
ridge(1,-318,38,['#70989b','#9bad91']);
ridge(2,-286,18,['#6a994f','#a2b865']);
// Distant misty valley floor seals the horizon beyond the road ribbon end so no raw sky gap appears under the road crest.
const farFloorMat=new T.MeshStandardMaterial({color:'#8aa584',roughness:.98});
valleyFarMats.push(farFloorMat);
const farFloorMesh=new T.Mesh(box,farFloorMat);farFloorMesh.position.set(0,-2.35,-410);farFloorMesh.scale.set(460,4.2,380);land.add(farFloorMesh);
// Sculpted organic alpine foothill geometry (bell-curve flared skirt + asymmetric ridge folds & limestone strata — eliminates smooth sphere dome!)
const bankOffset=17;
const bluff=(()=>{
 const g=new T.SphereGeometry(1,48,24);
 const p=g.attributes.position,colA=[],cGrass=col('#78a64c'),cSun=col('#a4c462'),cRock=col('#8c8b7b'),cDark=col('#5f8a42'),cTmp=col(0);
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
  const r2=Math.min(1,x*x+z*z),r=Math.sqrt(r2);
  // Organic multi-frequency alpine ridgeline folds & terraces (kept subtle near summit so buildings stay seated cleanly)
  const fold=Math.sin(x*4.2+z*3.6)*.095+Math.cos(x*7.8-z*6.4)*.052+Math.sin(x*13.5+z*11.2)*.024;
  // Soft flared foothill apron near base eliminates hard spherical dome shadow edge!
  const skirt=y>0?Math.pow(1-y,1.65)*.22:0;
  const nx=x*(1+skirt+fold*.65*(1-y*.5)),nz=z*(1+skirt+fold*.65*(1-y*.5));
  const ny=y>0?(y+fold*.38*(.35+.65*(1-y))-Math.pow(r,3.2)*.14):y;
  p.setXYZ(i,nx,ny,nz);
  // Steeper shoulders reveal exposed limestone rock strata while crowns & aprons show mottled sunlit alpine meadow!
  const rockMask=T.MathUtils.smoothstep(r,.48,.88)*T.MathUtils.smoothstep(y,.12,.68)*T.MathUtils.smoothstep(.15,.72,.5+.5*Math.sin(x*6.5-z*5.4+fold*4.));
  const mottle=.5+.5*Math.sin(x*9.2+z*7.5)*Math.cos(z*8.1-x*6.3);
  cTmp.copy(cDark).lerp(cGrass,.42+.58*T.MathUtils.smoothstep(y,.05,.72)).lerp(cSun,mottle*.55*T.MathUtils.smoothstep(y,.25,.92)).lerp(cRock,rockMask*.72);
  colA.push(cTmp.r,cTmp.g,cTmp.b);
 }
 g.setAttribute('color',new T.Float32BufferAttribute(colA,3));g.computeVertexNormals();
 // AAA Terrain Seam Blending: blend lower-apron vertex normals smoothly upward toward (0,1,0) so hills melt seamlessly into the meadow without a sharp dark shading crease!
 const nm=g.attributes.normal;
 for(let i=0;i<nm.count;i++){
  const vy=p.getY(i),blend=1-T.MathUtils.smoothstep(vy,.05,.46);
  if(blend>.001){
   const nv=V(nm.getX(i),nm.getY(i),nm.getZ(i)).lerp(V(0,1,0),blend*.88).normalize();
   nm.setXYZ(i,nv.x,nv.y,nv.z);
  }
 }
 return g;
})();
const castleBluffMat=material('#7caa50').clone();castleBluffMat.vertexColors=true;castleBluffMat.roughness=.98;
const rightBluffMat=material('#92b25b').clone();rightBluffMat.vertexColors=true;rightBluffMat.roughness=.98;
{const b1=new T.Mesh(bluff,castleBluffMat);b1.position.set(-29-bankOffset-6,-4,-66);b1.scale.set(22,12,25);b1.receiveShadow=true;castleEstate.add(b1);}
{const b2=new T.Mesh(bluff,rightBluffMat);b2.position.set(34+bankOffset,-5,-77);b2.scale.set(27,13,30);b2.receiveShadow=true;estateRight.add(b2);}
// Architectural Alpine Stone & Timber Windmill: flared plinth, waist observation gallery with balusters, arched dormer & brass weathervane!
const postWindows=[], villageHouses=[];
const mill=new T.Group();estateRight.add(mill);
mill.position.set(39,terraceY(39,-119,58,-117,32,34,-4,27)+.15,-119);
mill.scale.setScalar(1.37);mill.rotation.y=-.22;
part(mill,new T.CylinderGeometry(3.25,3.75,1.8,18),'#9e9786',0,.75,0,1,1,1);
part(mill,new T.CylinderGeometry(2.2,3.3,8.8,18),'#f1d8a6',0,4.1,0,1,1,1);
part(mill,new T.ConeGeometry(3.15,3.25,18),'#ad503a',0,10.05,0,1,1,1);
// Brass weathervane finial crowning the conical roof cap
part(mill,cyl,'#d4a84e',0,11.95,0,.07,.95,.07);
part(mill,round,'#e2bc66',0,11.65,0,.18,.18,.18);
part(mill,box,'#d4a84e',.32,12.22,0,.78,.14,.05);
// Wrap-around timber observation balcony gallery with railings & angled corbel brackets!
part(mill,new T.CylinderGeometry(3.62,3.42,.20,18),'#7e583b',0,4.35,0,1,1,1);
part(mill,new T.TorusGeometry(3.52,.075,6,24),'#69472e',0,5.15,0,1,1,1).rotation.x=Math.PI/2;
for(let b=0;b<16;b++){
 const ba=b*tau/16,bx=Math.cos(ba),bz=Math.sin(ba);
 part(mill,box,'#7e583b',bx*3.52,4.76,bz*3.52,.09,.82,.09).rotation.y=-ba;
 if(b%2===0){
  const br=part(mill,box,'#6d4c33',bx*3.05,3.88,bz*3.05,.12,.95,.16);
  br.rotation.y=-ba;br.rotation.z=-.52;
 }
}
// Arched timber dormer window + warm glowing upper loft window
const millWin=part(mill,box,'#457077',0,6.15,2.52,.82,1.02,.14);postWindows.push(millWin);
part(mill,box,'#745238',0,5.60,2.60,1.05,.14,.24);
part(mill,box,'#745238',0,6.72,2.56,1.02,.16,.20);
for(let i=0;i<2;i++)part(mill,cyl,'#936c48',0,2+i*4,0,3.03-i*.51,.18,3.03-i*.51);
part(mill,box,'#675342',0,1.45,3.12,1.25,2.9,.17);
part(mill,box,'#9e9786',0,2.96,3.14,1.52,.22,.28);
part(mill,cyl,'#6c5544',0,7.3,2.85,.29,1.53,.29).rotation.x=Math.PI/2;
const sails=new T.Group();mill.add(sails);sails.position.set(0,7.3,3.66);sails.scale.setScalar(1.14);
for(let i=0;i<4;i++){
  const blade=new T.Group();sails.add(blade);blade.rotation.z=i*Math.PI/2;
  part(blade,box,'#865d3e',0,2.55,0,.20,5.5,.18);
  part(blade,box,'#f7e2b2',.52,3.75,-.04,.91,3.1,.10);
  for(let j=0;j<6;j++){
   const reach=.60+.13*j;
   part(blade,box,'#836347',reach*.5,2.27+j*.60,.14,reach,.077,.085);
  }
}
part(sails,round,'#815938',0,0,.11,.54,.54,.32);
function cottage(x,z,scale,angle,station=false){
  const p=new T.Group();villageHouses.push(p);estateRight.add(p);p.position.set(x+bankOffset,-5+13*Math.sqrt(Math.max(0,1-((x-34)/27)**2-((z+77)/30)**2)),z);p.scale.setScalar(scale);p.rotation.y=angle;
  part(p,box,'#ae9475',0,-.43,0,4.35,1.04,3.44);
  part(p,box,'#f0dcb6',0,1.28,0,4.3,2.65,3.4);
  for(const side of [-1,1])part(p,box,'#b5503c',side*1.18,3.01,0,2.98,.23,4.28).rotation.z=-side*.49;
  const gable=new T.Shape();gable.moveTo(-2.15,0);gable.lineTo(2.15,0);gable.lineTo(0,1.16);gable.closePath();
  for(const zSide of [-1,1])part(p,new T.ShapeGeometry(gable),'#e5be8c',0,2.57,zSide*1.7,1,1,1).rotation.y=zSide<0?Math.PI:0;
  // Alpine Fachwerk half-timbering cross-beams + exposed ridge beam + terracotta chimney pot!
  for(const zf of [1.73,-1.73]){
   part(p,box,'#7c583c',0,2.60,zf,4.36,.15,.12);
   part(p,box,'#7c583c',0,3.18,zf,.14,1.10,.12);
   for(const sx of [-1,1]){
    const dBeam=part(p,box,'#7c583c',sx*.88,2.92,zf,1.22,.11,.10);dBeam.rotation.z=-sx*.52;
   }
  }
  part(p,box,'#7c583c',0,3.70,0,.22,.20,4.45);
  part(p,box,'#8e644e',1.12,3.67,-.72,.46,1.6,.51);
  part(p,cyl,'#b5503c',1.12,4.62,-.72,.14,.38,.14);
  part(p,box,'#665045',0,.97,1.725,.88,1.95,.13);
  // Warm mullioned windows + wooden flower boxes brimming with crimson & golden alpine geraniums!
  for(const side of [-1,1]){
    const w=part(p,box,'#457077',side*1.40,1.62,1.73,.69,.85,.06);postWindows.push(w);
    part(p,box,'#a76c4b',side*1.4,1.13,1.81,.96,.16,.24);
    for(let fl=-1;fl<=1;fl++)part(p,round,fl===0?'#f0c044':'#d44438',side*1.4+fl*.24,1.26,1.84,.14,.11,.12);
  }
  if(station){part(p,box,'#437a76',0,2.2,1.92,2.26,.47,.17);part(p,box,'#f4db95',0,2.2,2.02,.6,.24,.08);}
  p.traverse(m=>{if(m.isMesh)m.castShadow=m.receiveShadow=true;});
}
cottage(18,-68,1.55,-.17,true);cottage(30,-78,1.22,.31);cottage(41,-71,1.35,-.42);cottage(47,-86,1.1,-.19);
mill.traverse(m=>{if(m.isMesh)m.castShadow=m.receiveShadow=true;});

// Tiny roadside flowers and grasses share a single vertex-colored clump mesh.
function vergeGeometry(flowers){
  const pos=[],rgb=[],idx=[];
  function vertex(x,y,z,c){pos.push(x,y,z);rgb.push(c.r,c.g,c.b);return pos.length/3-1;}
  const stem=col('#60904c'),leafTip=col('#a1b66c');
  for(let i=0;i<(flowers?27:39);i++){
   const x=(hash(i*11+18)-.5)*1.7,z=(hash(i*19+1)-.5)*2.1,h=.12+hash(i+142)*.28;
   const angle=hash(i+501)*tau,dx=Math.cos(angle)*.017,dz=Math.sin(angle)*.017;
   const k=vertex(x-dx,0,z-dz,stem);vertex(x+dx,0,z+dz,stem);vertex(x+.045+.075*Math.sin(angle),h,z+.075*Math.cos(angle),leafTip);idx.push(k,k+1,k+2);
   if(!flowers||i%3!==0)continue;
   const poppy=flowers===2,daisy=flowers===1;
   const head=h+(poppy?.26:daisy?.16:.21),cx=x+.076,cz=z+.045;
   const st=vertex(x-.009,0,z,stem);vertex(x+.009,0,z,stem);vertex(cx+.009,head,cz,stem);vertex(cx-.009,head,cz,stem);idx.push(st,st+1,st+2,st,st+2,st+3);
   const petals=poppy?5:daisy?8:6;
   const hue=poppy?(i%3===0?'#f0c444':i%2?'#d1412f':'#ee7142'):daisy?(i%4===0?'#f6db6b':'#f6edd2'):(i%3===0?'#9e84d4':'#7e90c8'),petal=col(hue),rim=col(hue).multiplyScalar(1.14);
   const eye=col(poppy?(i%3===0?'#b57a1e':'#49372d'):daisy?'#d99d39':'#dfd08a'),radius=(poppy?.117:daisy?.084:.072)*(.78+.30*hash(i*41)),lean=.24+.50*hash(i*67);
   function blossom(px,py,pz,color){return vertex(cx+px,head+py*Math.cos(lean)-pz*Math.sin(lean),cz+py*Math.sin(lean)+pz*Math.cos(lean),color);}
   for(let j=0;j<petals;j++){
    const a=angle+j*tau/petals,sn=Math.sin(a),cs=Math.cos(a),wide=poppy?.66:.33,rise=poppy?.052:.012;
    const root=blossom(radius*.13*cs,0,radius*.13*sn,petal);
    blossom(radius*(cs*.63-sn*wide),rise*.38,radius*(sn*.63+cs*wide),petal);
    blossom(radius*(cs-sn*wide*.58),rise*(1+.35*Math.sin(j)),radius*(sn+cs*wide*.58),rim);
    blossom(radius*(cs+sn*wide*.47),rise*.85,radius*(sn-cs*wide*.47),rim);
    blossom(radius*(cs*.6+sn*wide),rise*.29,radius*(sn*.6-cs*wide),petal);
    idx.push(root,root+1,root+2,root,root+2,root+3,root,root+3,root+4);
    const disk=blossom(0,.011,0,eye);
    blossom(cs*radius*.29,.008,sn*radius*.29,eye);blossom(Math.cos(a+tau/petals)*radius*.29,.008,Math.sin(a+tau/petals)*radius*.29,eye);idx.push(disk,disk+2,disk+1);
   }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.setIndex(idx);g.computeVertexNormals();
  const normals=g.attributes.normal;
  for(let i=0;i<normals.count;i++){const n=V(normals.getX(i)*.24,.90+Math.abs(normals.getY(i))*.10,normals.getZ(i)*.24).normalize();normals.setXYZ(i,n.x,n.y,n.z);}
  return g;
}
const grassClock={value:0},grassSunDir={value:V(-.77,.72,.51)},grassSunCol={value:col(0xffedcf)},vergeMat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
vergeMat.onBeforeCompile=shader=>{shader.uniforms.grassTime=grassClock;shader.uniforms.meadowOrigin=meadowOrigin;shader.uniforms.gSunDir=grassSunDir;shader.uniforms.gSunCol=grassSunCol;
 shader.vertexShader='uniform float grassTime,meadowOrigin;varying float vVergeTip;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n transformed.x += position.y*position.y*.32*sin(grassTime*2.0+instanceMatrix[3].x*.23+(instanceMatrix[3].z-meadowOrigin)*.13);vVergeTip=smoothstep(.04,.38,position.y);');
 shader.fragmentShader='uniform vec3 gSunDir,gSunCol;varying float vVergeTip;\n'+shader.fragmentShader
  .replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\n normal*=faceDirection;')
  .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
   vec3 vDir=normalize(vViewPosition),sunV=normalize((viewMatrix*vec4(gSunDir,0.)).xyz);
   float petalSSS=pow(max(1e-4,dot(vDir,-normalize(sunV+normal*.30))),2.6);
   reflectedLight.directDiffuse+=diffuseColor.rgb*gSunCol*vec3(.44,.42,.22)*petalSSS*vVergeTip;`);
};
const verges=Array.from({length:4},(_,i)=>{const m=new T.InstancedMesh(vergeGeometry(i),vergeMat,14*(i?10:28));m.frustumCulled=false;m.receiveShadow=true;strip.add(m);return m;});
// Handcrafted European Alpine fingerpost: chamfered oak post, UV-normalized enamel arrow plaque, wrought-iron lantern cap & scroll strut!
const arrowShape=new T.Shape();arrowShape.moveTo(-.52,-.16);arrowShape.lineTo(.34,-.16);arrowShape.lineTo(.54,0);arrowShape.lineTo(.34,.16);arrowShape.lineTo(-.52,.16);arrowShape.closePath();
const arrowGeo=new T.ExtrudeGeometry(arrowShape,{depth:.08,bevelEnabled:true,bevelThickness:.014,bevelSize:.012,bevelSegments:2});arrowGeo.translate(0,0,-.04);
{
 const uvA=arrowGeo.attributes.uv,posA=arrowGeo.attributes.position;
 for(let i=0;i<posA.count;i++)uvA.setXY(i,(posA.getX(i)+.54)/1.08,(posA.getY(i)+.18)/.36);
 uvA.needsUpdate=true;
}
const hexLantern=new T.CylinderGeometry(.115,.088,.42,6);
const lanternCapGeo=new T.ConeGeometry(.19,.18,6);
const signWood=batch(box,'#946942',14),signPlanks=batch(arrowGeo,'#ffffff',14),signArms=batch(box,'#474b44',14),signLights=batch(hexLantern,'#f6cf7c',14);
const signCaps=batch(lanternCapGeo,'#3f4642',14),signBases=batch(box,'#9a9484',14),signBraces=batch(box,'#474b44',14);
function stockMeadow(chunk){
  stockFieldBoundary(chunk);
  for(let type=0;type<verges.length;type++){
    const mesh=verges[type],perChunk=mesh.count/14;
    for(let i=0;i<mesh.count;i++){
      const section=chunk-1+Math.floor(i/perChunk), n=(section*perChunk+i%perChunk)*13+type*813;
      const side=(i%2)*2-1,seed=section*67+side*13+type*91;
      const parcel=type===2?3.6+.9*hash(seed):type?3.0+2.3*hash(seed):20;
      const s=type?section*20+3+hash(seed+10)*11+hash(n+2)*parcel:20*(section+hash(n+2));
      const gap=type?4.9+hash(seed+18)*5+hash(n+3)*1.55:4.85+hash(n+3)**2*9;
      const x=center(s)+side*gap;
      const bridgeClear=Math.abs(mod(s-169+246,492)-246)>8.5;
      const outsideDepot=side<0||Math.abs(mod(s-63+133,266)-133)>8.8||gap<4.6||gap>14.8;
      const wallPhase=mod(s-48+133,266)-133;
      const clearWall=!(side<0&&wallPhase>=-34&&wallPhase<=49&&Math.abs(gap-5.85)<1.1);
      const k=(bridgeClear&&outsideDepot&&clearWall)?(.67+hash(n+5)*.56):0;
      put(mesh,i,x,surface(x,s)-.014,chunk*20-s,k,k,k,0,hash(n)*tau);
    }
    mesh.instanceMatrix.needsUpdate=true;
  }
  for(let i=0;i<14;i++){
    const section=chunk-1+i, live=mod(section,4)===0?1:0, s=section*20+13,side=mod(section,8)===0?1:-1;
    const x=center(s)+side*4.77,y=surface(x,s),z=chunk*20-s;
    put(signBases,i,x,y+.18,z,.38*live,.42*live,.38*live);
    put(signWood,i,x,y+1.40,z,.16*live,2.55*live,.16*live);
    put(signPlanks,i,x+.18,y+2.06,z+.115,1.18*live,1.0*live,1.0*live,0,.12,side*.05);
    put(signArms,i,x-.36,y+2.56,z,.88*live,.085*live,.085*live);
    put(signBraces,i,x-.24,y+2.36,z,.52*live,.052*live,.052*live,0,0,.68);
    put(signLights,i,x-.70,y+2.24,z,1.0*live,1.0*live,1.0*live);
    put(signCaps,i,x-.70,y+2.52,z,1.0*live,1.0*live,1.0*live);
  }
  for(const m of [signBases,signWood,signPlanks,signArms,signBraces,signLights,signCaps])m.instanceMatrix.needsUpdate=true;
}
// Crown and brim read separately from the courier's satchel at chase-camera size.
const bagShape=new T.Shape();
bagShape.moveTo(-.215,.18);bagShape.quadraticCurveTo(-.32,.12,-.275,-.095);bagShape.quadraticCurveTo(-.26,-.216,-.13,-.22);
bagShape.quadraticCurveTo(.25,-.25,.273,-.12);bagShape.quadraticCurveTo(.324,.10,.228,.18);bagShape.quadraticCurveTo(0,.235,-.215,.18);
const bagForm=new T.ExtrudeGeometry(bagShape,{depth:.085,bevelThickness:.033,bevelSize:.025,bevelSegments:3,curveSegments:9});
const satchel=part(bike,bagForm,'#9c6847',0,1.44,.382,1,1,1);satchel.rotation.z=-.07;
const flapShape=new T.Shape();flapShape.moveTo(-.259,.16);flapShape.quadraticCurveTo(0,.235,.255,.16);
flapShape.lineTo(.247,.040);flapShape.quadraticCurveTo(.222,-.040,.022,-.089);flapShape.quadraticCurveTo(-.22,-.055,-.258,.042);flapShape.closePath();
part(satchel,new T.ExtrudeGeometry(flapShape,{depth:.026,bevelThickness:.012,bevelSize:.011,bevelSegments:2,curveSegments:10}),'#b27c55',0,0,.112,1,1,1);
part(satchel,cyl,'#c99d5f',.015,-.037,.154,.033,.019,.033).rotation.x=Math.PI/2;
bike.traverse(m=>{if(m.isMesh)m.castShadow=true;});
for(const [colors,rough] of [[['#8a6b48','#ae865a'],.8],[['#b5503c','#ad503a'],.7],[['#865d3e','#f7e2b2'],.85],[[brass,bikePaint],.35],[['#416d6c'],.95]]){
  for(const color of colors)material(color).roughness=rough;
}
material(brass).metalness=.45;material('#457077').emissive.set('#ffba70');

const cloudNight=col('#526788'),cloudDay=col('#ffffff');

// A painted cluster mixes a quiet core with small leaf masses around its outline.
function canopyGeometry(){
 const points=[],colors=[],geometry=new T.IcosahedronGeometry(1,0),positions=geometry.attributes.position;
 for(let j=0;j<25;j++){
   const phi=j*2.39996,ny=1-2*(j-.5)/24,rr=Math.sqrt(Math.max(0,1-ny*ny));
   const rad=j===0?.83:.27+.18*hash(j*23),x=j===0?0:.77*rr*Math.cos(phi),y=j===0?0:.70*ny,z=j===0?0:.77*rr*Math.sin(phi);
   for(let i=0;i<positions.count;i++){
     const px=x+positions.getX(i)*rad,py=y+positions.getY(i)*rad,pz=z+positions.getZ(i)*rad;
     points.push(px,py,pz);const light=.78+.24*py+.18*hash(j*11)+.055*Math.sin(13*px+8*pz);
     colors.push(light*.98,light,light*.93);
   }
 }
 geometry.dispose();const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 const normals=[];for(let i=0;i<points.length;i+=3){const n=V(points[i],points[i+1]*.80+.38,points[i+2]).normalize();normals.push(n.x,n.y,n.z);}g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));return g;
}
const foliage=canopyGeometry();
for(const m of [trees,tops,boughs]){
 m.geometry=foliage;m.material=m.material.clone();m.material.vertexColors=true;m.material.flatShading=false;
}
const meadowOrigin={value:0};
function paintMeadow(mat,travelling){
 mat.onBeforeCompile=shader=>{
   shader.uniforms.meadowOrigin=meadowOrigin;shader.uniforms.windClock=grassClock;shader.uniforms.turfDetail={value:turfTex};
   shader.vertexShader='varying vec3 pasture;\n'+shader.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\n pasture='+(travelling?'(modelMatrix*vec4(position,1.)).xyz;pasture.z=position.z;':'(modelMatrix*vec4(position,1.)).xyz-modelMatrix[3].xyz;'));
   shader.fragmentShader='varying vec3 pasture;uniform float meadowOrigin,windClock;uniform sampler2D turfDetail;\n'+shader.fragmentShader.replace('#include <color_fragment>',
    '#include <color_fragment>\n vec2 p=vec2(pasture.x,'+(travelling?'meadowOrigin-pasture.z':'-pasture.z')+');vec3 turfSample=texture2D(turfDetail,p*.18).rgb;float strokes=sin(p.x*.36+p.y*.13+sin(p.y*.23)*1.6)*sin(p.y*.29-p.x*.15);float mottling=sin(p.x*.93+p.y*.44+sin(p.x*.61))*sin(p.y*.91);float broad=sin(p.x*.054+p.y*.028+.73*sin(p.y*.069)+windClock*.06)*cos(p.y*.052-p.x*.038);float komoLeaf=sin(p.x*.52+sin(p.y*.48+windClock*.28)*.9)*cos(p.y*.46-sin(p.x*.44-windClock*.22)*.8);float shade=smoothstep(-.64,.52,broad);float komo=smoothstep(-.22,.62,komoLeaf);diffuseColor.rgb*=mix(vec3(1.),turfSample*1.20,'+(travelling?'.72':'.45')+')*mix(vec3(.64,.77,.72),vec3(1.12,1.1,.95),shade)*mix(vec3(.88,.93,.94),vec3(1.09,1.07,.94),komo)*(.96+.12*strokes+.052*mottling);');
 };
 mat.customProgramCacheKey=()=>travelling?'moving-meadow-hd':'terrace-meadow-hd';
}
paintMeadow(strip.children[1].material,true);paintMeadow(material('#7caa50'),false);paintMeadow(material('#92b25b'),false);paintMeadow(castleBluffMat,false);paintMeadow(rightBluffMat,false);
for(const g of estateRight.children){
 if(!g.isGroup||!g.children.some(m=>m.geometry?.type==='ShapeGeometry'))continue;
 for(const x of [-1.99,1.99])part(g,box,'#976b4d',x,1.25,1.79,.15,2.55,.14);
 part(g,box,'#976b4d',0,2.5,1.79,4.13,.15,.14);
 for(const x of [-1.38,1.38]){
   for(const side of [-1,1])part(g,box,'#718a7d',x+side*.46,1.63,1.80,.17,.81,.07);
 }
 if(g.scale.x>1.5){
   part(g,box,'#9a5e41',0,2.45,2.35,3.6,.15,1.36).rotation.x=.16;
   for(const x of [-1.54,1.54])part(g,box,'#826144',x,1.14,2.87,.14,2.3,.14);
   part(g,box,'#b49f74',0,.14,2.53,3.62,.27,2.04);
 }
}

// Follow the actual hill surface with a narrow access lane and an orchard beside the post house.
function terraceY(x,z,cx,cz,rx,rz,cy,ry){
 return cy+ry*Math.sqrt(Math.max(0,1-((x-cx)/rx)**2-((z-cz)/rz)**2));
}
function villageLane(){
 const curve=new T.CatmullRomCurve3([V(11,0,-58),V(15,0,-58),V(21,0,-60),V(22,0,-64),V(19,0,-66)]);
 const vertices=[],indices=[];
 for(let i=0;i<=30;i++){
   const p=curve.getPoint(i/30),t=curve.getTangent(i/30);
   for(const side of [-.7,.7]){
     const x=p.x+side*t.z,z=p.z-side*t.x;
     vertices.push(x+bankOffset,terraceY(x,z,34,-77,27,30,-5,13)+.05,z);
   }
   if(i){const k=i*2;indices.push(k-2,k-1,k,k-1,k+1,k);}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setIndex(indices);g.computeVertexNormals();
 const m=new T.Mesh(g,new T.MeshStandardMaterial({color:'#cba671',roughness:1,side:T.DoubleSide}));estateRight.add(m);
}
villageLane();
const orchard=new T.InstancedMesh(foliage,trees.material,68), orchardTrunks=new T.InstancedMesh(cyl,material('#876745'),34);
for(let i=0;i<34;i++){
 const millSide=i<15,cx=millSide?-29:34,cz=millSide?-66:-77,rx=millSide?22:27,rz=millSide?25:30;
 const angle=(i+hash(i+331)*.4)*2.39996,r=.68+.20*hash(i+193);const x=cx+r*rx*Math.cos(angle),z=cz+r*rz*Math.sin(angle);
 const y=terraceY(x,z,cx,cz,rx,rz,millSide?-4:-5,millSide?12:13),k=.64+hash(i+21)*.38;
 put(orchardTrunks,i,x+(millSide?-bankOffset-6:bankOffset+5),y+.7*k,z,.14*k,1.65*k,.14*k);
 put(orchard,i*2,x,y+1.93*k,z,1.20*k,1.26*k,1.19*k,0,angle);
 put(orchard,i*2+1,x+.53*k,y+2.24*k,z-.31*k,.79*k,.87*k,.85*k,0,angle+.6);
}
castleEstate.add(orchard,orchardTrunks);


// Procedural paint & true 3D multi-layer Alpine mountain system (infinite-resolution procedural rock/snow/alpenglow shading).
function noise2(x,y){
 const ix=Math.floor(x),iy=Math.floor(y);let u=x-ix,v=y-iy;
 u*=u*(3-2*u);v*=v*(3-2*v);
 const ixh=ix*1151+iy*6841;
 return T.MathUtils.lerp(T.MathUtils.lerp(hash(ixh),hash(ixh+1151),u),T.MathUtils.lerp(hash(ixh+6841),hash(ixh+7992),u),v);
}
function brushNoise(x,y){
 return noise2(x,y)*.52+noise2(x*2.07+71,y*2.07)*.29+noise2(x*4.13,y*4.13+41)*.13+noise2(x*8.31,y*8.31)*.06;
}
function ridgedNoise(x,y){
 const a=1-Math.abs(noise2(x,y)*2-1);
 const b=1-Math.abs(noise2(x*2.13+37,y*2.13+19)*2-1);
 const c=1-Math.abs(noise2(x*4.31+91,y*4.31+63)*2-1);
 return a*a*.58+b*b*.29+c*c*.13;
}

// Poly Haven, Cliff Side (CC0 Public Domain) — bundled offline for real photogrammetry Triplanar Alpine rock!
// Poly Haven CC0 Photogrammetry PBR Assets bundled offline: cliff_side, gravel_road, jolcham_oak_bark_01, clay_roof_tiles_02!
const _cliffLoader=new T.TextureLoader();
const [cliffDiff,cliffNor,roadNor,roadRough,barkDiff,barkNor,roofNor]=await Promise.all(['./assets/cliff-diff.webp','./assets/cliff-nor.webp','./assets/road-nor.webp','./assets/road-rough.webp','./assets/bark-diff.webp','./assets/bark-nor.webp','./assets/roof-nor.webp'].map(async encoded=>{
 const t=await loadImgTex(encoded);
 t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=R.capabilities.getMaxAnisotropy();return t;
}));
cliffDiff.colorSpace=T.SRGBColorSpace;
barkDiff.colorSpace=T.SRGBColorSpace;

// Live motorcycle aerodynamic slipstream wake uniform (xy = bike xz, z = wake power, w = strip.z) for interactive grass bending!
const bikeWake={value:new T.Vector4(0,0,0,0)};
// Live atmospheric uniforms shared by all 3D Alpine mountain ranges, distant treelines & valley mist ribbons!
const mountainU={
 mSunDir:{value:V(-.77,.72,.51)},
 mSunCol:{value:col('#ffedcf')},
 mSkyCol:{value:col('#3889d6')},
 mHorizon:{value:col('#bcd8e9')},
 mDusk:{value:0},
 mNight:{value:0},
 mRain:{value:0},
 mTime:grassClock,
 // Smooth 3-world chapter weights: x = Ch1 Ghibli Alpine, y = Ch2 Ghost of Tsushima Highland, z = Ch3 Death Stranding Iceland
 mChapter:{value:new T.Vector3(1,0,0)},
 mCliffDiff:{value:cliffDiff},
 mCliffNor:{value:cliffNor}
};

// Upgrade distant valley ridges & horizon floor (from valley.js) with full 3-world biome ecology (Ch1 Alpine Green -> Ch2 Crimson Autumn Hills -> Ch3 Icelandic Basalt)!
for(const fm of valleyFarMats){
 fm.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,mountainU);
  shader.vertexShader='varying vec3 vfP;\n'+shader.vertexShader
   .replace('#include <begin_vertex>','#include <begin_vertex>\n vfP=position;')
   .replace('#include <fog_vertex>','#include <fog_vertex>\n #ifdef USE_FOG\n vFogDepth*=.68;\n #endif');
  shader.fragmentShader='varying vec3 vfP;\nuniform vec3 mChapter,mHorizon,mSkyCol;\nuniform float mDusk,mNight,mRain,mTime;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   float patchN=.5+.5*sin(vfP.x*.045+sin(vfP.z*.038)*1.8)*cos(vfP.z*.042-vfP.x*.029);
   float cShade=smoothstep(-.2,.85,sin(vfP.x*.022+mTime*.045)*cos(vfP.z*.018-mTime*.025))*(1.-mRain*.7)*(1.-mNight*.8);
   if(mChapter.y>.005){
    float l=dot(diffuseColor.rgb,vec3(.30,.59,.11));
    vec3 autHill=mix(vec3(.72,.28,.16),vec3(.92,.58,.22),patchN)*clamp(l*1.45,.45,1.25);
    diffuseColor.rgb=mix(diffuseColor.rgb,autHill,mChapter.y*.88);
   }
   if(mChapter.z>.005){
    float l=dot(diffuseColor.rgb,vec3(.30,.59,.11));
    vec3 iceHill=mix(vec3(.18,.22,.25),vec3(.28,.36,.28),patchN*.65)*clamp(l*1.35,.40,1.15);
    diffuseColor.rgb=mix(diffuseColor.rgb,iceHill,mChapter.z*.92);
   }
   diffuseColor.rgb*=1.-cShade*.22;`);
 };
 fm.customProgramCacheKey=()=>'valley-far-3world';
}

// Shared Photogrammetry Triplanar + procedural Alpine mountain material with Hillaire/IQ aerial perspective, Mie sun glow & roving cloud shadows!
function makeAlpineRangeMaterial(fogScale,hazeBoost,snowBias){
 const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
 mat.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,mountainU);
  shader.vertexShader='varying vec3 alpWorld;varying vec3 alpNorm;varying vec3 alpWPos;\n'+shader.vertexShader
   .replace('#include <begin_vertex>','#include <begin_vertex>\n alpWorld=position;alpNorm=normalize(normal);alpWPos=(modelMatrix*vec4(position,1.)).xyz;')
   .replace('#include <fog_vertex>',`#include <fog_vertex>
   #ifdef USE_FOG
   vFogDepth*=${fogScale};
   #endif`);
  shader.fragmentShader=`varying vec3 alpWorld;varying vec3 alpNorm;varying vec3 alpWPos;
  uniform vec3 mSunDir,mSunCol,mSkyCol,mHorizon,mChapter;
  uniform float mDusk,mNight,mRain,mTime;
  uniform sampler2D mCliffDiff,mCliffNor;
  float mH(vec2 p){p=fract(p*.1031);p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
  float mN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mH(i),mH(i+vec2(1.,0.)),f.x),mix(mH(i+vec2(0.,1.)),mH(i+vec2(1.,1.)),f.x),f.y);}
  float mFbm(vec2 p){return mN(p)*.52+mN(p*2.07+vec2(17.3,9.1))*.28+mN(p*4.19+vec2(3.7,29.4))*.13+mN(p*8.41+vec2(41.2,11.8))*.07;}
  `+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec3 nrm=normalize(alpNorm);
   vec3 viewV=normalize(alpWPos-cameraPosition);
   float distM=length(alpWPos-cameraPosition);
   // 3-octave macro geological fractures + Dual-Scale Triplanar Photogrammetry Cliff Rock (Poly Haven CC0 cliff_side)!
   vec2 wpA=vec2(alpWorld.x*.022+alpWorld.y*.016,alpWorld.z*.022-alpWorld.y*.013);
   vec2 wpB=vec2(alpWorld.x*.064-alpWorld.y*.038,alpWorld.z*.064+alpWorld.y*.028);
   vec2 wpC=vec2(alpWorld.x*.165+alpWorld.y*.115,alpWorld.z*.165-alpWorld.y*.095);
   float f0=mFbm(wpA);
   float fx=mFbm(wpA+vec2(.045,0.))-f0;
   float fz=mFbm(wpA+vec2(0.,.045))-f0;
   float ridgeCrag=1.-abs(mFbm(wpB)*2.-1.);
   float rx=mFbm(wpB+vec2(.055,0.))-mFbm(wpB-vec2(.055,0.));
   float fineCliff=1.-abs(mN(wpC)*2.-1.);
   float fineGrain=mN(alpWorld.xz*.26+vec2(alpWorld.y*.18,-alpWorld.y*.13))*2.-1.;

   // Triplanar blending weights (power 4 keeps rock strata razor crisp across vertical cliffs & angled ridges!)
   vec3 triW=pow(max(vec3(1e-4),abs(nrm)),vec3(4.0));
   triW/=max(1e-4,triW.x+triW.y+triW.z);
   float triS=.0145,triF=.044;
   vec3 cX=texture2D(mCliffDiff,alpWorld.zy*triS).rgb;
   vec3 cY=texture2D(mCliffDiff,alpWorld.xz*triS).rgb;
   vec3 cZ=texture2D(mCliffDiff,alpWorld.xy*triS).rgb;
   vec3 cliffMacro=cX*triW.x+cY*triW.y+cZ*triW.z;
   vec3 cliffFine=mix(texture2D(mCliffDiff,alpWorld.xy*triF+vec2(.37,.61)).rgb,texture2D(mCliffDiff,alpWorld.zy*triF+vec2(.19,.43)).rgb,triW.x);
   float photoLum=dot(cliffMacro,vec3(.299,.587,.114))*.66+dot(cliffFine,vec3(.299,.587,.114))*.34;
   float photoRelief=clamp((photoLum-.37)*2.25+.50,0.,1.);
   float photoWarm=clamp((cliffMacro.r-cliffMacro.b)*1.3,-.12,.24);
   // Triplanar UDN world-space photogrammetry cliff normal perturbation
   vec3 nX=texture2D(mCliffNor,alpWorld.zy*triS).xyz*2.-1.;
   vec3 nY=texture2D(mCliffNor,alpWorld.xz*triS).xyz*2.-1.;
   vec3 nZ=texture2D(mCliffNor,alpWorld.xy*triS).xyz*2.-1.;
   vec3 triPerturb=vec3(0.,nX.y,nX.x)*triW.x+vec3(nY.x,0.,nY.y)*triW.y+vec3(nZ.x,nZ.y,0.)*triW.z;
   vec3 procN=normalize(nrm+vec3(-fx*5.4+rx*1.9+fineGrain*.28,ridgeCrag*.26+fineCliff*.14,-fz*5.4+fineGrain*.22));
   vec3 cliffN=normalize(procN+triPerturb*.66);

   // Chapter-aware Alpine geology: glacial snow settles naturally onto photogrammetry rock ledges while vertical fractures cut dark granite!
   float slopeFlat=clamp(cliffN.y,0.,1.);
   float elev=alpWorld.y;
   float rockRib=smoothstep(.20,.62,ridgeCrag*.66+fineCliff*.20+(1.-photoRelief)*.32);
   float snowShift=mChapter.z*14.-mChapter.y*4.;
   float snowMask=smoothstep(${(48+snowBias).toFixed(1)}+snowShift,${(100+snowBias).toFixed(1)}+snowShift,elev+(f0-.50)*44.-rockRib*72.)*smoothstep(.48,.72,slopeFlat+(f0-.48)*.26-rockRib*.34);
   float treeZone=smoothstep(0.,18.,elev)*(1.-smoothstep(42.,68.,elev))*(1.-snowMask);
   float pineStip=mN(alpWorld.xz*.58+vec2(elev*.20,0.));

   vec3 rockDark=mix(vec3(.06,.11,.20),vec3(.04,.06,.09),mChapter.z);
   vec3 rockMid=mix(vec3(.20,.28,.39),vec3(.12,.16,.20),mChapter.z);
   vec3 rockLit=mix(vec3(.52,.56,.60),vec3(.36,.40,.44),mChapter.z);
   // Subtle mineral strata warmth from real photogrammetry scan (strongest in Ch2 Highland, restrained in Ch1 Alps, cool in Ch3 Iceland)
   rockMid+=vec3(.07,.035,.01)*photoWarm*(.30+.48*mChapter.y)*(1.-mChapter.z*.82);
   float rockTone=clamp(.12+.62*photoRelief+.24*f0+.18*fineCliff,0.,1.);
   vec3 rockCol=mix(rockDark,mix(rockMid,rockLit,rockTone),clamp(.14+.42*ridgeCrag+.46*photoRelief,0.,1.));
   // Lush emerald-pine in Ch1, fiery autumn crimson/amber slopes in Ch2, Icelandic mossy-basalt in Ch3!
   vec3 pineA=mix(vec3(.08,.18,.16),vec3(.42,.15,.12),mChapter.y);
   pineA=mix(pineA,vec3(.11,.16,.13),mChapter.z);
   vec3 pineB=mix(vec3(.18,.34,.22),vec3(.78,.42,.16),mChapter.y);
   pineB=mix(pineB,vec3(.22,.28,.19),mChapter.z);
   vec3 pineCol=mix(pineA,pineB,pineStip);
   vec3 baseAlb=mix(rockCol,pineCol,treeZone*(.82-.18*mChapter.z));
   vec3 snowAlb=mix(vec3(.64,.78,.94),vec3(.98,.99,1.0),clamp(.28+.44*fineCliff+.32*photoRelief,0.,1.));
   baseAlb=mix(baseAlb,snowAlb,snowMask);
   vec3 microN=normalize(mix(cliffN,procN,snowMask*.55));

   // Large-scale dynamic roving cloud shadows sweeping across distant Alpine peaks (BotW & Death Stranding scale!).
   vec2 cDrift=alpWorld.xz*vec2(.0068,.0052)+vec2(mTime*.018,-mTime*.009);
   float cLobe=mN(cDrift)*.62+mN(cDrift*2.3+vec2(5.1,3.7))*.38;
   float cloudShade=smoothstep(.44,.74,cLobe)*(1.-mRain*.75)*(1.-mNight*.85);

   // High-definition sunlit cliff vs crisp deep alpine sapphire-cobalt shadow contrast + Glacier Ice SSS + Alpenglow!
   vec3 sDir=normalize(mSunDir);
   float ndl=dot(microN,sDir);
   float sunAmt=smoothstep(-.04,.52,ndl)*(1.-mRain*.78)*(1.-cloudShade*.48);
   vec3 shadowFill=mix(mix(vec3(.13,.27,.58),vec3(.15,.13,.42),mDusk),vec3(.05,.10,.20),mNight);
   shadowFill=mix(shadowFill,vec3(.16,.22,.29),mRain*.74+mChapter.z*.26);
   vec3 sunKey=mSunCol*mix(1.16,1.34,mDusk)*mix(1.,.48,mNight)*mix(1.,.88,mChapter.z);
   float rimRidge=smoothstep(40.,135.,elev)*(1.-smoothstep(.24,.84,abs(ndl)));
   float glowBoost=mDusk+mChapter.y*.52*(1.-mNight)*(1.-mRain);
   vec3 alpenglow=vec3(1.26,.52,.22)*glowBoost*(snowMask*smoothstep(-.20,.54,ndl)*.68+rimRidge*.38)*(1.-mRain);
   vec3 iceSSS=vec3(.10,.36,.56)*snowMask*(1.-sunAmt)*.34*(1.-mNight*.75);
   vec3 lit=baseAlb*(shadowFill*(.34+.66*slopeFlat)+sunKey*sunAmt*1.04)+alpenglow+iceSSS;
   // Crisp backlit summit crest rim separating overlapping Alpine ridges sharply against sky!
   float crestRim=pow(max(1e-4,1.-abs(dot(microN,viewV))),2.6)*smoothstep(34.,130.,elev)*(1.-mRain*.70)*(1.-mNight*.78);
   lit+=mix(mSunCol,vec3(.95,.98,1.0),.44)*crestRim*.26*(.72+.55*mDusk);
   lit+=snowMask*sunAmt*max(0.,fineGrain)*.10*(1.-mNight);

   // Ultra-clean restrained base valley mist strictly at low elevations (elev < 38 m) — upper cliffs & snow peaks stay 100% razor sharp!
   float sunDot=max(0.,dot(viewV,sDir));
   float gM=.56;
   float miePhase=(1.-gM*gM)/pow(max(1e-4,1.+gM*gM-2.*gM*sunDot),1.5);
   float hFog=exp(-max(elev+10.,0.)*.052)*(1.-exp(-distM*.0017));
   float baseMist=clamp(hFog*${hazeBoost}*(.48+.30*mChapter.z+.46*mRain),0.,.42);
   vec3 rayleighHaze=mix(mHorizon,mix(mSkyCol,mHorizon,.58),.35);
   vec3 chHaze=mix(rayleighHaze,mix(vec3(.52,.56,.74),vec3(.96,.62,.42),mDusk*.7),mChapter.y*.38);
   chHaze=mix(chHaze,vec3(.58,.66,.70),mChapter.z*.45*(1.-mNight*.7));
   vec3 mistTint=mix(chHaze,mix(mHorizon,vec3(.98,.58,.34),.52),mDusk);
   mistTint=mix(mistTint,mSkyCol*.55,mNight*.72);
   // Solar Mie forward glow through valley air
   vec3 mieGlow=mSunCol*clamp(miePhase*.085,0.,.42)*(1.-mRain*.82)*(1.-mNight*.88)*(.55+.85*mDusk+mChapter.y*.45);
   lit=mix(lit,mistTint+mieGlow,baseMist);
   diffuseColor.rgb=lit;`);
 };
 mat.customProgramCacheKey=()=>'true-3d-alps-v3-triplanar-'+fogScale+'-'+snowBias;
 return mat;
}

// Layer 2: Midground Craggy Alpine Range (z = -445 m, sculpted 3D ridges, real normals & sunlit snow/rock!)
function highAlps(){
 const peaks=[[-285,68,68,-26],[-204,94,68,14],[-128,78,60,-6],[-52,58,60,22],[32,68,58,-8],[102,146,94,6],[162,96,62,-18],[245,108,80,14],[326,68,66,4]];
 const nx=360,nz=72,dx=1.70,dz=1.60,heights=new Float32Array(nx*nz),positions=[],colors=[],index=[];
 function altitude(x,z){
  let summit=0,spur=0;
  for(const [px,h,r,pz] of peaks){
   const az=z-pz,ax=x-px+az*.19,theta=Math.atan2(az,ax);
   const ridge=1+.16*Math.cos(theta*5+.4)+.095*Math.sin(theta*8+1.8);
   const radius=Math.sqrt(ax*ax+az*az*1.16);
   const cone=h*Math.max(0,1-radius/(r*ridge));
   if(cone>summit){summit=cone;spur=Math.cos(theta*5+.4);}
  }
  const sharpRibs=ridgedNoise(x*.032,z*.032)*Math.min(18,summit*.24);
  return 8+summit+sharpRibs+(brushNoise(x*.072,z*.068)-.48)*(5+summit*.14)+spur*Math.min(3.5,summit*.05);
 }
 for(let iz=0;iz<nz;iz++)for(let ix=0;ix<nx;ix++){
  const x=(ix-(nx-1)/2)*dx,z=54-iz*dz;
  const bend=(brushNoise(x*.025,z*.026)-.52)*18,fold=(brushNoise(x*.021+83,z*.032)-.5)*14;
  heights[iz*nx+ix]=altitude(x+bend,z+fold);
 }
 for(let iz=0;iz<nz;iz++)for(let ix=0;ix<nx;ix++){
  const k=iz*nx+ix,x=(ix-(nx-1)/2)*dx,z=54-iz*dz,h=heights[k];
  positions.push(x,h*.82-9,-445+z);colors.push(1,1,1);
  if(iz&&ix)index.push(k-nx-1,k-nx,k,k-nx-1,k,k-1);
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 geo.setIndex(index);geo.computeVertexNormals();
 const mat=makeAlpineRangeMaterial('.22','.30',4);
 land.add(new T.Mesh(geo,mat));return mat;
}
const peakPaint=highAlps();

// Layer 1: Wooded Alpine Foothill Shoulders + 420 Real 3D Silhouette Spruces crowning the ridges!
const farSprucePositions=[];
for(const [distance,base,range,dye] of [[-375,32,38,'#6a8d96'],[-332,18,30,'#5d847c']]){
 const xyz=[],rgb=[],tris=[],tone=col(dye),ridgeTint=col(0),skyBlue=col('#a4c0c2');
 for(let row=0;row<10;row++)for(let i=0;i<195;i++){
  const x=(i-97)*3.6,t=row/9;
  const bank=.47+.26*Math.cos(x*.037+distance*.29)+.16*Math.sin(x*.094+2.4)+.07*Math.sin(x*.26+1.8);
  const saddle=.62+.38*T.MathUtils.smoothstep(Math.abs(x+17),12,110);
  const z=distance-20*t+3.2*Math.sin(x*.07+t*1.7);
  const ripple=brushNoise(x*.085+t*.84,distance*.23+t*3.1);
  const y=-5+(base+range*(bank+.28*ripple))*saddle*Math.sin(t*Math.PI*.58);
  xyz.push(x,y,z);
  ridgeTint.copy(tone).lerp(skyBlue,.14+.22*(1-t)+.15*ripple).multiplyScalar(.90+.16*ripple);
  rgb.push(ridgeTint.r,ridgeTint.g,ridgeTint.b);
  if(row>=4&&row<=8&&i%2===0&&Math.abs(x)<318&&y>10){
   const groveD=brushNoise(x*.028+distance*.05,row*.42);
   if(groveD+hash(i*31+row*97+Math.abs(distance))*.36>.74){
    farSprucePositions.push([x+(hash(i*13+row)-.5)*2.8,y-1.1,z+(hash(i*29+row)-.5)*2.4,4.8+hash(i*17+row*53)*6.4]);
   }
  }
  if(row&&i){const k=row*195+i;tris.push(k-196,k-195,k,k-196,k,k-1);}
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));geo.setIndex(tris);geo.computeVertexNormals();
 const smat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 smat.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,mountainU);
  shader.vertexShader='varying vec3 shP;\n'+shader.vertexShader
   .replace('#include <begin_vertex>','#include <begin_vertex>\n shP=position;')
   .replace('#include <fog_vertex>','#include <fog_vertex>\n #ifdef USE_FOG\n vFogDepth*=.58;\n #endif');
  shader.fragmentShader='varying vec3 shP;\nuniform vec3 mHorizon,mSkyCol,mSunCol,mSunDir,mChapter;\nuniform float mDusk,mNight,mRain,mTime;\nuniform sampler2D mCliffDiff;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   float canopy=sin(shP.x*.55+sin(shP.z*.42))*cos(shP.z*.52-shP.x*.35);
   float fine=sin(shP.x*1.85+shP.y*1.2)*cos(shP.z*1.7-shP.x*.9);
   float rockTex=dot(texture2D(mCliffDiff,shP.xy*.024+vec2(shP.z*.012,0.)).rgb,vec3(.3,.59,.11));
   float cShade=smoothstep(-.2,.85,sin(shP.x*.022+mTime*.045)*cos(shP.z*.018-mTime*.025))*(1.-mRain*.7)*(1.-mNight*.8);
   diffuseColor.rgb*=(.86+.12*canopy+.06*fine+.20*(rockTex-.40))*(1.-cShade*.28);
   // Subtle ridge crest rim light separating foothill silhouettes cleanly from midground Alpine peaks!
   float ridgeCrest=smoothstep(18.,54.,shP.y)*(1.-mRain*.75)*(1.-mNight*.82);
   diffuseColor.rgb+=mix(mSunCol,vec3(.88,.96,1.),.42)*ridgeCrest*(.06+.08*mDusk);
   // Three-World Distant Foothill Ecology: Ch1 Alpine pine-green -> Ch2 Tsushima crimson/amber autumn slopes -> Ch3 Icelandic dark basalt ridges!
   if(mChapter.y>.005){
    float fLum=dot(diffuseColor.rgb,vec3(.30,.59,.11));
    float autP=.5+.5*sin(shP.x*.04+shP.z*.03);
    vec3 autSlope=mix(vec3(.62,.24,.18),vec3(.86,.52,.22),autP)*clamp(fLum*1.45,.45,1.25);
    diffuseColor.rgb=mix(diffuseColor.rgb,autSlope,mChapter.y*.82);
   }
   if(mChapter.z>.005){
    float fLum=dot(diffuseColor.rgb,vec3(.30,.59,.11));
    vec3 iceSlope=mix(vec3(.14,.18,.22),vec3(.24,.30,.28),clamp(rockTex*1.5,0.,1.))*clamp(fLum*1.35,.38,1.15);
    diffuseColor.rgb=mix(diffuseColor.rgb,iceSlope,mChapter.z*.88);
   }
   float footMist=(1.-smoothstep(-4.,32.,shP.y))*(.26+.28*mChapter.z+.24*mRain);
   vec3 fTint=mix(mHorizon,mix(mHorizon,vec3(.92,.62,.42),.38),mDusk);
   fTint=mix(fTint,mSkyCol*.52,mNight*.7);
   diffuseColor.rgb=mix(diffuseColor.rgb,fTint,clamp(footMist,0.,.58));`);
 };
 land.add(new T.Mesh(geo,smat));
}
// Build soft clustered Alpine spruce silhouettes with seamless ridge-base blending (organic forested treeline!)
{
 const p=[],c=[],idx=[],dark=col('#4f736c'),mid=col('#628474'),tip=col('#89a684'),tmp=col(0);
 for(let tier=0;tier<4;tier++){
  const y0=tier*.21,y1=.46+tier*.185,r=(.43-tier*.082);
  const base=p.length/3;
  p.push(0,y1,0);tmp.copy(mid).lerp(tip,tier/3);c.push(tmp.r,tmp.g,tmp.b);
  for(let s=0;s<7;s++){
   const a=s*tau/7+tier*.48,jr=r*(.86+.26*hash(tier*19+s*11));
   p.push(Math.cos(a)*jr,y0,Math.sin(a)*jr);
   tmp.copy(dark).lerp(mid,tier/4);c.push(tmp.r,tmp.g,tmp.b);
   idx.push(base,base+1+s,base+1+(s+1)%7);
  }
 }
 const fg=new T.BufferGeometry();fg.setAttribute('position',new T.Float32BufferAttribute(p,3));fg.setAttribute('color',new T.Float32BufferAttribute(c,3));fg.setIndex(idx);fg.computeVertexNormals();
 const fm=new T.MeshLambertMaterial({vertexColors:true});
 fm.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,mountainU);
  shader.vertexShader='varying vec3 spW;varying float spTop;\n'+shader.vertexShader
   .replace('#include <begin_vertex>','#include <begin_vertex>\n spW=(instanceMatrix*vec4(position,1.)).xyz;spTop=clamp(position.y,0.,1.);')
   .replace('#include <fog_vertex>','#include <fog_vertex>\n #ifdef USE_FOG\n vFogDepth*=.58;\n #endif');
  shader.fragmentShader='varying vec3 spW;varying float spTop;\nuniform vec3 mHorizon,mSkyCol,mSunCol,mChapter;\nuniform float mDusk,mNight,mRain,mTime;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   // Soft Rayleigh aerial perspective + seamless hill-base fusion so distant pine clusters read as rich Alpine forest canopies!
   float cShade=smoothstep(-.2,.85,sin(spW.x*.022+mTime*.045)*cos(spW.z*.018-mTime*.025))*(1.-mRain*.7)*(1.-mNight*.8);
   diffuseColor.rgb*=mix(vec3(.92,.97,1.0),vec3(1.06,1.04,.94),spTop)*(1.-cShade*.24);
   diffuseColor.rgb+=mSunCol*smoothstep(.58,1.,spTop)*(.05+.07*mDusk)*(1.-mRain*.8)*(1.-mNight*.85);
   // Three-World Distant Forest Canopies: Ch1 spruce-green -> Ch2 fiery autumn red/gold ridges -> Ch3 dark subarctic pine!
   if(mChapter.y>.005){
    float spP=.5+.5*sin(spW.x*.09+spW.z*.07);
    vec3 spAut=mix(vec3(.68,.20,.14),vec3(.88,.54,.18),spP);
    diffuseColor.rgb=mix(diffuseColor.rgb,spAut*(.78+.32*spTop),mChapter.y*.86);
   }
   if(mChapter.z>.005){
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.14,.21,.22)*(.75+.35*spTop),mChapter.z*.82);
   }
   float aerial=clamp(.22+(1.-smoothstep(4.,32.,spW.y))*.18+(1.-spTop)*.14+.14*mChapter.z+.18*mRain,0.,.52);
   vec3 hazeC=mix(mix(mHorizon,mSkyCol,.28),mix(mHorizon,vec3(.92,.62,.42),.44),mDusk);
   hazeC=mix(hazeC,mSkyCol*.55,mNight*.72);
   diffuseColor.rgb=mix(diffuseColor.rgb,hazeC,aerial);`);
 };
 const count=Math.min(720,farSprucePositions.length);
 const farSpruces=new T.InstancedMesh(fg,fm,count);
 for(let i=0;i<count;i++){const [x,y,z,h]=farSprucePositions[i];const w=h*(.92+.34*hash(i*41));put(farSpruces,i,x,y,z,w,h,w,0,hash(i*29)*tau);}
 farSpruces.instanceMatrix.needsUpdate=true;
 land.add(farSpruces);
}

// Inter-Range Drifting Valley Mist Ribbons (separates Foothills, Midground Alps & Far Glacial Peaks with translucent sea-of-mist!)
{
 const mistMat=new T.ShaderMaterial({
  uniforms:{mHorizon:mountainU.mHorizon,mSkyCol:mountainU.mSkyCol,mSunCol:mountainU.mSunCol,mSunDir:mountainU.mSunDir,mDusk:mountainU.mDusk,mNight:mountainU.mNight,mRain:mountainU.mRain,mTime:mountainU.mTime,mChapter:mountainU.mChapter},
  transparent:true,depthWrite:false,side:T.DoubleSide,
  vertexShader:`varying vec2 vUv;varying vec3 vW;void main(){vUv=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`varying vec2 vUv;varying vec3 vW;
  uniform vec3 mHorizon,mSkyCol,mSunCol,mSunDir,mChapter;uniform float mDusk,mNight,mRain,mTime;
  float mh(vec2 p){p=fract(p*.1031);p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
  float mn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mh(i),mh(i+vec2(1.,0.)),f.x),mix(mh(i+vec2(0.,1.)),mh(i+vec2(1.,1.)),f.x),f.y);}
  void main(){
   float edgeX=smoothstep(0.,.14,vUv.x)*smoothstep(1.,.86,vUv.x);
   float vert=smoothstep(0.,.24,vUv.y)*pow(max(1e-4,1.-smoothstep(.26,1.,vUv.y)),1.35);
   vec2 uvW=vec2(vUv.x*8.5+mTime*.014,vUv.y*2.6);
   float billow=mn(uvW)*.62+mn(uvW*2.2+vec2(3.7,-mTime*.02))*.38;
   float wisp=smoothstep(.22,.82,billow);
   vec3 viewV=normalize(vW-cameraPosition);
   float sunAmt=pow(max(1e-4,max(0.,dot(viewV,normalize(mSunDir)))),4.0);
   vec3 baseC=mix(mix(mHorizon,vec3(.82,.94,.96),.35),mix(mHorizon,vec3(1.0,.66,.44),.55),mDusk);
   baseC=mix(baseC,vec3(.58,.64,.78),mChapter.y*.28*(1.-mNight));
   baseC=mix(baseC,vec3(.76,.82,.84),mChapter.z*.45*(1.-mNight));
   baseC=mix(baseC,mSkyCol*.48,mNight*.75);
   baseC+=mSunCol*sunAmt*.28*(1.-mRain*.8)*(1.-mNight*.85);
   float dens=(.11+.12*mChapter.z+.05*mChapter.y+.14*mRain)*(1.-mNight*.35);
   float a=edgeX*vert*(.42+.58*wisp)*dens;
   if(a<.004)discard;
   gl_FragColor=vec4(baseC,clamp(a,0.,.28));
  }`
 });
 for(const [rDist,yBase,hBand] of [[398,6,34],[568,10,48]]){
  const mPos=[],mUv=[],mIdx=[],N=64;
  for(let i=0;i<=N;i++){
   const u=i/N,th=(u-.5)*2.55,sx=Math.sin(th)*rDist,sz=-Math.cos(th)*rDist;
   mPos.push(sx,yBase-12,sz, sx,yBase+hBand,sz);
   mUv.push(u,0, u,1);
   if(i){const k=i*2;mIdx.push(k-2,k-1,k,k-1,k+1,k);}
  }
  const mg=new T.BufferGeometry();
  mg.setAttribute('position',new T.Float32BufferAttribute(mPos,3));mg.setAttribute('uv',new T.Float32BufferAttribute(mUv,2));
  mg.setIndex(mIdx);
  const mm=new T.Mesh(mg,mistMat);mm.renderOrder=1;land.add(mm);
 }
}

// === BEYOND-ASTRA EPIC DISTANT VISTAS: ANIMATED ALPINE WATERFALLS + 3D VOLUMETRIC CLOUD SEA + CREPUSCULAR GOD RAYS ===
{
 // 1) Animated Cascading Glacier & Highland Cliff Waterfalls with Rising Plunge Mist!
 const wfFallMat=new T.ShaderMaterial({
  uniforms:{mSunCol:mountainU.mSunCol,mHorizon:mountainU.mHorizon,mSkyCol:mountainU.mSkyCol,mDusk:mountainU.mDusk,mNight:mountainU.mNight,mTime:mountainU.mTime,mChapter:mountainU.mChapter},
  transparent:true,depthWrite:false,side:T.DoubleSide,
  vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 vUv;uniform vec3 mSunCol,mHorizon,mSkyCol,mChapter;uniform float mDusk,mNight,mTime;
  float h2(vec2 p){p=fract(p*.1031);p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
  float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+vec2(1.,1.)),f.x),f.y);}
  void main(){
   float widthEnv=mix(.36,.16,vUv.y);
   float cx=abs(vUv.x-.5);
   float core=1.-smoothstep(widthEnv*.35,widthEnv,cx);
   float flow1=n2(vec2(vUv.x*14.,vUv.y*7.5+mTime*2.1));
   float flow2=n2(vec2(vUv.x*26.+3.1,vUv.y*13.+mTime*3.6));
   float foam=smoothstep(.24,.82,flow1*.62+flow2*.38);
   float topLip=smoothstep(1.,.86,vUv.y);
   float plunge=smoothstep(.34,0.,vUv.y)*(1.-smoothstep(.08,.48,cx));
   float mistPuff=n2(vec2(vUv.x*5.5+mTime*.15,vUv.y*4.5-mTime*.35))*plunge;
   vec3 waterC=mix(vec3(.74,.90,.96),vec3(1.0,.99,.96),foam*.75+plunge*.45);
   waterC=mix(waterC,vec3(1.0,.78,.58),mDusk*.55);
   waterC=mix(waterC,vec3(.78,.88,.94),mChapter.z*.40);
   waterC=mix(waterC,mSkyCol*.65,mNight*.72);
   waterC+=mSunCol*foam*.22*(1.-mNight*.85);
   float a=clamp((core*(.52+.48*foam)*topLip+mistPuff*.68)*.76,0.,.82);
   if(a<.01)discard;
   gl_FragColor=vec4(waterC,a);
  }`
 });
 const wfGeo=new T.PlaneGeometry(1,1,4,10);
 {
  const wp=wfGeo.attributes.position;
  for(let i=0;i<wp.count;i++){const y=wp.getY(i);wp.setZ(i,(1-(y+.5))**1.6*2.2);}
  wfGeo.computeVertexNormals();
 }
 for(const [wx,wy,wz,ww,wh,ry] of [
  [-138,24,-358,14,44,.28],[128,28,-364,16,52,-.26],[-76,18,-324,10,32,.14],[82,20,-332,11,36,-.18],[188,26,-352,15,48,-.34]
 ]){
  const wf=new T.Mesh(wfGeo,wfFallMat);
  wf.position.set(wx,wy,wz);wf.scale.set(ww,wh,1);wf.rotation.y=ry;wf.renderOrder=2;land.add(wf);
 }

 // 2) Drifting Sculpted 3D Volumetric Cloud Sea Pillows floating around the high Alpine peaks!
 const cloudSeaMat=new T.ShaderMaterial({
  uniforms:{mSunCol:mountainU.mSunCol,mHorizon:mountainU.mHorizon,mSkyCol:mountainU.mSkyCol,mDusk:mountainU.mDusk,mNight:mountainU.mNight,mRain:mountainU.mRain,mTime:mountainU.mTime},
  transparent:true,depthWrite:false,side:T.DoubleSide,
  vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 vUv;uniform vec3 mSunCol,mHorizon,mSkyCol;uniform float mDusk,mNight,mRain,mTime;
  float ch(vec2 p){p=fract(p*.1031);p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
  float cn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(ch(i),ch(i+vec2(1.,0.)),f.x),mix(ch(i+vec2(0.,1.)),ch(i+vec2(1.,1.)),f.x),f.y);}
  void main(){
   vec2 d=(vUv-.5)*vec2(2.0,2.35);
   float oval=1.-dot(d,d);
   if(oval<=0.)discard;
   float fbm=cn(vUv*vec2(4.5,2.8)+vec2(mTime*.018,0.))*.60+cn(vUv*vec2(9.2,5.6)+vec2(mTime*.032,1.7))*.40;
   float shape=smoothstep(.12,.82,oval*.85+fbm*.42-.16);
   if(shape<.01)discard;
   float topLit=smoothstep(.22,.88,vUv.y+fbm*.18);
   vec3 belly=mix(mix(mSkyCol,mHorizon,.55)*vec3(.80,.86,.94),vec3(.62,.46,.56),mDusk*.68);
   vec3 crown=mix(vec3(1.0,.99,.95),vec3(1.0,.76,.50),mDusk*.78);
   vec3 colC=mix(belly,crown,topLit);
   colC=mix(colC,mHorizon*.88,mRain*.55);
   colC=mix(colC,mSkyCol*.42,mNight*.78);
   float alpha=shape*(.38+.14*(1.-mRain))*(1.-mNight*.35);
   gl_FragColor=vec4(colC,clamp(alpha,0.,.52));
  }`
 });
 const cPlane=new T.PlaneGeometry(1,1);
 for(const [cx,cy,cz,cw,ch] of [
  [-210,56,-415,155,34],[-95,68,-440,175,38],[18,74,-465,190,42],[135,64,-430,165,36],[235,54,-405,148,32],
  [-155,44,-375,125,26],[88,48,-382,135,28],[-32,88,-495,210,44]
 ]){
  const cm=new T.Mesh(cPlane,cloudSeaMat);
  cm.position.set(cx,cy,cz);cm.scale.set(cw,ch,1);cm.renderOrder=2;land.add(cm);
 }

 // 3) Volumetric Sun-Piercing Crepuscular God Rays (3D Diagonal Valley Light Shafts!)
 const godRayMat=new T.ShaderMaterial({
  uniforms:{mSunCol:mountainU.mSunCol,mDusk:mountainU.mDusk,mNight:mountainU.mNight,mRain:mountainU.mRain,mTime:mountainU.mTime,mChapter:mountainU.mChapter},
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
  vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 vUv;uniform vec3 mSunCol,mChapter;uniform float mDusk,mNight,mRain,mTime;
  void main(){
   float across=pow(max(1e-4,1.-abs(vUv.x-.5)*2.),2.2);
   float vertical=smoothstep(0.,.32,vUv.y)*smoothstep(1.,.18,vUv.y);
   float shimmer=.72+.28*sin(vUv.x*9.5+mTime*.22+vUv.y*2.4);
   vec3 rayC=mix(vec3(1.0,.94,.76),vec3(1.0,.64,.36),mDusk*.80);
   rayC=mix(rayC,vec3(1.0,.72,.44),mChapter.y*.45);
   rayC=mix(rayC,vec3(.56,.82,.92),mChapter.z*.65);
   float vis=(1.-mNight*.95)*(1.-mRain*.55)*(.062+.048*mDusk+.028*mChapter.y+.022*mChapter.z);
   float a=across*vertical*shimmer*vis;
   if(a<.002)discard;
   gl_FragColor=vec4(rayC*a,a);
  }`
 });
 for(const [rx,ry,rz,rw,rh,tilt] of [
  [-118,58,-280,52,145,-.36],[-42,64,-315,64,165,-.34],[32,68,-335,72,175,-.32],[112,60,-295,58,155,-.35],
  [-74,48,-220,38,118,-.38],[68,50,-235,42,124,-.34],[158,56,-275,54,145,-.36]
 ]){
  const gr=new T.Mesh(cPlane,godRayMat);
  gr.position.set(rx,ry,rz);gr.scale.set(rw,rh,1);gr.rotation.z=tilt;gr.renderOrder=3;land.add(gr);
 }

 // 4) Three-World Shimmering Mirror Valley Lake / Glacial Fjord (Swiss Turquoise -> Tsushima Sunset Mirror -> Icelandic Raindrop Fjord!)
 const mirrorLakeMat=new T.ShaderMaterial({
  uniforms:{mSunDir:mountainU.mSunDir,mSunCol:mountainU.mSunCol,mSkyCol:mountainU.mSkyCol,mHorizon:mountainU.mHorizon,mDusk:mountainU.mDusk,mNight:mountainU.mNight,mRain:mountainU.mRain,mTime:mountainU.mTime,mChapter:mountainU.mChapter},
  transparent:true,depthWrite:false,
  vertexShader:`varying vec2 vUv;varying vec3 vW;void main(){vUv=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`varying vec2 vUv;varying vec3 vW;
  uniform vec3 mSunDir,mSunCol,mSkyCol,mHorizon,mChapter;uniform float mDusk,mNight,mRain,mTime;
  float wh(vec2 p){p=fract(p*.1031);p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
  float wn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(wh(i),wh(i+vec2(1.,0.)),f.x),mix(wh(i+vec2(0.,1.)),wh(i+vec2(1.,1.)),f.x),f.y);}
  void main(){
   // Soft oval shore mask blending naturally into the valley basin
   vec2 d=(vUv-.5)*2.0;
   float r=length(d);
   float shore=1.-smoothstep(.58,.98,r);
   if(shore<.01)discard;
   // Multi-octave wind wave normal perturbation + Ch3 concentric raindrop rings!
   vec2 p=vW.xz*.11;
   float w1=wn(p+vec2(mTime*.24,mTime*.14))-wn(p+vec2(mTime*.24+.12,mTime*.14));
   float w2=wn(p*2.6-vec2(mTime*.35,-mTime*.22))-wn(p*2.6-vec2(mTime*.35,.12-mTime*.22));
   vec3 N=normalize(vec3(w1*.85+w2*.45,1.0,w2*.75-w1*.40));
   vec3 V=normalize(cameraPosition-vW);
   float fres=pow(1.-max(0.,dot(N,V)),3.4);
   // Three-world water body depth colors
   vec3 deepC=mix(vec3(.08,.34,.46),vec3(.24,.16,.28),mChapter.y);
   deepC=mix(deepC,vec3(.07,.13,.17),mChapter.z);
   deepC=mix(deepC,vec3(.03,.07,.14),mNight*.82);
   vec3 skyRefl=mix(mSkyCol,mHorizon,.58+fres*.36);
   skyRefl=mix(skyRefl,vec3(1.0,.62,.36),mDusk*.58);
   skyRefl=mix(skyRefl,mSkyCol*.45,mNight*.75);
   vec3 colW=mix(deepC,skyRefl,clamp(.30+.68*fres,0.,.94));
   // Sparkling sunlit water glints
   vec3 H=normalize(normalize(mSunDir)+V);
   float spec=pow(max(0.,dot(N,H)),64.)*(1.-mRain*.72)*(1.-mNight*.75);
   colW+=mSunCol*spec*1.25;
   // Subtle soft white shoreline ripple foam
   float foam=smoothstep(.66,.84,r)*(1.-smoothstep(.84,.97,r))*(.35+.65*wn(p*3.5+mTime*.3));
   colW=mix(colW,mix(vec3(.88,.95,.98),mHorizon,.45),foam*.32);
   gl_FragColor=vec4(colW,shore*.90);
  }`
 });
 const lakeGeo=new T.PlaneGeometry(250,210,1,1);lakeGeo.rotateX(-Math.PI/2);
 const valleyMirrorLake=new T.Mesh(lakeGeo,mirrorLakeMat);
 valleyMirrorLake.position.set(-165,-1.55,-238);valleyMirrorLake.renderOrder=1;land.add(valleyMirrorLake);
 // Upgrade sculpted hillside bluffs with real Poly Haven cliff micro-normals & 3-world seasonal adaptation!
 const bluffNor=cliffNor.clone();bluffNor.repeat.set(3.2,3.2);bluffNor.needsUpdate=true;
 for(const bm of [castleBluffMat,rightBluffMat]){
  bm.normalMap=bluffNor;bm.normalScale=new T.Vector2(.42,.42);bm.needsUpdate=true;
 }
}

// Draw leaf clusters and grass directly on local canvases; alpha-cutout silhouettes survive the close camera.
function brushTexture(w,h,paint){
 const cv=document.createElement('canvas');cv.width=w;cv.height=h;paint(cv.getContext('2d'),w,h);
 const m=new T.CanvasTexture(cv);m.colorSpace=T.SRGBColorSpace;m.anisotropy=Math.min(8,R.capabilities.getMaxAnisotropy());return m;
}
function cardGeometry(crossed){
 const a=[],uv=[],normal=[],idx=[];
 for(let k=0;k<(crossed?2:1);k++){
  const dx=Math.cos(k*1.28)*.5,dz=Math.sin(k*1.28)*.5,base=k*4;
  a.push(-dx,0,-dz,dx,0,dz,dx,1,dz,-dx,1,-dz);uv.push(0,0,1,0,1,1,0,1);
  for(let j=0;j<4;j++)normal.push(0,1,0);idx.push(base,base+1,base+2,base,base+2,base+3);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(a,3));g.setAttribute('normal',new T.Float32BufferAttribute(normal,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);return g;
}
function paintedStand(map,number,isGrass){
 // Lit, shadow-receiving grass cards with upward meadow normals, rolling wind gusts, and backlit chlorophyll SSS.
 const mat=new T.MeshLambertMaterial({map,side:T.DoubleSide,alphaTest:.28,alphaToCoverage:true});
 mat.onBeforeCompile=s=>{
   s.uniforms.windTime=grassClock;s.uniforms.fieldOrigin=meadowOrigin;s.uniforms.gSunDir=grassSunDir;s.uniforms.gSunCol=grassSunCol;s.uniforms.bikeWake=bikeWake;s.uniforms.chapterMix=mountainU.mChapter;
   s.vertexShader='uniform float windTime,fieldOrigin;uniform vec4 bikeWake;uniform vec3 chapterMix;varying float bladeH,vGust;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n bladeH=uv.y;vec3 gRoot=instanceMatrix[3].xyz;float st=fieldOrigin-gRoot.z;transformed.y*=1.+.18*chapterMix.y-.24*chapterMix.z;float wave=sin(gRoot.x*.17-windTime*1.85+st*.11)*.5+.5;vGust=wave;float wind=(.35+.85*wave)*sin(windTime*1.7+gRoot.x*.31+st*.19);transformed.x+=uv.y*uv.y*wind*'+(isGrass?'.12;':'.03;')+'vec2 wD=vec2(gRoot.x,gRoot.z+bikeWake.w)-bikeWake.xy;float wLen=length(wD);float wF=(1.-smoothstep(.8,4.8,wLen))*bikeWake.z*uv.y*uv.y;vec2 wDir=wD/max(wLen,.01);transformed.x+=wDir.x*wF*.46;transformed.z+=(wDir.y*.55+.45)*wF*.34;transformed.y*=1.-wF*.24;');
   s.fragmentShader='uniform vec3 gSunDir,gSunCol,chapterMix;varying float bladeH,vGust;\n'+s.fragmentShader
    .replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\n normal=normalize(vNormal);')
    .replace('#include <color_fragment>',`#include <color_fragment>
    diffuseColor.rgb*=mix(vec3(.70,.78,.66),vec3(1.16,1.14,.96),smoothstep(0.,.95,bladeH));
    if(chapterMix.y>.005){
     float ml=dot(diffuseColor.rgb,vec3(.299,.587,.114));
     vec3 autCard=mix(vec3(.76,.22,.10),vec3(1.08,.62,.20),smoothstep(.15,.90,bladeH))*ml*1.38;
     diffuseColor.rgb=mix(diffuseColor.rgb,autCard,chapterMix.y*.94);
    }
    if(chapterMix.z>.005){
     float ml=dot(diffuseColor.rgb,vec3(.299,.587,.114));
     vec3 iceCard=mix(vec3(.12,.19,.20),vec3(.28,.44,.38),smoothstep(.1,.9,bladeH))*ml*1.15;
     diffuseColor.rgb=mix(diffuseColor.rgb,iceCard,chapterMix.z*.94);
    }`)
    .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
    vec3 vDir=normalize(vViewPosition);
    vec3 sunV=normalize((viewMatrix*vec4(gSunDir,0.)).xyz);
    float sss=pow(clamp(dot(vDir,-normalize(sunV+normal*.32)),0.,1.),3.0);
    vec3 sssC=mix(vec3(.42,.52,.15),vec3(.68,.46,.16),chapterMix.y);
    reflectedLight.directDiffuse+=diffuseColor.rgb*gSunCol*sssC*(sss*.62+.12*vGust)*bladeH*(1.-chapterMix.z*.55);`);
 };
 mat.customProgramCacheKey=()=>isGrass?'grass-spray-sss-v2':'leaf-spray-sss-v2';
 const mesh=new T.InstancedMesh(cardGeometry(true),mat,number);mesh.frustumCulled=false;mesh.receiveShadow=true;strip.add(mesh);return mesh;
}

const grassPer=matchMedia('(pointer:coarse)').matches?96:236;
const meadowMap=await loadImgTex('./assets/meadow.webp');
meadowMap.colorSpace=T.SRGBColorSpace;meadowMap.anisotropy=Math.min(8,R.capabilities.getMaxAnisotropy());
const meadowBlades=paintedStand(meadowMap,grassPer*14,true);

const stemTint=col('#e6e4c8'),standTint=col(0),dayLeaves=col('#f6f5d7'),nightLeaves=col('#677e9d'),rainLeaves=col('#a2b2a2');
function treePlacement(section,local){
 const seed=section*12+local,s=section*20+20*hash(seed*9+4),side=local%2?1:-1;
 const vergeTree=(mod(section,5)===1&&local===3)||(mod(section,7)===4&&local===2);
 // Keep travelling trees inside the near valley corridor so they never walk through the static castle or windmill hills.
 let offset=vergeTree?8.6:12.5+11.5*hash(seed*9+1);
 if(Math.abs(mod(s-169+246,492)-246)<14.5)offset=Math.max(offset,25);
 if(side>0&&Math.abs(mod(s-63+133,266)-133)<11.5)offset=Math.max(offset,17.5);
 if(side<0&&Math.abs(mod(s-48+133,266)-133)<11.5)offset=Math.max(offset,22);
 const x=center(s)+side*offset,k=vergeTree?1.68:(.55+.85*hash(seed*9+2))*(Math.abs(x)<26?.74:.92);
 return [x,s,k,seed];
}
function stockPaintedGrass(chunk){
 for(let i=0;i<meadowBlades.count;i++){
  const section=chunk-1+Math.floor(i/grassPer),n=section*grassPer+i%grassPer,side=(i%2)*2-1;
  const s=20*(section+hash(n*11+443)), apron=mod(n,5)<2, off=apron?4.35+hash(n*13+79)*1.95:4.7+hash(n*13+79)**1.32*17;
  const x=center(s)+side*off,y=surface(x,s),z=chunk*20-s;
  const wallPhase=mod(s-48+133,266)-133;
  const hitWall=side<0&&wallPhase>=-34&&wallPhase<=49&&Math.abs(off-5.85)<1.05;
  const hitDepot=side>0&&Math.abs(mod(s-63+133,266)-133)<8.8&&off>4.6&&off<14.8;
  const hitBridge=Math.abs(mod(s-169+246,492)-246)<7.5&&off>4.5&&off<20;
  const scale=(hitWall||hitDepot||hitBridge)?0:(.60+hash(n*83+41)*.76);
  put(meadowBlades,i,x,y-.065,z,1.08*scale,scale*(.35+hash(n+847)*.28),.95*scale,0,hash(n*23+4)*Math.PI);
 }
 meadowBlades.instanceMatrix.needsUpdate=true;
}
function paintWeather(){
 // Since meadowBlades now uses real lit MeshLambertMaterial, keep its albedo bright & natural so sunlight/shadows drive mood.
 standTint.set('#eef1dc').lerp(col('#dbe6d8'),weather.rain*.25).lerp(col('#b8cae0'),weather.night*.22);
 meadowBlades.material.color.copy(standTint);peakPaint.color.copy(cloudDay).lerp(weather.horizon,.25+.38*weather.night).multiplyScalar(1-.65*weather.night);
}


// Masonry gateway with a real opening. The road can still be read through its distant silhouette.
const gate=new T.Group();fort.add(gate);gate.position.set(0,23,3.5);
function arcade(side,height,width,depth,rise){
 const outer=new T.Shape();outer.moveTo(-width/2,0);outer.lineTo(-width/2,height);outer.lineTo(width/2,height);outer.lineTo(width/2,0);
 outer.lineTo(rise,0);outer.lineTo(rise,height*.40);outer.absarc(0,height*.40,rise,0,Math.PI,false);outer.lineTo(-rise,0);outer.closePath();
 const mat=material(side);return new T.Mesh(new T.ExtrudeGeometry(outer,{depth,bevelEnabled:false,curveSegments:12}),mat);
}
const arch=arcade('#a99578',18,25,5,6.7);gate.add(arch);
part(gate,box,'#856e5e',0,18,2.6,26,1.25,6.4);
for(const sign of [-1,1]){
 part(gate,box,'#c4b092',sign*10.7,7.8,5.35,1.45,16,1.1);
 for(const lvl of [3,8,13,16])part(gate,box,'#b6a180',sign*10.0,lvl,5.22,4.82,.38,.73);
}
function stonesOfArch(){
 const tiles=new T.InstancedMesh(box,material('#dbc4a0'),17);
 for(let i=0;i<17;i++){const angle=.06+(i+.5)*(Math.PI-.12)/17;put(tiles,i,7.17*Math.cos(angle),7.24+7.17*Math.sin(angle),5.22,1.26,.85,.76,0,0,angle-Math.PI/2);}
 gate.add(tiles);
}
stonesOfArch();
for(const [x,y,z,scale] of [[-13,40,2,1.0],[12,44,-2,1.14],[0,53,0,1.36]]){
 const ring=part(fort,cyl,'#927762',x,y,z,4.25*scale,.7,4.25*scale);
 part(fort,cyl,'#b49b79',x,y+1,z,4.60*scale,.46,4.60*scale);
 for(let i=0;i<8;i++){
  const a=i*tau/8;part(fort,box,'#5b6064',x+Math.cos(a)*4.03*scale,y+.64,z+Math.sin(a)*4.03*scale,.45,1,.46);
 }
}
const banner=part(fort,new T.PlaneGeometry(5.3,1.7,8,1),'#ba553b',3.3,63.7,0,1,1,1);banner.material.side=T.DoubleSide;
part(fort,cyl,'#8b7656',.45,62,0,.14,5.5,.14);
// Stacked buttresses and a grass cap tie the distant walls into the rock.
part(fort,new T.IcosahedronGeometry(1,1),'#84918c',1,4,-4,37,25,25);
part(fort,new T.IcosahedronGeometry(1,1),'#819b6f',0,21,-4,29,7,21);
const ledgeMat=material('#8a907d'),ledge=new T.InstancedMesh(rock,ledgeMat,61);
for(let i=0;i<61;i++){
 const a=hash(i+90)*tau,y=hash(i*7+1)*22,r=1-.016*y;
 put(ledge,i,Math.sin(a)*31*r,1+y,Math.cos(a)*20*r-3,2+hash(i)*5,2+hash(i+31)*6,2+hash(i+11)*4,0,a,.12*Math.sin(a));
}
fort.add(ledge);



// Stroke atlas: quiet variation at field scale and individual blade marks at walking distance.
const fieldBrush=brushTexture(512,512,(g,w,h)=>{
 const im=g.createImageData(w,h);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const u=x*tau/w,v=y*tau/h;
   const fold=.45*Math.sin(3*u+2*v+Math.sin(v))+.28*Math.sin(4*v-u)+.18*Math.cos(7*u-4*v)+.09*Math.sin(13*u+9*v);
   const j=4*(y*w+x),t=.5+.5*fold;
   im.data[j]=139+55*t;im.data[j+1]=165+47*t;im.data[j+2]=125+34*t;im.data[j+3]=255;
 }
 g.putImageData(im,0,0);
 for(let i=0;i<5600;i++){
  const x=hash(i*7+19)*w,y=hash(i*11+39)*h,light=hash(i*17+55),len=1.7+hash(i*23+93)*6;
  g.strokeStyle=light>.47?'rgba(237,240,192,.22)':'rgba(67,104,88,.20)';g.lineWidth=.65+hash(i*41)*1.3;
  g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+len*.56,y-1.0,x+len,y-len*.30);g.stroke();
 }
});
fieldBrush.wrapS=fieldBrush.wrapT=T.RepeatWrapping;
const cloverTexture=await loadImgTex('./assets/grass-floor.webp');
cloverTexture.colorSpace=T.SRGBColorSpace;cloverTexture.wrapS=cloverTexture.wrapT=T.MirroredRepeatWrapping;
cloverTexture.anisotropy=Math.min(8,R.capabilities.getMaxAnisotropy());
function wovenGround(material,travelling){
 const prepare=material.onBeforeCompile;material.onBeforeCompile=s=>{
   prepare.call(material,s);s.uniforms.fieldBrush={value:fieldBrush};s.uniforms.cloverFloor={value:cloverTexture};s.uniforms.chapterMix=mountainU.mChapter;
   s.fragmentShader='uniform sampler2D fieldBrush,cloverFloor;uniform vec3 chapterMix;\n'+s.fragmentShader;
   s.fragmentShader=s.fragmentShader.replace('#include <alphamap_fragment>',`vec3 laid=texture2D(fieldBrush,p*.078).rgb;diffuseColor.rgb*=mix(vec3(1.),laid*vec3(1.93,1.53,2.04),.76);vec2 bent=p*.32+vec2(.17*sin(p.y*.37),.13*cos(p.x*.38));vec3 turf=texture2D(cloverFloor,bent).rgb;float leaves=dot(turf,vec3(.27,.64,.09));diffuseColor.rgb*=mix(vec3(.63,.78,.72),vec3(1.34,1.22,1.07),smoothstep(.045,.235,leaves));
   // Three-World Living Biome Ground Transformation: Ch1 Ghibli Alpine -> Ch2 Tsushima Golden Autumn & Maple Carpets -> Ch3 Death Stranding Icelandic Volcanic Moss!
   if(chapterMix.y>.005){
    float gLum=dot(diffuseColor.rgb,vec3(.299,.587,.114));
    float leafPatch=smoothstep(.42,.88,.5+.5*sin(p.x*.22+sin(p.y*.18)*1.8)*cos(p.y*.20-p.x*.15));
    vec3 autumnGrass=vec3(.92,.68,.30)*gLum*1.12;
    vec3 fallenMaple=vec3(.86,.30,.18)*gLum*1.05;
    diffuseColor.rgb=mix(diffuseColor.rgb,mix(autumnGrass,fallenMaple,leafPatch*.52),chapterMix.y*.88);
   }
   if(chapterMix.z>.005){
    float gLum=dot(diffuseColor.rgb,vec3(.299,.587,.114));
    float mossPillow=smoothstep(.18,.78,.5+.5*sin(p.x*.28+sin(p.y*.24)*1.6)*cos(p.y*.25-p.x*.19));
    vec3 volcanicSoil=vec3(.22,.25,.28)*(0.65+leaves*1.55);
    vec3 icelandMoss=vec3(.34,.44,.25)*(0.60+gLum*1.15);
    diffuseColor.rgb=mix(diffuseColor.rgb,mix(volcanicSoil,icelandMoss,mossPillow*.78),chapterMix.z*.92);
   }
   #include <alphamap_fragment>`)
    .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n float turfH=leaves*.040;vec3 gvx=dFdx(-vViewPosition),gvy=dFdy(-vViewPosition);vec3 gbx=cross(gvy,normal),gby=cross(normal,gvx);float gdet=dot(gvx,gbx);vec3 turfN=normal-sign(gdet)*(gbx*dFdx(turfH)+gby*dFdy(turfH))/max(abs(gdet),1e-7);normal=normalize(mix(normal,turfN,(1.-smoothstep(10.,44.,length(vViewPosition)))*.76));')
    .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
     #if NUM_DIR_LIGHTS > 0
     float hillFres=pow(max(1e-4,1.-abs(dot(normal,normalize(vViewPosition)))),3.2)*smoothstep(.15,.85,normal.y);
     vec3 fresTint=mix(vec3(.24,.26,.14),vec3(.32,.18,.10),chapterMix.y);
     fresTint=mix(fresTint,vec3(.14,.22,.24),chapterMix.z);
     reflectedLight.indirectDiffuse+=diffuseColor.rgb*directionalLights[0].color*fresTint*hillFres*.55;
     #endif`);
   if(travelling){
    s.vertexShader='attribute float roadOffset;varying float signedVerge;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n signedVerge=roadOffset;');
    s.fragmentShader='varying float signedVerge;\n'+s.fragmentShader.replace('#include <alphamap_fragment>','float bankWidth=abs(signedVerge)-3.28+.28*sin(p.y*1.2)+.12*cos(p.y*2.8)+.55*(leaves-.16);float worn=1.-smoothstep(-.12,.78,bankWidth);vec3 vergeSoil=mix(vec3(.42,.32,.17),vec3(.19,.22,.24),chapterMix.z);diffuseColor.rgb=mix(diffuseColor.rgb,vergeSoil*(.74+leaves),worn*.91);\n#include <alphamap_fragment>');
   }
 };
 material.customProgramCacheKey=()=>travelling?'woven-riding-meadow-v2':'woven-terrace-v2';
}
wovenGround(strip.children[1].material,true);wovenGround(material('#7caa50'),false);wovenGround(material('#92b25b'),false);
// Suppress plastic specular glare on all grassy terrain slopes.
for(const gm of [strip.children[1].material,material('#7caa50'),material('#92b25b'),material('#81a658')]){gm.roughness=.98;gm.metalness=0;gm.envMapIntensity=.16;}
// Sculpted angular geological boulder: fractured granite cleavage planes, crisp ridges, flat grounded base & lichen highlights!
const cragShape=new T.IcosahedronGeometry(1,2),rockPos=cragShape.attributes.position,rockColors=[];
const faceStone=col('#787e7e'),edgeStone=col('#b6b29f'),lichen=col('#889b62'),stoneColor=col(0);
for(let i=0;i<rockPos.count;i++){
 let x=rockPos.getX(i),y=rockPos.getY(i),z=rockPos.getZ(i);
 const rNoise=ridgedNoise(x*2.4+3.8,z*2.4+y*1.2+9.2);
 const bNoise=brushNoise(x*4.2+1.7,z*4.2-y*.9+5.3);
 // 3 oblique natural geological cleavage facets carve crisp flat stone faces (zero potato/egg silhouette!)
 const cutA=Math.max(0,x*.62+y*.58+z*.52-.56);
 const cutB=Math.max(0,-x*.55+y*.66-z*.50-.54);
 const cutC=Math.max(0,x*.38+y*.35-z*.85-.58);
 const facet=1.-cutA*.48-cutB*.44-cutC*.42;
 const f=(.84+rNoise*.26+bNoise*.12)*facet;
 const nx=x*f+.08*y,ny=Math.max(-.46,y*.74*facet+rNoise*.14-.04),nz=z*f;
 rockPos.setXYZ(i,nx,ny,nz);
 stoneColor.copy(faceStone).lerp(edgeStone,clamp((x-y*.25+1)*.26+.52*rNoise,0,1)).lerp(lichen,T.MathUtils.smoothstep(y+bNoise*.50,.64,1.02)*.78);
 rockColors.push(stoneColor.r,stoneColor.g,stoneColor.b);
}
cragShape.computeVertexNormals();cragShape.setAttribute('color',new T.Float32BufferAttribute(rockColors,3));stones.geometry=cragShape;
stones.material=new T.MeshStandardMaterial({vertexColors:true,roughness:1});stones.receiveShadow=true;
const crags=new T.InstancedMesh(cragShape,stones.material,110);
const thicket=new T.InstancedMesh(foliage,tops.material,330), brushTrunks=new T.InstancedMesh(cyl,material('#836143'),110);
const knolls=[
 [-49,-53,27,11,25],[-66,-99,30,17,29],[64,-43,29,9,25],[72,-91,40,21,34],
 [-86,-138,43,26,27],[53,-129,31,16,25],[-58,-152,36,20,30],[102,-148,53,29,36]
];
for(const hill of knolls)hill[0]+=Math.sign(hill[0])*10;
const leftKnolls=knolls.filter(h=>h[0]<0),rightKnolls=knolls.filter(h=>h[0]>=0);
const hillsidesL=new T.InstancedMesh(bluff,material('#81a658'),leftKnolls.length);
const hillsidesR=new T.InstancedMesh(bluff,material('#81a658'),rightKnolls.length);
for(let i=0;i<leftKnolls.length;i++){const [x,z,rx,ry,rz]=leftKnolls[i];put(hillsidesL,i,x,-4,z,rx,ry,rz);}
for(let i=0;i<rightKnolls.length;i++){const [x,z,rx,ry,rz]=rightKnolls[i];put(hillsidesR,i,x,-4,z,rx,ry,rz);}
const cragsL=new T.InstancedMesh(cragShape,stones.material,55),cragsR=new T.InstancedMesh(cragShape,stones.material,55);
let cLi=0,cRi=0;
for(let i=0;i<110;i++){
 const [cx,cz,rx,ry,rz]=knolls[i%knolls.length],a=hash(i*23+13)*tau,r=.26+.67*hash(i*29+75),x=cx+Math.cos(a)*rx*r,z=cz+Math.sin(a)*rz*r;
 const y=terraceY(x,z,cx,cz,rx,rz,-4,ry),k=.70+hash(i*11+97)*1.45;
 put(brushTrunks,i,x,y+.82*k,z,.19*k,1.82*k,.19*k,0,a,.12);
 for(let j=0;j<3;j++){const b=j*tau/3+a;put(thicket,i*3+j,x+.74*k*Math.cos(b),y+(1.8+.45*j)*k,z+.63*k*Math.sin(b),1.39*k,1.35*k,1.43*k,0,b);}
 const rx2=cx+Math.cos(a)*rx*(.75+.15*hash(i*67)),rz2=cz+Math.sin(a)*rz*.81;
 if(cx<0&&cLi<55)put(cragsL,cLi++,rx2,terraceY(rx2,rz2,cx,cz,rx,rz,-4,ry)-.52,rz2,2.7*k,2.8*k,3.1*k,0,a,.24*Math.sin(a));
 else if(cx>=0&&cRi<55)put(cragsR,cRi++,rx2,terraceY(rx2,rz2,cx,cz,rx,rz,-4,ry)-.52,rz2,2.7*k,2.8*k,3.1*k,0,a,.24*Math.sin(a));
}
cragsL.count=cLi;cragsR.count=cRi;
castleEstate.add(hillsidesL,cragsL,brushTrunks,thicket);millEstate.add(hillsidesR,cragsR);

// Sample the very triangles used by the recycled grass ribbon. Narrow props stay grounded on steep slopes.
function surface(x,s){
 const start=Math.floor(s/2.5)*2.5,t=(s-start)/2.5,c0=center(start),c1=center(start+2.5);
 const offset=x-(c0+(c1-c0)*t);let right=1;while(right<shoulderOffsets.length-1&&offset>shoulderOffsets[right])right++;
 const a=shoulderOffsets[right-1],b=shoulderOffsets[right],u=clamp((offset-a)/(b-a),0,1);
 const h00=height(c0+a,start),h11=height(c1+b,start+2.5);
 if(u>t)return h00*(1-u)+height(c0+b,start)*(u-t)+h11*t;
 return h00*(1-t)+height(c1+a,start+2.5)*(t-u)+h11*u;
}
const leafDabs=brushTexture(256,256,(g,w,h)=>{
 g.fillStyle='#a0af8b';g.fillRect(0,0,w,h);
 for(let i=0;i<3100;i++){
  const x=hash(i*47+7)*w,y=hash(i*53+3)*h,angle=-.76+hash(i*61)*1.32;
  const value=brushNoise(x*.042,y*.048)*.70+hash(i*67)*.30;
  g.fillStyle=value>.61?'#d0d9ab':value>.52?'#b5c49c':value>.41?'#98a987':'#798e76';
  g.beginPath();g.ellipse(x,y,1.4+hash(i*71)*3.0,.82+hash(i*79)*1.48,angle,0,tau);g.fill();
 }
});leafDabs.wrapS=leafDabs.wrapT=T.RepeatWrapping;
for(const m of [trees,tops,boughs]){
 m.material.onBeforeCompile=shader=>{
  shader.uniforms.leafDabs={value:leafDabs};
  shader.vertexShader='varying vec3 leafCoord;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nleafCoord=position;');
  shader.fragmentShader='varying vec3 leafCoord;uniform sampler2D leafDabs;\n'+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n vec2 leafUV=leafCoord.xy*.55+leafCoord.z*vec2(.21,.31); vec3 marks=texture2D(leafDabs,leafUV).rgb;diffuseColor.rgb*=mix(vec3(1.),marks*vec3(2.38,2.05,2.56),.83);');
 };
 m.material.needsUpdate=true;
}
// Broken buttresses carry the gate down into the hillside.
const spine=new T.CatmullRomCurve3([V(-34,-3,17),V(-22,11,11),V(-7,21,4),V(7,23,0),V(21,12,-5),V(35,-2,-10)]);
const sill=new T.InstancedMesh(cragShape,stones.material,50);
for(let i=0;i<50;i++){
 const at=spine.getPoint((i%25)/24),lower=i>=25;
 put(sill,i,at.x,at.y-(lower?8:1),at.z+3+(lower?5:0),5.9,lower?12:6.3,8.4,0,hash(i)*.52,.08);
}
fort.add(sill);
const windows=new T.InstancedMesh(box,material('#4d5a5c'),48),eaves=new T.InstancedMesh(box,material('#af8967'),48);
for(let i=0;i<48;i++){
 const tower=i%3,ax=[0,-13,12][tower],az=[0,2,-2][tower],radius=[7,4,5][tower],h=[41,34,36][tower]+Math.floor(i/24)*4.3;
 const a=(Math.floor(i/3)%8)*tau/8+.15,x=ax+Math.sin(a)*radius,z=az+Math.cos(a)*radius;
 put(windows,i,x,h,z,.92,2.13,.36,0,a);put(eaves,i,x,h-1.04,z,.99,.19,.53,0,a);
}
fort.add(windows,eaves);
for(const [x,z,s] of [[-13,2,.72],[12,-2,.92],[0,0,1.22]]){
 const y=x===0?54.4:x<0?44.8:47.8;
 part(fort,cyl,'#734e46',x,y,z,6.8*s,.55,6.8*s);
 part(fort,cyl,'#b78965',x,y-.52,z,6.45*s,.42,6.45*s);
}


// Dense curved grass blades (Ghost-of-Tsushima inspired): dark earthy roots, sunlit tips, rolling world wind & backlit SSS.
const swardVertices=[],swardColors=[],swardIndices=[];
for(let i=0;i<(matchMedia('(pointer:coarse)').matches?140:228);i++){
 const n=i*37+81,x=(hash(n)-.5)*2.08,z=(hash(n+1)-.5)*2.78;
 const seedPlume=i%9===0;
 const tall=seedPlume?(.34+.26*hash(n+2)):(.12+.36*hash(n+2)),angle=tau*hash(n+3),width=(seedPlume?.014:.016)+.023*hash(n+4);
 const dx=width*Math.cos(angle),dz=width*Math.sin(angle),lean=.10+.25*hash(n+5);
 const root=col('#3d5a2e'),mid=col('#6a8e42').lerp(col('#869d4a'),.48*hash(n+6)),tip=seedPlume?col('#d4c876').lerp(col('#e6d98c'),.5*hash(n+7)):col('#a9bc5f').lerp(col('#d4cc79'),.54*hash(n+7));
 const first=swardVertices.length/3;
 for(const [h,edge] of [[0,-1],[0,1],[.48,-.74],[.48,.74],[.82,-.38],[.82,.38],[1,0]]){
  const bend=lean*h*h;
  swardVertices.push(x+edge*dx+bend*(.35+.65*Math.sin(angle)),tall*h,z+edge*dz+bend*Math.cos(angle));
  const c=h<.5?root.clone().lerp(mid,h*2):mid.clone().lerp(tip,(h-.5)*2);
  swardColors.push(c.r,c.g,c.b);
 }
 swardIndices.push(first,first+1,first+2,first+1,first+3,first+2,first+2,first+3,first+4,first+3,first+5,first+4,first+4,first+5,first+6);
}
const swardGeo=new T.BufferGeometry();swardGeo.setAttribute('position',new T.Float32BufferAttribute(swardVertices,3));
swardGeo.setAttribute('color',new T.Float32BufferAttribute(swardColors,3));swardGeo.setIndex(swardIndices);
const bladeNormals=new Float32Array(swardVertices.length);
for(let i=1;i<bladeNormals.length;i+=3)bladeNormals[i]=1;
swardGeo.setAttribute('normal',new T.BufferAttribute(bladeNormals,3));
const swardMat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
swardMat.onBeforeCompile=shader=>{
 shader.uniforms.clockGrass=grassClock;shader.uniforms.rootStation=meadowOrigin;shader.uniforms.gSunDir=grassSunDir;shader.uniforms.gSunCol=grassSunCol;shader.uniforms.bikeWake=bikeWake;shader.uniforms.chapterMix=mountainU.mChapter;
 shader.vertexShader='uniform float clockGrass,rootStation;uniform vec4 bikeWake;uniform vec3 chapterMix;varying float vBladeTip,vWindWave;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 vec3 root=instanceMatrix[3].xyz;
 float st=rootStation-root.z;
 // Tall flowing pampas plumes in Ch2 Tsushima, rugged low tundra moss-grass in Ch3 Iceland!
 transformed.y*=1.+.22*chapterMix.y-.24*chapterMix.z;
 float wave=sin(root.x*.17-clockGrass*1.85+st*.11)*.5+.5;
 float flutter=sin(clockGrass*3.1+root.x*.63+st*.29+position.z*1.4);
 float bend=position.y*position.y*(.32+.72*wave+.20*flutter)*(1.+.25*chapterMix.y);
 transformed.x+=bend*.78;transformed.z+=bend*.32;
 // Aerodynamic slipstream wake parts & bows verge grass outward as the motorcycle roars past!
 vec2 wD=vec2(root.x,root.z+bikeWake.w)-bikeWake.xy;
 float wLen=length(wD);
 float wTip=clamp(position.y/.36,0.,1.);
 float wF=(1.-smoothstep(.7,4.9,wLen))*bikeWake.z*wTip*wTip;
 vec2 wDir=wD/max(wLen,.01);
 transformed.x+=wDir.x*wF*.44;transformed.z+=(wDir.y*.55+.45)*wF*.32;
 transformed.y*=(1.-smoothstep(38.,78.,-root.z-modelMatrix[3].z))*(1.-wF*.28);
 vBladeTip=clamp(position.y/.42,0.,1.);vWindWave=wave;`);
 shader.fragmentShader='uniform vec3 gSunDir,gSunCol,chapterMix;varying float vBladeTip,vWindWave;\n'+shader.fragmentShader
  .replace('#include <color_fragment>',`#include <color_fragment>
  if(chapterMix.y>.005){
   vec3 pampasRoot=vec3(.42,.12,.06),pampasMid=vec3(.88,.34,.10),pampasPlume=vec3(1.00,.78,.36);
   vec3 pampasCol=vBladeTip<.55?mix(pampasRoot,pampasMid,vBladeTip/.55):mix(pampasMid,pampasPlume,(vBladeTip-.55)/.45);
   diffuseColor.rgb=mix(diffuseColor.rgb,pampasCol,chapterMix.y*.96);
  }
  if(chapterMix.z>.005){
   vec3 iceRoot=vec3(.07,.12,.14),iceTip=vec3(.20,.36,.32);
   diffuseColor.rgb=mix(diffuseColor.rgb,mix(iceRoot,iceTip,vBladeTip),chapterMix.z*.95);
  }`)
  .replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\n normal=normalize(vNormal);')
  .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
  vec3 vDir=normalize(vViewPosition);
  vec3 sunV=normalize((viewMatrix*vec4(gSunDir,0.)).xyz);
  float sss=pow(max(1e-4,dot(vDir,-normalize(sunV+normal*.32))),2.6);
  float windSheen=smoothstep(.30,.92,vWindWave)*(vBladeTip*vBladeTip);
  float dewGlint=pow(max(1e-4,dot(reflect(-sunV,normal),vDir)),14.)*vBladeTip*.24;
  vec3 sssTint=mix(vec3(.62,.72,.20),vec3(.88,.56,.18),chapterMix.y);
  sssTint=mix(sssTint,vec3(.26,.40,.30),chapterMix.z);
  reflectedLight.directDiffuse+=diffuseColor.rgb*gSunCol*(sssTint*sss*1.02+vec3(.34,.40,.16)*windSheen+vec3(.42,.46,.28)*dewGlint)*vBladeTip;`);
};
const vergeBands=matchMedia('(pointer:coarse)').matches?3:6,swardRows=58;
const sward=new T.InstancedMesh(swardGeo,swardMat,swardRows*2*vergeBands);sward.frustumCulled=false;sward.receiveShadow=true;strip.add(sward);
function stockSward(chunk){
 let count=0;
 const bandOffsets=[4.08,5.15,6.65,8.9,12.2,16.4];
 for(let r=0;r<swardRows;r++)for(const side of [-1,1])for(let band=0;band<vergeBands;band++){
  const cell=chunk*10-10+r,n=cell*431+side*97+band*23;
  const station=cell*2+1.2*hash(n),offset=bandOffsets[band]+.68*hash(n+2);
  const x=center(station)+side*offset,nearDepot=side>0&&Math.abs(mod(station-63+133,266)-133)<8.8;
  if(nearDepot&&offset>4.6&&offset<14.8)continue;
  if(Math.abs(mod(station-169+246,492)-246)<7.5&&offset>4.6&&offset<20)continue;
  const wallPhase=mod(station-48+133,266)-133;
  if(side<0&&wallPhase>=-34&&wallPhase<=49&&Math.abs(offset-5.85)<1.05)continue;
  const base=surface(x,station),slopeX=(surface(x+.34,station)-base)/.34;
  const slopeZ=(surface(x,station-.34)-base)/.34,scale=.62+.66*hash(n+6);
  put(sward,count++,x,base-.030,chunk*20-station,band===0?.96:1.38,scale,1.08,-Math.atan(slopeZ),0,Math.atan(slopeX));
 }
 sward.count=count;sward.instanceMatrix.needsUpdate=true;
}

/* EZ-Tree 1.1.0, procedural geometry.
MIT License

Copyright (c) 2024 Daniel Greenheck

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
const groveData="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";

// EZ-Tree geometry is authored offline; leaf pigments and bark are local canvas paintings.
function decodeBytes(encoded){
 const raw=atob(encoded),bytes=new Uint8Array(raw.length);
 for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
 return bytes;
}
const decompressed=new Blob([decodeBytes(groveData)]).stream().pipeThrough(new DecompressionStream('gzip'));
const roadSpecies=JSON.parse(await new Response(decompressed).text());
function treeGeometry(data){
 const g=new T.BufferGeometry(),coords=new Int16Array(decodeBytes(data.p).buffer);
 g.setAttribute('position',new T.Float32BufferAttribute(Float32Array.from(coords,v=>v/1024),3));
 g.setAttribute('normal',new T.Int8BufferAttribute(new Int8Array(decodeBytes(data.n).buffer),3,true));
 g.setAttribute('uv',new T.Uint8BufferAttribute(decodeBytes(data.uv),2,true));
 if(data.c)g.setAttribute('color',new T.Uint8BufferAttribute(decodeBytes(data.c),3,true));
 g.setIndex(new T.Uint16BufferAttribute(new Uint16Array(decodeBytes(data.i).buffer),1));
 g.computeBoundingSphere();return g;
}
// Procedural 256x256 Sobel Height-to-Normal Map generator: gives every painted leaf, blossom, pine needle & fern frond real 3D relief shading!
function makeLeafNormalMap(canvasTex,strength=2.8){
 const src=canvasTex.image,sz=256,c=document.createElement('canvas');c.width=c.height=sz;
 const ctx=c.getContext('2d');ctx.drawImage(src,0,0,sz,sz);
 const d=ctx.getImageData(0,0,sz,sz).data,h=new Float32Array(sz*sz);
 for(let i=0;i<sz*sz;i++){
  const a=d[i*4+3]/255,lum=(d[i*4]*.299+d[i*4+1]*.587+d[i*4+2]*.114)/255;
  h[i]=(lum*.65+a*.35)*a;
 }
 const out=new Uint8Array(sz*sz*4);
 for(let y=0;y<sz;y++)for(let x=0;x<sz;x++){
  const xm=x>0?x-1:0,xp=x<sz-1?x+1:sz-1,ym=y>0?y-1:0,yp=y<sz-1?y+1:sz-1;
  const dx=(h[ym*sz+xp]+2*h[y*sz+xp]+h[yp*sz+xp])-(h[ym*sz+xm]+2*h[y*sz+xm]+h[yp*sz+xm]);
  const dy=(h[yp*sz+xm]+2*h[yp*sz+x]+h[yp*sz+xp])-(h[ym*sz+xm]+2*h[ym*sz+x]+h[ym*sz+xp]);
  const nx=-dx*strength,ny=dy*strength,nz=1.0,inv=1/Math.hypot(nx,ny,nz);
  const k=(y*sz+x)*4;
  out[k]=Math.round((nx*inv*.5+.5)*255);out[k+1]=Math.round((ny*inv*.5+.5)*255);out[k+2]=Math.round((nz*inv*.5+.5)*255);out[k+3]=255;
 }
 const nm=new T.DataTexture(out,sz,sz,T.RGBAFormat);
 nm.colorSpace=T.NoColorSpace;nm.generateMipmaps=true;nm.minFilter=T.LinearMipmapLinearFilter;nm.magFilter=T.LinearFilter;
 nm.anisotropy=R.capabilities.getMaxAnisotropy();nm.needsUpdate=true;return nm;
}
// 512x512 Ghibli / Ghost of Tsushima 3-layer painterly + botanical leaf atlas with layered inter-leaf drop shadows & micro-veins:
// species 0 = Scalloped Alpine Oak | species 1 = Airy Mountain Birch | species 2 = 5-Pointed Palmate Maple!
function compoundLeaf(species){
 const tex=brushTexture(512,512,(g,w,h)=>{
  g.scale(2,2);
  const deep=[['#1a3c30','#254f38'],['#214632','#2e593a'],['#1a3d34','#28523e']][species];
  const pigment=[['#3b6a42','#629248','#9ec45a','#d8e474'],['#457444','#72a050','#b0cc64','#e0e67c'],['#34684a','#5a8f52','#94be62','#cedc74']][species];
  const drawLeaf=(len,kind)=>{
   g.beginPath();
   if(kind===2){
    g.moveTo(0,len*.45);
    g.lineTo(-len*.18,len*.18);g.lineTo(-len*.66,len*.22);g.lineTo(-len*.34,0);
    g.lineTo(-len*.78,-len*.36);g.lineTo(-len*.26,-len*.26);g.lineTo(0,-len*.92);
    g.lineTo(len*.26,-len*.26);g.lineTo(len*.78,-len*.36);g.lineTo(len*.34,0);
    g.lineTo(len*.66,len*.22);g.lineTo(len*.18,len*.18);
   }else if(kind===0){
    g.moveTo(0,len*.52);
    g.bezierCurveTo(-len*.52,len*.36,-len*.62,len*.04,-len*.36,-len*.10);
    g.bezierCurveTo(-len*.68,-len*.28,-len*.48,-len*.68,0,-len*.88);
    g.bezierCurveTo(len*.48,-len*.68,len*.68,-len*.28,len*.36,-len*.10);
    g.bezierCurveTo(len*.62,len*.04,len*.52,len*.36,0,len*.52);
   }else{
    g.moveTo(0,len*.50);
    g.bezierCurveTo(-len*.56,len*.14,-len*.42,-len*.52,0,-len*.86);
    g.bezierCurveTo(len*.46,-len*.44,len*.48,len*.18,0,len*.50);
   }
   g.closePath();
  };
  // 1) Painterly volumetric core shadow bed
  for(let b=0;b<22;b++){
   const seed=species*521+b*83,cy=54+hash(seed+3)*136,cx=54+hash(seed+5)*148,r=20+hash(seed+7)*22;
   for(let j=0;j<12;j++){
    const a=hash(seed+j*19)*tau,dist=r*(.18+.82*hash(seed+j*29));
    const lx=cx+Math.cos(a)*dist,ly=cy+Math.sin(a)*dist,len=11.5+hash(seed+j*13)*10.5;
    g.save();g.translate(lx,ly);g.rotate(a);g.fillStyle=deep[j%2];drawLeaf(len,species);g.fill();g.restore();
   }
  }
  // 2) Mid-tone botanical sprays with layered inter-leaf micro drop-shadows, woody twigs & lateral venation!
  g.shadowColor='rgba(10,24,18,0.44)';g.shadowBlur=4;g.shadowOffsetX=0;g.shadowOffsetY=2.4;
  for(let twig=0;twig<34;twig++){
   const seed=species*711+twig*109,cy=36+hash(seed+3)*146,cx=46+hash(seed+5)*164;
   const tilt=(cx-128)*.32,r=23+hash(seed+17)*25;
   g.strokeStyle='#485032';g.lineWidth=1.8;g.beginPath();g.moveTo(cx-tilt,cy+r);g.quadraticCurveTo(cx+2,cy+4,cx+tilt*.24,cy-r*.42);g.stroke();
   for(let j=0;j<19;j++){
    const y=cy+r*(1-j/13.5),side=j%2?1:-1,x=cx-tilt*(1-j/18)+side*(2.8+Math.sin(j/19*Math.PI)*r*.56);
    const a=side*(.48+.54*hash(seed+j*23)),len=9.2+hash(seed+j*17)*10.2;
    const baseCol=pigment[(j+twig)%9===0?2:(j+twig)%5<2?0:1];
    const tipCol=pigment[(j+twig)%7===0?3:(j+twig)%3===0?2:1];
    g.save();g.translate(x,y);g.rotate(a);
    const gr=g.createLinearGradient(0,len*.45,0,-len*.88);
    gr.addColorStop(0,baseCol);gr.addColorStop(1,tipCol);
    g.fillStyle=gr;drawLeaf(len,species);g.fill();
    g.shadowColor='transparent';
    g.strokeStyle='rgba(244,252,196,0.42)';g.lineWidth=.72;g.beginPath();
    g.moveTo(0,len*.38);g.lineTo(0,-len*.68);
    if(species===2){
     g.moveTo(0,len*.08);g.lineTo(-len*.46,-len*.22);g.moveTo(0,len*.08);g.lineTo(len*.46,-len*.22);
     g.moveTo(0,len*.18);g.lineTo(-len*.38,len*.14);g.moveTo(0,len*.18);g.lineTo(len*.38,len*.14);
    }else{
     g.moveTo(0,len*.05);g.lineTo(-len*.26,-len*.18);g.moveTo(0,len*.05);g.lineTo(len*.26,-len*.18);
     g.moveTo(0,-len*.22);g.lineTo(-len*.20,-len*.42);g.moveTo(0,-len*.22);g.lineTo(len*.20,-len*.42);
    }
    g.stroke();g.restore();
   }
  }
  // 3) Sunlit painterly crown-tip leaf accents & warm sunlit young buds with subtle drop shadows
  g.shadowColor='rgba(12,28,18,0.38)';g.shadowBlur=3.5;g.shadowOffsetY=2;
  for(let k=0;k<32;k++){
   const seed=species*937+k*53,ang=k*2.39996,rad=30+hash(seed+3)*66;
   const lx=128+Math.cos(ang)*rad,ly=114+Math.sin(ang)*rad*.88,len=8.5+hash(seed+9)*7.5;
   g.save();g.translate(lx,ly);g.rotate(ang+.4);
   g.fillStyle=k%5===0?'#e6df76':(k%3?pigment[2]:pigment[3]);drawLeaf(len,species);g.fill();g.restore();
  }
 });
 tex.anisotropy=R.capabilities.getMaxAnisotropy();return tex;
}
// Real Poly Haven CC0 Jolcham Oak Bark photogrammetry PBR + Warm Meadow Ground Bounce & Sky-Fill Shadow Lift!
const treeBarkDiff=barkDiff.clone(),treeBarkNor=barkNor.clone();
treeBarkDiff.repeat.set(1.6,3.8);treeBarkDiff.needsUpdate=true;
treeBarkNor.repeat.set(1.6,3.8);treeBarkNor.needsUpdate=true;
const stemMaterial=new T.MeshStandardMaterial({color:'#cfc2ae',map:treeBarkDiff,normalMap:treeBarkNor,normalScale:new T.Vector2(1.30,1.30),roughness:.92});
stemMaterial.onBeforeCompile=shader=>{
 shader.uniforms.chapterMix=mountainU.mChapter;shader.uniforms.uWet=mountainU.mRain;
 shader.vertexShader='varying vec3 barkP;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n barkP=position;');
 shader.fragmentShader='uniform vec3 chapterMix;uniform float uWet;varying vec3 barkP;\n'+shader.fragmentShader
  .replace('#include <color_fragment>',`#include <color_fragment>
  float lichen=smoothstep(.68,.95,sin(barkP.x*9.1+barkP.y*4.7)*cos(barkP.z*8.3-barkP.y*3.9))*smoothstep(.45,3.8,barkP.y);
  float rootMoss=(1.-smoothstep(.04,1.75,barkP.y))*(.56+.40*sin(barkP.x*12.+barkP.z*11.));
  float rootAO=1.-smoothstep(0.,.65,barkP.y);
  vec3 biomeBark=mix(vec3(1.),vec3(.76,.66,.58),chapterMix.y*.74);
  biomeBark=mix(biomeBark,vec3(.62,.68,.70),chapterMix.z*.78);
  diffuseColor.rgb*=biomeBark;
  vec3 mossTone=mix(vec3(.48,.86,.42),vec3(.82,.56,.28),chapterMix.y);
  mossTone=mix(mossTone,vec3(.34,.56,.40),chapterMix.z);
  vec3 lichTone=mix(vec3(.76,.94,.74),vec3(.74,.86,.88),chapterMix.z);
  diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*lichTone,lichen*(.42+.24*chapterMix.z));
  diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*mossTone,rootMoss*.84);
  diffuseColor.rgb*=1.-rootAO*.26;`)
  .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
  roughnessFactor=mix(roughnessFactor,.52,clamp(uWet*.75+chapterMix.z*.45,0.,1.));`)
  .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
  // Warm ground-meadow bounce & cool sky-fill shadow lift keep close-up oak bark furrows crisp even inside deep canopy shade!
  vec3 barkBounce=mix(vec3(.24,.26,.16),vec3(.30,.20,.14),chapterMix.y);
  barkBounce=mix(barkBounce,vec3(.16,.22,.24),chapterMix.z);
  float sideLift=.55+.45*abs(normal.x);
  reflectedLight.indirectDiffuse+=diffuseColor.rgb*barkBounce*sideLift;`);
};
stemMaterial.customProgramCacheKey=()=>'oak-bark-photogrammetry-v4';
const treePaint=roadSpecies.map((meshes,species)=>{
 const leafMap=compoundLeaf(species),leafNor=makeLeafNormalMap(leafMap,2.8);
 // AAA Foliage Shader: 512px Leaf Normal Map + SGGX Cuticle + Thickness SSS + fwidth A2C Sharpening + Meadow Bounce Lift!
 const leaves=new T.MeshStandardMaterial({map:leafMap,normalMap:leafNor,normalScale:new T.Vector2(.78,.78),roughness:.92,metalness:0,envMapIntensity:.20,vertexColors:true,alphaTest:.30,side:T.DoubleSide,alphaToCoverage:true});
  leaves.onBeforeCompile=shader=>{
  shader.uniforms.breeze=grassClock;shader.uniforms.originStation=meadowOrigin;shader.uniforms.chapterMix=mountainU.mChapter;
  shader.uniforms.uWake=bikeWake;shader.uniforms.uWet=mountainU.mRain;
  shader.vertexShader='uniform float breeze,originStation;uniform vec4 uWake;varying float canopyRim,crownLobe,crownTop,vTreeSeed,vWindWave;varying vec3 vCrownW;\n'+shader.vertexShader
   .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
   vec3 domeN=normalize(position-vec3(0.,2.55,0.)+vec3(0.,1.48,0.));
   objectNormal=normalize(mix(objectNormal,domeN,.78));`)
   .replace('#include <begin_vertex>',`#include <begin_vertex>
   float st=originStation-instanceMatrix[3].z;
   vTreeSeed=fract(sin(floor(st*.25)*127.1+floor(instanceMatrix[3].x*.5)*311.7)*43758.5453);
   float gust=sin(breeze*1.55+instanceMatrix[3].x*.22+st*.11)+.35*sin(breeze*2.8+st*.27);
   vWindWave=.5+.5*sin(breeze*1.4-st*.085+instanceMatrix[3].x*.14);
   float flutter=sin(breeze*3.9+position.z*2.2+position.x*1.7+instanceMatrix[3].x);
   float wakeD=length(vec2(instanceMatrix[3].x,instanceMatrix[3].z+uWake.w)-uWake.xy);
   float wakeRustle=exp(-wakeD*wakeD*.018)*uWake.z*smoothstep(1.2,4.5,position.y);
   transformed.x+=gust*position.y*position.y*.0066+(flutter*.028+sin(breeze*9.+position.y*2.)*.068*wakeRustle)*uv.y;
   transformed.y+=cos(breeze*3.1+position.x*1.9-position.z*1.5)*.016*uv.y;
   canopyRim=smoothstep(.46,2.68,length(position.xz)*.84+max(0.,position.y-2.1)*.72);
   crownLobe=.5+.5*(sin(position.x*2.05+position.z*1.65)*cos(position.y*1.72-position.x*.92));
   crownTop=smoothstep(1.72,4.85,position.y);
   vCrownW=(instanceMatrix*vec4(transformed,1.)).xyz;`);
  shader.fragmentShader='uniform vec3 chapterMix;uniform float breeze,uWet;varying float canopyRim,crownLobe,crownTop,vTreeSeed,vWindWave;varying vec3 vCrownW;\n'+shader.fragmentShader
   .replace('#include <alphatest_fragment>',`
    // Screen-space derivative alpha-to-coverage sharpening preserves razor-crisp leaf silhouettes across all mip levels!
    diffuseColor.a=clamp((diffuseColor.a-.28)/max(fwidth(diffuseColor.a),.001)+.5,0.,1.);
    #include <alphatest_fragment>`)
   .replace('#include <color_fragment>',`#include <color_fragment>
    float leafThin=smoothstep(.18,.82,dot(diffuseColor.rgb,vec3(.30,.59,.11)));
    float cavity=clamp(canopyRim*(.72+.38*crownLobe),0.,1.);
    // Moving wind-dappled forest sunlight pattern across canopy clusters
    float dapple=.5+.5*sin(vCrownW.x*.85+breeze*.65)*cos(vCrownW.z*.80-breeze*.48+vCrownW.y*.45);
    // Chapter 1 (Ghibli / BotW): deep cool forest-teal inner shadow -> luminous sunlit lime-gold outer puffs + wind shimmer
    vec3 coreTone=mix(vec3(.34,.54,.66),vec3(.62,.76,.76),crownTop);
    vec3 outerTone=mix(vec3(1.04,1.06,.92),vec3(1.28,1.24,.88),crownTop*.60+crownLobe*.40);
    diffuseColor.rgb*=mix(coreTone,outerTone,cavity)*(.93+.12*dapple*crownTop+.07*vWindWave*canopyRim);
    // Chapter 2 (Ghost of Tsushima): deep burgundy-wine core shadow contrasting with blazing crimson/vermilion/ginkgo outer clusters!
    if(chapterMix.y>.005){
     float tLum=dot(diffuseColor.rgb,vec3(.299,.587,.114));
     vec3 deepWine=vec3(.22,.035,.055);
     vec3 crimson=vec3(.88,.11,.08),vermilion=vec3(1.02,.32,.07),ginkgo=vec3(1.04,.68,.10);
     vec3 hiCol=vTreeSeed<.42?mix(crimson,vermilion,vTreeSeed/.42):vTreeSeed<.76?mix(vermilion,ginkgo,(vTreeSeed-.42)/.34):mix(vec3(.70,.08,.09),crimson,(vTreeSeed-.76)/.24);
     vec3 autCol=mix(deepWine,hiCol,smoothstep(.16,.90,cavity))*clamp(tLum*1.78,.32,1.32);
     diffuseColor.rgb=mix(diffuseColor.rgb,autCol,chapterMix.y*.96);
    }
    // Chapter 3 (Death Stranding Iceland): deep storm-spruce shadows + dimensional boreal pine-emerald + subtle damp crests!
    if(chapterMix.z>.005){
     float tLum=dot(diffuseColor.rgb,vec3(.299,.587,.114));
     vec3 boreCore=vec3(.08,.16,.15),boreMid=vec3(.18,.32,.27),boreTop=vec3(.30,.46,.38);
     vec3 subarctic=mix(boreCore,mix(boreMid,boreTop,crownTop*.65+crownLobe*.35),smoothstep(.10,.95,cavity))*clamp(tLum*1.75,.40,1.30);
     diffuseColor.rgb=mix(diffuseColor.rgb,subarctic,chapterMix.z*.92);
    }`)
   .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    // Calibrated leaf cuticle smoothness on sunlit crown crests + subtle rain dampness (zero white washout!)
    roughnessFactor=mix(roughnessFactor,.78,crownTop*canopyRim*.42+clamp(uWet*.40,0.,1.)*canopyRim);`)
   .replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\n normal=normalize(vNormal);')
   .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
    #if NUM_DIR_LIGHTS > 0
    vec3 lDir=directionalLights[0].direction;
    vec3 vNrm=normalize(vViewPosition);
    float ndl=dot(normal,lDir);
    // 1) Thickness-driven stained-glass chlorophyll backlit transmission (Black Myth / Tsushima SSS)
    float thinM=smoothstep(.16,.84,dot(diffuseColor.rgb,vec3(.30,.59,.11)));
    float backlit=pow(max(1e-4,dot(vNrm,-normalize(lDir+normal*.28))),2.2)*(.42+.58*thinM);
    // 2) Soft cel-warm wrap + silhouette rim + dappled crown fleck
    float softWrap=smoothstep(-.38,.78,ndl);
    float fresRim=pow(max(1e-4,1.-abs(dot(normal,vNrm))),2.5)*canopyRim*max(0.,ndl+.38);
    float sunFleck=smoothstep(.42,.92,crownLobe)*crownTop*max(0.,ndl+.25);
    // 3) Physically calibrated SGGX-inspired waxy leaf cuticle sparkle (tight exponent + colored tint, zero chalky glare!)
    vec3 halfV=normalize(lDir+vNrm);
    float cuticleSpec=min(.055,pow(max(1e-4,dot(normal,halfV)),28.)*.095*canopyRim*(.35+.65*crownTop)*(.72+.28*vWindWave))*(1.-uWet*.45);
    vec3 treeSSS=mix(vec3(.62,.68,.16),vec3(1.02,.36,.08),chapterMix.y);
    treeSSS=mix(treeSSS,vec3(.20,.38,.30),chapterMix.z);
    reflectedLight.indirectDiffuse+=diffuseColor.rgb*directionalLights[0].color*(treeSSS*backlit*canopyRim+vec3(.18,.21,.09)*softWrap*canopyRim+vec3(.24,.26,.12)*fresRim+vec3(.18,.20,.08)*sunFleck);
    // Warm sunlit meadow/ground bounce light illuminating downward-facing canopy undersides (Zelda TotK / Ghost of Tsushima!)
    float underBounce=clamp(-normal.y,0.,1.)*(.45+.55*(1.-crownTop));
    vec3 gBounce=mix(vec3(.20,.26,.11),vec3(.26,.14,.07),chapterMix.y);
    gBounce=mix(gBounce,vec3(.09,.15,.14),chapterMix.z);
    reflectedLight.indirectDiffuse+=diffuseColor.rgb*gBounce*underBounce;
    reflectedLight.directSpecular+=diffuseColor.rgb*directionalLights[0].color*mix(vec3(1.15,1.25,.85),vec3(1.25,.85,.50),chapterMix.y)*cuticleSpec;
    if(chapterMix.z>.02){
     float skyRim=pow(max(1e-4,1.-abs(dot(normal,vNrm))),2.6)*canopyRim*(.40+.60*crownTop);
     reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.36,.54,.52)*skyRim*chapterMix.z;
    }
    #endif`);
 };
 return meshes.map((data,j)=>{
  const m=new T.InstancedMesh(treeGeometry(data),j?leaves:stemMaterial,56);
  m.frustumCulled=false;m.receiveShadow=true;m.castShadow=true;strip.add(m);return m;
 });
});
// Recycled tree rows enter beyond the last visible grove. Feather only their distant pixels.
for(const mat of new Set(treePaint.flat().map(tree=>tree.material))){
 const prepare=mat.onBeforeCompile,key=mat.customProgramCacheKey();
 mat.onBeforeCompile=shader=>{
  prepare.call(mat,shader);
  shader.vertexShader='varying float groveAhead;\n'+shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n groveAhead=-(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).z;');
  shader.fragmentShader='varying float groveAhead;\n'+shader.fragmentShader
   .replace('#include <alphatest_fragment>',`#include <alphatest_fragment>
   if(groveAhead>168.){
    float coverage=1.-smoothstep(168.,222.,groveAhead);
    float ign=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    if(smoothstep(.0,.45,coverage)<ign)discard;
   }`)
   .replace('#include <fog_fragment>',`#include <fog_fragment>
   #ifdef USE_FOG
   if(groveAhead>152.){
    float hazeMix=smoothstep(152.,214.,groveAhead);
    gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,hazeMix*.92);
   }
   #endif`);
 };
 mat.customProgramCacheKey=()=>key+'-grove-range-v2';
}
function placeGrove(chunk){
 const counts=[0,0,0],variation=col(0);
 for(let i=0;i<168;i++){
  const section=chunk-1+Math.floor(i/12),[x,s,k,seed]=treePlacement(section,i%12);
  const kind=mod(i%12+section,3),idx=counts[kind]++,models=treePaint[kind];
  const y=surface(x,s)-.06,z=chunk*20-s,yaw=hash(seed*97+51)*tau;
  const chS=mod(s,2160),inCh3=chS>=1315&&chS<2095;
  // In Ch3 Bridges Bay, retire generic round broadleaf oaks completely so 58 towering 512px feathery Nordic Spruces & wind-bent pines own the skyline!
  const ch3Trim=inCh3?0.0:1.0;
  const height=k*(.83+.22*hash(seed*121+11))*ch3Trim;
  const spread=height*(.90+.22*hash(seed*87+9));
  for(const model of models)put(model,idx,x,y,z,spread,height,spread,0,yaw);
  variation.setRGB(.84+.14*hash(seed*19+15),.87+.12*hash(seed*23+17),.80+.15*hash(seed*17+21));
  models[1].setColorAt(idx,variation);
 }
 for(const pair of treePaint){for(const m of pair)m.instanceMatrix.needsUpdate=true;pair[1].instanceColor.needsUpdate=true;}
}
// The old postal oak has a split UV-mapped PolyHaven-bark trunk, low bent boughs, 3-world seasonal adaptation & dappled canopy shadows.
const postalOak=new T.Group();strip.add(postalOak);
{
 const xyz=[],uvs=[],rgb=[],indices=[],darkBark=col('#7e725e'),warmBark=col('#c2b59c'),bark=col(0);
 function bough(points,radii){
  const path=new T.CatmullRomCurve3(points.map(p=>V(...p))),steps=(points.length-1)*5,rings=9,frames=path.computeFrenetFrames(steps,false),base=xyz.length/3;
  const plen=Math.max(1,path.getLength());
  for(let i=0;i<=steps;i++){
   const f=i/steps,axis=path.getPointAt(f),t=f*(radii.length-1),j=Math.min(radii.length-2,Math.floor(t)),radius=T.MathUtils.lerp(radii[j],radii[j+1],t-j);
   for(let k=0;k<=rings;k++){
    const kk=k%rings,angle=kk*tau/rings+.18*Math.sin(f*3),r=radius*(.96+.085*Math.sin(kk*4.8+f*6.4));
    const pos=axis.clone().addScaledVector(frames.normals[i],r*Math.cos(angle)).addScaledVector(frames.binormals[i],r*Math.sin(angle));
    xyz.push(pos.x,pos.y,pos.z);uvs.push(k/rings*1.5,f*plen*.42);
    bark.copy(darkBark).lerp(warmBark,.28+.38*hash(kk*97+j*7)+.10*Math.sin(kk*2+f*7));rgb.push(bark.r,bark.g,bark.b);
    if(i&&k<rings){const stride=rings+1,u=base+(i-1)*stride+k,v=u+1;indices.push(u,v,u+stride,v,v+stride,u+stride);}
   }
  }
 }
 bough([[0,-.5,0],[.10,1.45,-.13],[-.38,3.1,.2],[-.15,4.65,.3],[.40,6.0,.1],[-.55,8.15,-.34],[-.1,10.1,-.6]],[1.15,.89,.78,.63,.46,.28,.055]);
 for(let i=0;i<6;i++){
  const a=i*tau/6+.14;
  bough([[.17*Math.cos(a),1.02,.17*Math.sin(a)],[.83*Math.cos(a),.32,.83*Math.sin(a)],[2.25*Math.cos(a),-.18,2.25*Math.sin(a)]],[.43,.40,.08]);
 }
 const leads=[[4.25,7.35,1.40],[2.05,8.5,-3.53],[-2.20,8.69,-2.92],[-4.24,6.81,.45],[-1.74,7.64,3.80],[1.70,7.96,3.20],[.35,9.71,-1.1]];
 const crowns=[];
 for(const [i,[x,y,z]] of leads.entries()){
  const h=3.12+i*.37;
  bough([[0,h,.15],[x*.31,h+.53,z*.22],[x*.65,h+1.23,z*.67],[x*.88,y-.9,z*.85],[x,y,z]],[.49-i*.022,.36,.25,.15,.044]);
  bough([[x*.65,h+1.23,z*.67],[x*.76+.65,y-.74,z*.60-.64],[x+.63,y+.49,z-.83]],[.22,.115,.037]);
  // A smaller lateral fork carries a separate hanging cluster below the crown.
  const outward=Math.hypot(x,z)||1,dx=x/outward,dz=z/outward;
  const endX=x+dx*1.25-dz*.72,endZ=z+dz*1.25+dx*.72;
  bough([[x*.82,y-1.08,z*.82],[x+dx*.60,y-.85,z+dz*.60],[endX,y-1.07,endZ]], [.125,.079,.024]);
  crowns.push([endX,y-.96,endZ,.92,.60,.94]);
  for(let j=0;j<6;j++){
   const a=j*2.399+i,spread=j===0?0:1.14+.49*hash(i*31+j*17);
   const shoulder=j===0?.84:1-.38*hash(i*81+j*13);
   crowns.push([x+spread*Math.cos(a),y+.18+hash(i*17+j)*1.24,z+spread*Math.sin(a),(1.61+.61*hash(i*31+j))*shoulder,1.05+.54*hash(i*9+j),(1.65+.45*hash(i+j*89))*shoulder]);
  }
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));geo.setIndex(indices);geo.computeVertexNormals();
 const oakBarkDiff=barkDiff.clone(),oakBarkNor=barkNor.clone();
 oakBarkDiff.repeat.set(1.2,1.2);oakBarkDiff.needsUpdate=true;
 oakBarkNor.repeat.set(1.2,1.2);oakBarkNor.needsUpdate=true;
 const oakBark=new T.MeshStandardMaterial({vertexColors:true,map:oakBarkDiff,normalMap:oakBarkNor,normalScale:new T.Vector2(1.35,1.35),roughness:.94});
 oakBark.onBeforeCompile=shader=>{
  shader.uniforms.chapterMix=mountainU.mChapter;shader.uniforms.uWet=mountainU.mRain;
  shader.vertexShader='varying vec3 oakP;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n oakP=position;');
  shader.fragmentShader='uniform vec3 chapterMix;uniform float uWet;varying vec3 oakP;\n'+shader.fragmentShader
   .replace('#include <color_fragment>',`#include <color_fragment>
   float rootMoss=(1.-smoothstep(.08,2.35,oakP.y))*(.52+.45*sin(oakP.x*5.5+oakP.z*4.8));
   float barkLichen=smoothstep(.68,.95,sin(oakP.x*7.2+oakP.y*3.8)*cos(oakP.z*6.4-oakP.y*2.9))*smoothstep(1.2,7.5,oakP.y);
   vec3 mTint=mix(vec3(.48,.84,.42),vec3(.82,.56,.28),chapterMix.y);mTint=mix(mTint,vec3(.34,.56,.42),chapterMix.z);
   diffuseColor.rgb*=mix(vec3(1.),vec3(.78,.68,.60),chapterMix.y*.7);
   diffuseColor.rgb*=mix(vec3(1.),vec3(.60,.66,.68),chapterMix.z*.78);
   diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*mTint,rootMoss*.78);
   diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.78,.94,.76),barkLichen*.42);`)
   .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
   roughnessFactor=mix(roughnessFactor,.48,clamp(uWet*.75+chapterMix.z*.45,0.,1.));`);
 };
 oakBark.customProgramCacheKey=()=>'postal-oak-photogrammetry-bark-v2';
 const wood=new T.Mesh(geo,oakBark);wood.castShadow=wood.receiveShadow=true;postalOak.add(wood);
 const leafMat=trees.material.clone();leafMat.color.set('#f5edd0');leafMat.roughness=.94;leafMat.envMapIntensity=.20;
 leafMat.onBeforeCompile=shader=>{
  shader.uniforms.breeze=grassClock;shader.uniforms.chapterMix=mountainU.mChapter;shader.uniforms.uWet=mountainU.mRain;
  shader.vertexShader='uniform float breeze;varying float oakH;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   oakH=smoothstep(5.2,10.5,instanceMatrix[3].y+position.y);
   transformed.x+=sin(breeze*1.6+instanceMatrix[3].x*.4+instanceMatrix[3].z*.3)*.065*oakH;`);
  shader.fragmentShader='uniform vec3 chapterMix;uniform float uWet;varying float oakH;\n'+shader.fragmentShader
   .replace('#include <color_fragment>',`#include <color_fragment>
    diffuseColor.rgb*=mix(vec3(.52,.66,.74),vec3(1.18,1.16,.92),oakH);
    if(chapterMix.y>.005){
     float ol=dot(diffuseColor.rgb,vec3(.3,.59,.11));
     vec3 autOak=mix(vec3(.36,.08,.10),vec3(.98,.40,.12),oakH)*clamp(ol*1.9,.42,1.35);
     diffuseColor.rgb=mix(diffuseColor.rgb,autOak,chapterMix.y*.92);
    }
    if(chapterMix.z>.005){
     float ol=dot(diffuseColor.rgb,vec3(.3,.59,.11));
     vec3 iceOak=mix(vec3(.11,.20,.22),vec3(.34,.48,.44),oakH)*clamp(ol*1.85,.42,1.35);
     diffuseColor.rgb=mix(diffuseColor.rgb,iceOak,chapterMix.z*.90);
    }`)
   .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    roughnessFactor=mix(roughnessFactor,.46,clamp(uWet*.65+chapterMix.z*.5,0.,1.));`);
 };
 leafMat.customProgramCacheKey=()=>'postal-oak-canopy-3world-v2';
 const crownMesh=new T.InstancedMesh(foliage,leafMat,crowns.length);
 for(const [i,[x,y,z,sx,sy,sz]] of crowns.entries()){
  put(crownMesh,i,x,y,z,sx*.77,sy*.76,sz*.77,.15*Math.sin(i),hash(i*91)*tau,.18*Math.cos(i*2));
  crownMesh.setColorAt(i,col(i%5===0?'#a8bb58':i%3===0?'#84a250':'#688c4e'));
 }
 const canopyShadow=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});
 canopyShadow.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 canopyP;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n canopyP=(instanceMatrix*vec4(transformed,1.)).xyz;');
  shader.fragmentShader='varying vec3 canopyP;\n'+shader.fragmentShader.replace('#include <alphatest_fragment>',`#include <alphatest_fragment>
  float openings=sin(canopyP.x*5.8+sin(canopyP.z*4.0))+sin(canopyP.z*7.2-canopyP.y*3.1)+.6*cos(canopyP.x*11.3+canopyP.y*6.);
  if(openings>0.05)discard;`);
 };
 crownMesh.customDepthMaterial=canopyShadow;crownMesh.castShadow=crownMesh.receiveShadow=true;postalOak.add(crownMesh);
 // Separate sprays create a broken edge with actual gaps between leaves, in front of the shaded masses.
 const blades=[],leafRGB=[],leafIdx=[];
 for(let i=0;i<24;i++){
  const a=i*2.4,r=.20+.69*Math.sqrt(hash(i*13)),cx=r*Math.cos(a),cz=r*Math.sin(a),cy=.24*Math.sin(i*3.8);
  const tilt=a+.28*Math.sin(i),dx=Math.cos(tilt)*.18,dz=Math.sin(tilt)*.18,k=blades.length/3;
  for(const [along,across,lift] of [[-1,0,-.01],[0,.76,.045],[1,0,.012],[0,-.75,.05],[.14,0,.09]]){
   blades.push(cx+dx*along-dz*across,cy+lift,cz+dz*along+dx*across);
   const pigment=col(i%4===0?'#b5be6f':i%3===0?'#8fa359':'#688852');leafRGB.push(pigment.r,pigment.g,pigment.b);
  }
  leafIdx.push(k,k+1,k+4,k+1,k+2,k+4,k+2,k+3,k+4,k+3,k,k+4);
 }
 const sprayGeo=new T.BufferGeometry();sprayGeo.setAttribute('position',new T.Float32BufferAttribute(blades,3));sprayGeo.setAttribute('color',new T.Float32BufferAttribute(leafRGB,3));sprayGeo.setIndex(leafIdx);sprayGeo.computeVertexNormals();
 const sprayMat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 sprayMat.onBeforeCompile=shader=>{
  shader.uniforms.breeze=grassClock;shader.uniforms.gSunDir=grassSunDir;shader.uniforms.gSunCol=grassSunCol;shader.uniforms.chapterMix=mountainU.mChapter;
  shader.vertexShader='uniform float breeze;varying float oakSprayTop;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   transformed.y+=.048*sin(breeze*2.0+instanceMatrix[3].x*.9+instanceMatrix[3].z)*position.x;
   oakSprayTop=smoothstep(5.5,10.2,instanceMatrix[3].y);`);
  shader.fragmentShader='uniform vec3 gSunDir,gSunCol,chapterMix;varying float oakSprayTop;\n'+shader.fragmentShader
   .replace('#include <color_fragment>',`#include <color_fragment>
    diffuseColor.rgb*=mix(vec3(.56,.68,.76),vec3(1.22,1.18,.94),oakSprayTop);
    if(chapterMix.y>.005){
     float sl=dot(diffuseColor.rgb,vec3(.3,.59,.11));
     diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.42,.08,.10),vec3(1.02,.46,.14),oakSprayTop)*clamp(sl*1.9,.42,1.35),chapterMix.y*.92);
    }
    if(chapterMix.z>.005){
     float sl=dot(diffuseColor.rgb,vec3(.3,.59,.11));
     diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.12,.22,.24),vec3(.38,.52,.48),oakSprayTop)*clamp(sl*1.85,.42,1.35),chapterMix.z*.90);
    }`)
   .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
    vec3 vDir=normalize(vViewPosition),sunV=normalize((viewMatrix*vec4(gSunDir,0.)).xyz);
    float sss=pow(max(1e-4,dot(vDir,-normalize(sunV+normal*.25))),2.5);
    vec3 oakSss=mix(vec3(.48,.54,.16),vec3(.92,.36,.10),chapterMix.y);
    oakSss=mix(oakSss,vec3(.24,.40,.38),chapterMix.z);
    reflectedLight.directDiffuse+=diffuseColor.rgb*gSunCol*oakSss*sss*(.45+.55*oakSprayTop);`);
 };
 sprayMat.customProgramCacheKey=()=>'postal-oak-sprays-3world-v2';
 const spraysPerMass=matchMedia('(pointer:coarse)').matches?8:13,sprays=new T.InstancedMesh(sprayGeo,sprayMat,crowns.length*spraysPerMass);
 for(const [i,[x,y,z,sx,sy,sz]] of crowns.entries())for(let j=0;j<spraysPerMass;j++){
  const a=j*2.4+i*.52,h=1-2*(j+.5)/spraysPerMass,r=Math.sqrt(1-h*h),k=i*spraysPerMass+j;
  put(sprays,k,x+Math.cos(a)*sx*r*.81,y+h*sy*.81,z+Math.sin(a)*sz*r*.81,.72,.7,.79,.30+.45*h,a,.16*Math.cos(a));
 }
 sprays.receiveShadow=true;postalOak.add(sprays);
}
// Flattened, dressed alpine fieldstones interlock in offset courses with dark mortar crevices and lichen caps.
const fieldStone=new T.BoxGeometry(2,2,2,4,4,4),blocks=fieldStone.attributes.position,stoneRGB=[];
for(let i=0;i<blocks.count;i++){
 const x=blocks.getX(i),y=blocks.getY(i),z=blocks.getZ(i),px=clamp(x,-.66,.66),py=clamp(y,-.62,.62),pz=clamp(z,-.72,.72);
 const cut=V(x-px,y-py,z-pz).normalize(),n=brushNoise(x*3.4+y,z*3.5-y*1.9);
 blocks.setXYZ(i,px+cut.x*(.24+.09*n)+.05*y,py+cut.y*.23+.04*(n-.42),pz+cut.z*(.24+.09*n)-.03*x);
 const crevice=T.MathUtils.smoothstep(y,-.95,-.35);
 const c=col('#bab29c').lerp(col('#ded6bf'),n).multiplyScalar(.80+.20*crevice).lerp(col('#8fa168'),T.MathUtils.smoothstep(y+.65*n,.78,1.50)*.48);
 stoneRGB.push(c.r,c.g,c.b);
}
fieldStone.setAttribute('color',new T.Float32BufferAttribute(stoneRGB,3));fieldStone.computeVertexNormals();
const fieldStoneMat=stones.material.clone();
fieldStoneMat.onBeforeCompile=s=>{
 s.vertexShader='varying vec3 rockP;varying float rockUp;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n rockP=position+instanceMatrix[3].x;rockUp=normal.y;');
 s.fragmentShader='varying vec3 rockP;varying float rockUp;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 float vein=sin(rockP.x*11.+rockP.y*15.+sin(rockP.z*7.))*cos(rockP.z*9.-rockP.x*6.);
 float chips=sin(rockP.y*41.+rockP.z*23.)*sin(rockP.x*25.-rockP.y*31.);
 float joint=smoothstep(-.88,-.46,rockP.y);
 float capLichen=smoothstep(.45,.92,rockUp)*smoothstep(.15,.75,vein+.25);
 diffuseColor.rgb*=(.95+.15*vein+.09*chips)*(.72+.28*joint);
 diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.86,.97,.74),capLichen*.36);`);
};
const fieldWall=new T.InstancedMesh(fieldStone,fieldStoneMat,400);fieldWall.frustumCulled=false;fieldWall.castShadow=fieldWall.receiveShadow=true;strip.add(fieldWall);

// --- Pastoral Alpine Micro-Craft: Rolled Golden Hay Bales, Granite Postal Mile-Stones & Roadside Wildflower Tufts ---
const hayTex=brushTexture(256,128,(g,w,h)=>{
 g.fillStyle='#c9a252';g.fillRect(0,0,w,h);
 for(let i=0;i<900;i++){
  const x=hash(i*17+3)*w,y=hash(i*29+7)*h,len=8+hash(i*13)*18;
  g.strokeStyle=i%3?'rgba(235,204,124,.55)':'rgba(138,98,38,.45)';g.lineWidth=1.4+hash(i*7)*1.4;
  g.beginPath();g.moveTo(x,y);g.lineTo(x+len,y+(hash(i*19)-.5)*5);g.stroke();
 }
 // Twine binding bands wrapped around the bale circumference
 for(const ty of [h*.28,h*.72]){g.fillStyle='rgba(92,66,34,.75)';g.fillRect(0,ty-2,w,4);}
});
hayTex.wrapS=hayTex.wrapT=T.RepeatWrapping;
const hayGeo=new T.CylinderGeometry(.82,.82,1.38,16);hayGeo.rotateZ(Math.PI/2);
const hayMat=new T.MeshStandardMaterial({map:hayTex,bumpMap:hayTex,bumpScale:.035,roughness:.95});
const hayBales=new T.InstancedMesh(hayGeo,hayMat,18);hayBales.frustumCulled=false;hayBales.castShadow=hayBales.receiveShadow=true;strip.add(hayBales);

// Carved rounded-top granite Alpine postal mile-stone with cream crown & crimson postal band
const mileTex=brushTexture(128,128,(g,w,h)=>{
 g.fillStyle='#aba496';g.fillRect(0,0,w,h);
 for(let i=0;i<600;i++){g.fillStyle=i%2?'rgba(82,78,68,.22)':'rgba(230,224,208,.22)';g.fillRect(hash(i*19)*w,hash(i*31)*h,3,3);}
 g.fillStyle='#eee4c8';g.fillRect(0,0,w,h*.34);
 g.fillStyle='#b64636';g.fillRect(0,h*.28,w,h*.10);
});
const mileGeo=new T.CylinderGeometry(.155,.185,.74,10);
const mileMat=new T.MeshStandardMaterial({map:mileTex,roughness:.92});
const mileStones=new T.InstancedMesh(mileGeo,mileMat,10);mileStones.frustumCulled=false;mileStones.castShadow=mileStones.receiveShadow=true;strip.add(mileStones);

// Chapter 2 Roadside Carved Stone Lanterns (石灯笼) & Chapter 3 Bridges Electric-Cyan Holographic Guide Pylons!
function mergeSimple(parts){
 const pos=[],nrm=[],colA=[],idx=[];let off=0;
 for(const [g,x,y,z,sx,sy,sz,hex] of parts){
  const gg=g.index?g.toNonIndexed():g.clone();gg.scale(sx,sy,sz);gg.translate(x,y,z);
  const p=gg.attributes.position,n=gg.attributes.normal,c=col(hex);
  for(let i=0;i<p.count;i++){pos.push(p.getX(i),p.getY(i),p.getZ(i));nrm.push(n.getX(i),n.getY(i),n.getZ(i));colA.push(c.r,c.g,c.b);idx.push(off++);}
  gg.dispose();
 }
 const out=new T.BufferGeometry();
 out.setAttribute('position',new T.Float32BufferAttribute(pos,3));out.setAttribute('normal',new T.Float32BufferAttribute(nrm,3));
 out.setAttribute('color',new T.Float32BufferAttribute(colA,3));out.setIndex(idx);return out;
}
const ch2LanternGeo=mergeSimple([
 [cyl,0,.12,0,.26,.24,.26,'#928e84'],[cyl,0,.58,0,.12,.72,.12,'#a4a095'],
 [box,0,1.02,0,.36,.08,.36,'#8d8a80'],[box,0,1.22,0,.24,.30,.24,'#ffcf7a'],
 [new T.ConeGeometry(.38,.26,4),0,1.48,0,1,1,1,'#7d7b74']
]);
const ch2LanternMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.88,emissive:'#ffaa42',emissiveIntensity:1.15});
ch2LanternMat.onBeforeCompile=s=>{
 s.vertexShader='varying float lanY;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n lanY=position.y;');
 s.fragmentShader='varying float lanY;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance*=step(1.07,lanY)*step(lanY,1.37);');
};
const ch2StoneLanterns=new T.InstancedMesh(ch2LanternGeo,ch2LanternMat,10);
ch2StoneLanterns.frustumCulled=false;ch2StoneLanterns.castShadow=ch2StoneLanterns.receiveShadow=true;strip.add(ch2StoneLanterns);

const ch3PylonGeo=mergeSimple([
 [box,0,.12,0,.38,.24,.38,'#5b6468'],[box,0,.78,0,.14,1.18,.18,'#2c3438'],
 [box,0,1.42,0,.09,.48,.12,'#063c46']
]);
const ch3PylonMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.42,metalness:.55,emissive:'#00dcff',emissiveIntensity:1.35});
ch3PylonMat.onBeforeCompile=s=>{
 s.vertexShader='varying float pylY;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n pylY=position.y;');
 s.fragmentShader='varying float pylY;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance*=step(1.18,pylY);');
};
const ch3HoloPylons=new T.InstancedMesh(ch3PylonGeo,ch3PylonMat,10);
ch3HoloPylons.frustumCulled=false;ch3HoloPylons.castShadow=ch3HoloPylons.receiveShadow=true;strip.add(ch3HoloPylons);

// === SIGNATURE THREE-WORLD ROADSIDE & SKY WONDERS ===
// 1) Ch1 Windmill Valley: Storybook Painted Hot-Air Balloon Fleet drifting lazily over the sunlit Alpine valley!
const ch1Balloons=new T.Group();scene.add(ch1Balloons);
{
 const bSpecs=[[-48,46,-175,1.15,'#d9583e','#f6ebd0','#3d7a80'],[56,58,-225,.95,'#3c7e8c','#f4e8c4','#e4a842']];
 for(const [bx,by,bz,sc,cA,cB,cC] of bSpecs){
  const bg=new T.Group();bg.position.set(bx,by,bz);bg.scale.setScalar(sc);
  const bTex=brushTexture(256,128,(g,w,h)=>{
   for(let i=0;i<16;i++){g.fillStyle=i%2?cA:cB;g.fillRect(i*16,0,16,h);}
   g.fillStyle=cC;g.fillRect(0,h*.44,w,h*.14);
   g.fillStyle='#f9f1dc';g.fillRect(0,h*.42,w,3);g.fillRect(0,h*.58,w,3);
  });
  const env=new T.Mesh(new T.SphereGeometry(5.6,22,16),new T.MeshStandardMaterial({map:bTex,roughness:.84}));
  env.scale.set(1,1.22,1);bg.add(env);
  const skirt=new T.Mesh(new T.CylinderGeometry(2.3,1.3,2.2,16),material(cC));skirt.position.y=-6.4;bg.add(skirt);
  const burner=new T.Mesh(new T.SphereGeometry(.62,10,8),new T.MeshBasicMaterial({color:'#ffbe5c'}));burner.position.y=-7.6;bg.add(burner);
  const basket=new T.Mesh(box,material('#8b623c'));basket.position.y=-9.5;basket.scale.set(2.1,1.6,2.1);bg.add(basket);
  for(const sx of [-.85,.85])for(const sz of [-.85,.85]){
   const rope=new T.Mesh(cyl,material('#5a4634'));rope.position.set(sx,-8.1,sz);rope.scale.set(.06,2.6,.06);bg.add(rope);
  }
  bg.userData={baseX:bx,baseY:by,baseZ:bz,baseSc:sc,phase:bx*.07};
  ch1Balloons.add(bg);
 }
}

// 2) Ch2 Cloud-Mist Pass (Ghost of Tsushima): Roadside Vermilion Shrine Torii Gateways with Shimenawa & White Paper Shide!
const ch2WayToriiGeo=mergeSimple([
 [cyl,-1.05,1.55,0,.13,3.10,.13,'#b83224'],[cyl,1.05,1.55,0,.13,3.10,.13,'#b83224'],
 [cyl,-1.05,.18,0,.19,.36,.19,'#2c2d30'],[cyl,1.05,.18,0,.19,.36,.19,'#2c2d30'],
 [box,0,2.52,0,2.62,.16,.14,'#b83224'],[box,0,3.04,0,3.12,.18,.22,'#c83a28'],
 [box,0,3.18,0,3.34,.14,.28,'#26292e'],[box,0,2.78,0,.28,.44,.16,'#1f2226'],
 [box,0,2.78,0,.16,.28,.19,'#d9ac4c'],[box,0,2.38,0,2.05,.09,.09,'#c8a96e'],
 [box,-.52,2.22,0,.11,.24,.03,'#f6f1e4'],[box,0,2.18,0,.11,.26,.03,'#f6f1e4'],[box,.52,2.22,0,.11,.24,.03,'#f6f1e4']
]);
const ch2WayToriiMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.68,metalness:.06});
const ch2WayTorii=new T.InstancedMesh(ch2WayToriiGeo,ch2WayToriiMat,10);
ch2WayTorii.frustumCulled=false;ch2WayTorii.castShadow=ch2WayTorii.receiveShadow=true;strip.add(ch2WayTorii);

// 2B) Ch2 Floating Warm Golden Wish Sky-Lanterns ascending gently across the crimson dusk sky!
const ch2LanternSkyGeo=new T.CylinderGeometry(.24,.17,.48,8);
const ch2LanternSkyMat=new T.MeshBasicMaterial({color:'#ffba52',transparent:true,opacity:.88});
const ch2SkyLanterns=new T.InstancedMesh(ch2LanternSkyGeo,ch2LanternSkyMat,28);
ch2SkyLanterns.frustumCulled=false;ch2SkyLanterns.visible=false;scene.add(ch2SkyLanterns);

// 3) Ch3 Bridges Bay (Death Stranding): Glowing Golden Chiral Crystal Clusters sprouting beside basalt shoulders + Distant Ethereal BT Sky Strands!
const ch3CrystalGeo=mergeSimple([
 [new T.ConeGeometry(.14,1.05,5),0,.52,0,1,1,1,'#ffbe38'],
 [new T.ConeGeometry(.11,.82,5),.16,.38,.08,.95,1,.95,'#ffd45e'],
 [new T.ConeGeometry(.10,.74,5),-.15,.34,-.06,.95,1,.95,'#f0a424'],
 [new T.ConeGeometry(.09,.56,5),.04,.26,-.16,.9,1,.9,'#ffcb4a'],
 [new T.ConeGeometry(.08,.48,5),-.08,.22,.15,.9,1,.9,'#e89c1e']
]);
const ch3CrystalMat=new T.MeshStandardMaterial({vertexColors:true,metalness:.72,roughness:.20,emissive:'#ffaa1c',emissiveIntensity:1.15});
const ch3ChiralCrystals=new T.InstancedMesh(ch3CrystalGeo,ch3CrystalMat,16);
ch3ChiralCrystals.frustumCulled=false;ch3ChiralCrystals.castShadow=true;strip.add(ch3ChiralCrystals);

// Ethereal vertical Death Stranding sky strands hanging faintly in the distant Icelandic mist!
const ch3StrandMat=new T.ShaderMaterial({
 uniforms:{uAlpha:{value:0},uTime:grassClock},
 transparent:true,depthWrite:false,side:T.DoubleSide,
 vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec2 vUv;uniform float uAlpha,uTime;
 void main(){
  float xC=1.-smoothstep(.0,.5,abs(vUv.x-.5));
  float sway=sin(vUv.y*12.-uTime*.9)*.18;
  float yFade=smoothstep(0.,.22,vUv.y)*smoothstep(1.,.65,vUv.y);
  float a=pow(max(1e-4,xC),2.2)*yFade*(.65+.35*sway)*uAlpha;
  if(a<.004)discard;
  gl_FragColor=vec4(.06,.09,.12,a);
 }`
});
const ch3Strands=new T.Group();ch3Strands.visible=false;land.add(ch3Strands);
for(const [sx,sy,sz,w,h] of [[-128,44,-265,2.2,92],[-64,50,-295,1.8,108],[18,48,-315,2.4,116],[88,42,-278,1.9,96],[152,46,-290,2.1,104],[-16,54,-250,1.5,82]]){
 const sm=new T.Mesh(new T.PlaneGeometry(w,h),ch3StrandMat);sm.position.set(sx,sy,sz);ch3Strands.add(sm);
}

// Hand-painted 5-pointed Japanese Autumn Maple Leaf cutout (Ch2) & delicate Golden Chiral Dust Motes (Ch3)!
const mapleLeafTex=brushTexture(64,64,(g,w,h)=>{
 g.clearRect(0,0,w,h);g.translate(w/2,h/2+4);g.fillStyle='#ffffff';
 g.beginPath();
 const pts=[[0,-26],[5,-10],[18,-18],[12,-4],[24,2],[10,8],[14,18],[3,11],[0,22],[-3,11],[-14,18],[-10,8],[-24,2],[-12,-4],[-18,-18],[-5,-10]];
 pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill();
});
const mapleLeafGeo=new T.PlaneGeometry(.24,.24);
const mapleLeafMat=new T.MeshLambertMaterial({map:mapleLeafTex,alphaTest:.42,color:'#ffffff',side:T.DoubleSide});
const ch2MapleLeaves=new T.InstancedMesh(mapleLeafGeo,mapleLeafMat,48);
ch2MapleLeaves.frustumCulled=false;ch2MapleLeaves.visible=false;scene.add(ch2MapleLeaves);
const leafPal=[col('#d83c26'),col('#e86828'),col('#f0a832'),col('#b82822')];
for(let i=0;i<48;i++)ch2MapleLeaves.setColorAt(i,leafPal[i%leafPal.length]);

const chiralGeo=new T.OctahedronGeometry(.032,0);
const chiralMat=new T.MeshBasicMaterial({color:'#ffbe42',transparent:true,opacity:.58,blending:T.AdditiveBlending,depthWrite:false});
const ch3ChiralMotes=new T.InstancedMesh(chiralGeo,chiralMat,42);
ch3ChiralMotes.frustumCulled=false;ch3ChiralMotes.visible=false;scene.add(ch3ChiralMotes);

// Ch1 Windmill Valley: 44 Sunlit Drifting Cherry/Apple Blossom Petals fluttering lazily in the alpine breeze!
const sakuraPetalTex=brushTexture(64,64,(g,w,h)=>{
 g.clearRect(0,0,w,h);g.translate(w/2,h/2);g.fillStyle='#ffffff';
 g.beginPath();g.moveTo(0,22);g.bezierCurveTo(-16,10,-18,-12,-6,-20);g.lineTo(0,-14);g.lineTo(6,-20);g.bezierCurveTo(18,-12,16,10,0,22);g.fill();
});
const ch1SakuraPetals=new T.InstancedMesh(new T.PlaneGeometry(.15,.15),new T.MeshLambertMaterial({map:sakuraPetalTex,alphaTest:.35,color:'#ffffff',emissive:'#582c36',emissiveIntensity:.35,side:T.DoubleSide}),44);
ch1SakuraPetals.frustumCulled=false;ch1SakuraPetals.visible=false;scene.add(ch1SakuraPetals);
const sakuraPal=[col('#ffd2e0'),col('#ffeaf0'),col('#ffffff'),col('#ffbed2')];
for(let i=0;i<44;i++)ch1SakuraPetals.setColorAt(i,sakuraPal[i%sakuraPal.length]);

// === BOTANICAL-GRADE 256x256 MULTI-SPECIES ALPINE WILDFLOWERS (world-station locked, Petal SSS + gentle wind wake!) ===
const wfTex=brushTexture(256,256,(g,w,h)=>{
 g.clearRect(0,0,w,h);
 // Lush multi-tiered wildflower spray: 9 varied blossoms + serrated fern-like basal leaves + unopened buds!
 const stems=[[42,108,1.0],[72,72,1.15],[104,56,1.25],[136,46,1.3],[168,68,1.15],[198,96,1.05],[218,128,.9],[118,98,1.05],[158,108,1.0]];
 for(const [bx,by,sc] of stems){
  // Curved botanical stem
  g.strokeStyle='#3f6b2e';g.lineWidth=4.6*sc;g.lineCap='round';
  g.beginPath();g.moveTo(w*.5+(bx-w*.5)*.40,h-2);g.quadraticCurveTo(bx+(w*.5-bx)*.18,by+64,bx,by+10);g.stroke();
  // Lush layered botanical leaves along stem
  g.fillStyle='#4f7e38';
  g.beginPath();g.ellipse(bx-14*sc,by+46*sc,15*sc,5.5*sc,-.55,0,tau);g.fill();
  g.fillStyle='#639445';
  g.beginPath();g.ellipse(bx+13*sc,by+58*sc,14*sc,5.2*sc,.52,0,tau);g.fill();
  g.fillStyle='#3d682c';
  g.beginPath();g.ellipse(bx-8*sc,by+80*sc,16*sc,5.0*sc,-.38,0,tau);g.fill();
  // Layered 8-petal painted blossom (soft translucent outer petals + bright inner petals, tinted per instance by wfPalette!)
  for(let p=0;p<8;p++){
   const a=p*tau/8+.18;
   g.fillStyle=p%2?'rgba(255,255,255,.97)':'rgba(246,248,255,.90)';
   g.beginPath();g.ellipse(bx+Math.cos(a)*12.5*sc,by+Math.sin(a)*12.5*sc,10.5*sc,6.4*sc,a,0,tau);g.fill();
  }
  // Golden pollen stamen crown with crisp specular dot
  g.fillStyle='#e8a828';g.beginPath();g.arc(bx,by,6.8*sc,0,tau);g.fill();
  g.fillStyle='#ffdf72';g.beginPath();g.arc(bx-1.5*sc,by-1.5*sc,4.0*sc,0,tau);g.fill();
 }
});
const wfGeo=cardGeometry(true);
const wfMat=new T.MeshLambertMaterial({map:wfTex,alphaTest:.30,side:T.DoubleSide});
wfMat.onBeforeCompile=shader=>{
 shader.uniforms.uTime=grassClock;
 shader.uniforms.uWake=bikeWake;
 shader.uniforms.chapterMix=mountainU.mChapter;
 shader.uniforms.gSunDir=grassSunDir;shader.uniforms.gSunCol=grassSunCol;
 shader.vertexShader='varying vec2 wfUv;\nuniform float uTime;uniform vec4 uWake;\n'+shader.vertexShader
  .replace('#include <begin_vertex>',`#include <begin_vertex>
   wfUv=uv;
   float tip=smoothstep(.12,1.,uv.y);
   vec4 wfW=instanceMatrix*vec4(position,1.);
   float sway=sin(uTime*2.3+wfW.x*.85+wfW.z*.65)*.085*tip*tip;
   transformed.x+=sway;
   vec2 wfD=wfW.xz-vec2(uWake.x,uWake.y-uWake.w);
   float wfR=length(wfD);
   float wfPush=exp(-wfR*wfR*.28)*uWake.z*tip*tip*.32;
   vec2 wfDir=wfR>.01?wfD/wfR:vec2(1.,0.);
   transformed.x+=wfDir.x*wfPush;transformed.z+=wfDir.y*wfPush;`);
 shader.fragmentShader='varying vec2 wfUv;uniform vec3 chapterMix,gSunDir,gSunCol;\n'+shader.fragmentShader
  .replace('#include <color_fragment>',`
   #if defined( USE_INSTANCING_COLOR )
    float headM=smoothstep(.50,.64,wfUv.y);
    vec3 bCol=vColor;
    if(chapterMix.y>.005)bCol=mix(bCol,mix(vec3(1.0,.78,.36),vec3(.96,.42,.26),bCol.r*.5),chapterMix.y*.72);
    if(chapterMix.z>.005)bCol=mix(bCol,vec3(.78,.86,.94),chapterMix.z*.75);
    vec3 stemCol=mix(vec3(1.),vec3(.76,.62,.36),chapterMix.y*.75);
    stemCol=mix(stemCol,vec3(.52,.60,.52),chapterMix.z*.78);
    diffuseColor.rgb*=mix(stemCol,bCol,headM);
   #endif`)
  .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
   vec3 wfV=normalize(vViewPosition),wfS=normalize((viewMatrix*vec4(gSunDir,0.)).xyz);
   float petalSSS=pow(max(1e-4,dot(wfV,-normalize(wfS+normal*.3))),2.4)*smoothstep(.48,.78,wfUv.y);
   reflectedLight.directDiffuse+=diffuseColor.rgb*gSunCol*.52*petalSSS;`);
};
wfMat.customProgramCacheKey=()=>'alpine-wildflower-botanical-v3';
const wildflowers=new T.InstancedMesh(wfGeo,wfMat,144);wildflowers.frustumCulled=false;strip.add(wildflowers);
const wfPalette=[col('#ffe07a'),col('#a4c4ff'),col('#ff9c88'),col('#fffaf0'),col('#cbb2ff'),col('#ffcf96')];
for(let i=0;i<144;i++)wildflowers.setColorAt(i,wfPalette[i%wfPalette.length]);
if(wildflowers.instanceColor)wildflowers.instanceColor.needsUpdate=true;

// === PROCEDURAL UV-MAPPED BRANCHING TREE SKELETON BUILDER (wraps real PolyHaven Oak Bark PBR seamlessly!) ===
function buildBranchingTrunkGeo(branches){
 const pos=[],uv=[],idx=[];
 let vOff=0;
 for(const [pts,radii,rings=7] of branches){
  const curve=new T.CatmullRomCurve3(pts.map(p=>V(...p)));
  const steps=(pts.length-1)*4,frames=curve.computeFrenetFrames(steps,false),len=Math.max(.5,curve.getLength());
  const base=vOff;
  for(let i=0;i<=steps;i++){
   const f=i/steps,axis=curve.getPointAt(f),t=f*(radii.length-1),j=Math.min(radii.length-2,Math.floor(t));
   const rad=T.MathUtils.lerp(radii[j],radii[j+1],t-j);
   for(let k=0;k<=rings;k++){
    const kk=k%rings,a=kk*tau/rings;
    const p=axis.clone().addScaledVector(frames.normals[i],rad*Math.cos(a)).addScaledVector(frames.binormals[i],rad*Math.sin(a));
    pos.push(p.x,p.y,p.z);uv.push(k/rings,f*len*.55);vOff++;
    if(i&&k<rings){const st=rings+1,u=base+(i-1)*st+k,v=u+1;idx.push(u,v,u+st,v,v+st,u+st);}
   }
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 g.setIndex(idx);g.computeVertexNormals();return g;
}

// === MID-TIER ECOLOGY: FLUFFY NORMAL-TRANSFERRED SHRUBS (84) & ORGANIC FORKED ROADSIDE SAPLINGS (32) ===
const shrubLeafTex=compoundLeaf(0);
const mapleLeafAtlas=compoundLeaf(2);
function buildFluffyClusterGeo(clumps,palette=['#527e42','#7ea850','#b4cf6e'],hMax=1.1,normalLift=.35){
 const pos=[],nrm=[],uv=[],colA=[],idx=[];
 let vOff=0;
 const cLow=col(palette[0]),cMid=col(palette[1]),cTop=col(palette[2]),cTmp=col(0);
 for(const [cx,cy,cz,radX,radY=radX] of clumps){
  for(let k=0;k<5;k++){
   const ya=k*tau/5+cx*3.1+cy*1.7,pa=(k%2?.36:-.28);
   const ca=Math.cos(ya),sa=Math.sin(ya),cp=Math.cos(pa),sp=Math.sin(pa);
   const corners=[[-radX,-radY],[radX,-radY],[radX,radY],[-radX,radY]];
   const uvs=[[0,0],[1,0],[1,1],[0,1]];
   for(let j=0;j<4;j++){
    const lx=corners[j][0],ly=corners[j][1];
    const rx=lx*ca-ly*sp*sa,ry=ly*cp,rz=lx*sa+ly*sp*ca;
    const vx=cx+rx,vy=cy+ry,vz=cz+rz;
    pos.push(vx,vy,vz);
    const nv=V(vx,Math.max(.12,vy*.85+normalLift),vz).normalize();
    nrm.push(nv.x,nv.y,nv.z);
    uv.push(uvs[j][0],uvs[j][1]);
    const hN=clamp((vy-.05)/hMax,0,1);
    cTmp.copy(cLow).lerp(cMid,Math.min(1,hN*1.38)).lerp(cTop,Math.max(0,hN*1.32-.42));
    colA.push(cTmp.r,cTmp.g,cTmp.b);
   }
   idx.push(vOff,vOff+1,vOff+2,vOff,vOff+2,vOff+3);vOff+=4;
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setAttribute('normal',new T.Float32BufferAttribute(nrm,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 g.setAttribute('color',new T.Float32BufferAttribute(colA,3));
 g.setIndex(idx);return g;
}
const shrubGeo=buildFluffyClusterGeo([[0,.42,0,.52],[-.38,.32,.18,.40],[.36,.34,-.16,.42],[.08,.36,.36,.38],[-.12,.30,-.34,.36],[0,.74,0,.38]]);
// Graceful curved Y-forked sapling skeleton (replaces straight cylinder stick!) + fuller 7-puff asymmetrical crown!
const saplingSkeletonGeo=buildBranchingTrunkGeo([
 [[[0,-.12,0],[.05,.45,-.03],[-.04,1.02,.04],[-.08,1.58,.06],[.04,2.18,.02]],[.145,.092,.072,.052,.022],7],
 [[[-.03,1.12,.04],[-.34,1.52,.16],[-.62,1.92,.26]],[.052,.034,.016],5],
 [[[-.04,1.28,.05],[.28,1.66,-.12],[.58,2.04,-.24]],[.048,.032,.015],5],
 [[[-.06,1.46,.05],[-.02,1.82,-.28],[.08,2.14,-.44]],[.042,.026,.014],5]
]);
const saplingCrownGeo=buildFluffyClusterGeo([
 [.04,2.22,.02,.64],[-.56,1.96,.24,.50],[.54,2.06,-.22,.52],[.08,2.12,-.42,.46],
 [-.18,1.72,-.12,.48],[.24,1.80,.28,.44],[.02,2.64,.04,.44]
],['#4a753d','#7ca64e','#b6d270'],2.5,.25);

const shrubMat=new T.MeshStandardMaterial({map:shrubLeafTex,normalMap:makeLeafNormalMap(shrubLeafTex,2.6),normalScale:new T.Vector2(.72,.72),vertexColors:true,alphaTest:.30,alphaToCoverage:true,side:T.DoubleSide,roughness:.92,metalness:0,envMapIntensity:.20});
shrubMat.onBeforeCompile=shader=>{
 shader.uniforms.uTime=grassClock;shader.uniforms.uWake=bikeWake;shader.uniforms.chapterMix=mountainU.mChapter;shader.uniforms.originStation=meadowOrigin;shader.uniforms.uWet=mountainU.mRain;
 shader.vertexShader='uniform float uTime,originStation;uniform vec4 uWake;varying float shH,shSeed,shAhead;\n'+shader.vertexShader
  .replace('#include <begin_vertex>',`#include <begin_vertex>
   shH=clamp(position.y/2.3,0.,1.);
   float st=originStation-instanceMatrix[3].z;
   shSeed=fract(sin(floor(st*.35)*127.1+floor(instanceMatrix[3].x*.6)*311.7)*43758.5453);
   float sway=sin(uTime*2.1+instanceMatrix[3].x*.45+st*.18)*.075*shH;
   transformed.x+=sway;
   vec2 sD=vec2(instanceMatrix[3].x,instanceMatrix[3].z+uWake.w)-uWake.xy;
   float sR=length(sD);
   float sPush=exp(-sR*sR*.14)*uWake.z*shH*.24;
   vec2 sDir=sR>.01?sD/sR:vec2(1.,0.);
   transformed.x+=sDir.x*sPush;transformed.z+=sDir.y*sPush;`)
  .replace('#include <project_vertex>','#include <project_vertex>\n shAhead=-(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).z;');
 shader.fragmentShader='uniform vec3 chapterMix;uniform float uWet;varying float shH,shSeed,shAhead;\n'+shader.fragmentShader
  .replace('#include <alphatest_fragment>',`
   diffuseColor.a=clamp((diffuseColor.a-.28)/max(fwidth(diffuseColor.a),.001)+.5,0.,1.);
   #include <alphatest_fragment>
   if(shAhead>164.){
    float sCov=1.-smoothstep(164.,216.,shAhead);
    float sIgn=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    if(smoothstep(.0,.45,sCov)<sIgn)discard;
   }`)
  .replace('#include <color_fragment>',`#include <color_fragment>
   if(chapterMix.y>.005){
    float sl=dot(diffuseColor.rgb,vec3(.30,.59,.11));
    vec3 autLo=vec3(.36,.07,.09);
    vec3 autHi=shSeed<.48?vec3(.96,.18,.12):shSeed<.80?vec3(1.02,.42,.12):vec3(1.04,.74,.16);
    diffuseColor.rgb=mix(diffuseColor.rgb,mix(autLo,autHi,smoothstep(.15,.85,shH))*clamp(sl*1.85,.42,1.38),chapterMix.y*.94);
   }
   if(chapterMix.z>.005){
    float sl=dot(diffuseColor.rgb,vec3(.30,.59,.11));
    vec3 iceSh=mix(vec3(.09,.18,.16),vec3(.26,.42,.34),smoothstep(.15,.90,shH))*clamp(sl*1.75,.40,1.30);
    diffuseColor.rgb=mix(diffuseColor.rgb,iceSh,chapterMix.z*.92);
   }`)
  .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
   roughnessFactor=mix(roughnessFactor,.74,clamp(uWet*.50+chapterMix.z*.45,0.,1.));`)
  .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
   #if NUM_DIR_LIGHTS > 0
   vec3 lD=directionalLights[0].direction,vN=normalize(vViewPosition);
   float bLit=pow(max(1e-4,dot(vN,-normalize(lD+normal*.25))),2.4);
   float rimS=pow(max(1e-4,1.-abs(dot(normal,vN))),2.6)*shH;
   vec3 sssCol=mix(vec3(.54,.60,.16),vec3(.96,.34,.08),chapterMix.y);
   sssCol=mix(sssCol,vec3(.20,.36,.28),chapterMix.z);
   reflectedLight.indirectDiffuse+=diffuseColor.rgb*directionalLights[0].color*(sssCol*bLit*.82+vec3(.28,.32,.14)*rimS);
   if(chapterMix.z>.02)reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.32,.48,.46)*rimS*chapterMix.z;
   #endif`);
};
shrubMat.customProgramCacheKey=()=>'fluffy-shrub-sapling-3world-v3';
const roadsideShrubs=new T.InstancedMesh(shrubGeo,shrubMat,84);roadsideShrubs.frustumCulled=false;roadsideShrubs.castShadow=roadsideShrubs.receiveShadow=true;strip.add(roadsideShrubs);
const saplingTrunks=new T.InstancedMesh(saplingSkeletonGeo,stemMaterial,32);saplingTrunks.frustumCulled=false;saplingTrunks.castShadow=true;strip.add(saplingTrunks);
const saplingCrowns=new T.InstancedMesh(saplingCrownGeo,shrubMat,32);saplingCrowns.frustumCulled=false;saplingCrowns.castShadow=saplingCrowns.receiveShadow=true;strip.add(saplingCrowns);

// === THREE-WORLD SIGNATURE ROADSIDE TREE SPECIES (breaks single-silhouette monotony across all 3 worlds!) ===
// 1) Ch1 Windmill Valley: Tall Sculptural Mediterranean / Alpine Cypresses (Ghibli Porco Rosso / Italian Alps vertical rhythm!)
const cypressTrunkGeo=buildBranchingTrunkGeo([[[[0,-.15,0],[.04,.8,0],[0,1.9,0]],[.22,.15,.08],6]]);
const cypressClumps=[];
for(let tier=0;tier<9;tier++){
 const ty=1.4+tier*.68,r=Math.sin(Math.pow((tier+1)/9.5,.75)*Math.PI)*.92+.24;
 const lean=tier*tier*.006;
 cypressClumps.push([lean,ty,0,r*.92,r*1.05]);
 if(tier<7)cypressClumps.push([lean+Math.cos(tier*2.4)*r*.38,ty+.12,Math.sin(tier*2.4)*r*.38,r*.65,r*.78]);
}
const cypressCrownGeo=buildFluffyClusterGeo(cypressClumps,['#2e5a40','#54864c','#8fb85c'],7.2,.45);
const cypressMat=new T.MeshStandardMaterial({map:shrubLeafTex,vertexColors:true,alphaTest:.30,alphaToCoverage:true,side:T.DoubleSide,roughness:.93,metalness:0,envMapIntensity:.18});
cypressMat.onBeforeCompile=shader=>{
 shader.uniforms.uTime=grassClock;shader.uniforms.originStation=meadowOrigin;
 shader.vertexShader='uniform float uTime,originStation;varying float cyH,cyAhead;\n'+shader.vertexShader
  .replace('#include <begin_vertex>',`#include <begin_vertex>
   cyH=clamp(position.y/7.2,0.,1.);
   float st=originStation-instanceMatrix[3].z;
   transformed.x+=sin(uTime*1.45+st*.09+instanceMatrix[3].x*.2)*cyH*cyH*.24;`)
  .replace('#include <project_vertex>','#include <project_vertex>\n cyAhead=-(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).z;');
 shader.fragmentShader='varying float cyH,cyAhead;\n'+shader.fragmentShader
  .replace('#include <alphatest_fragment>',`#include <alphatest_fragment>
   if(cyAhead>164.){float cov=1.-smoothstep(164.,216.,cyAhead);if(smoothstep(.0,.45,cov)<fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))))discard;}`)
  .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
   #if NUM_DIR_LIGHTS > 0
   vec3 vN=normalize(vViewPosition),lD=directionalLights[0].direction;
   float rim=pow(max(1e-4,1.-abs(dot(normal,vN))),2.6)*cyH*max(0.,dot(normal,lD)+.4);
   reflectedLight.indirectDiffuse+=diffuseColor.rgb*directionalLights[0].color*vec3(.32,.38,.14)*rim;
   #endif`);
};
cypressMat.customProgramCacheKey=()=>'ch1-alpine-cypress-v2';
const ch1CypressTrunks=new T.InstancedMesh(cypressTrunkGeo,stemMaterial,22);ch1CypressTrunks.frustumCulled=false;ch1CypressTrunks.castShadow=true;strip.add(ch1CypressTrunks);
const ch1CypressCrowns=new T.InstancedMesh(cypressCrownGeo,cypressMat,22);ch1CypressCrowns.frustumCulled=false;ch1CypressCrowns.castShadow=ch1CypressCrowns.receiveShadow=true;strip.add(ch1CypressCrowns);

// 2) Ch2 Cloud-Mist Pass: Bonsai-Tiered Spreading Japanese Maples (4-way flared roots + curved gnarled trunks + horizontal layered momiji cloud-pads!)
const ch2MapleTrunkGeo=buildBranchingTrunkGeo([
 [[[0,-.18,0],[.22,.85,-.08],[-.12,1.88,.14],[.18,2.95,-.06],[.05,3.85,.08]],[.38,.25,.18,.11,.045],7],
 [[[0.04,1.72,.10],[-.92,2.24,.46],[-1.95,2.52,.78]],[.14,.085,.032],5],
 [[[.02,2.15,.08],[.96,2.68,-.38],[1.98,2.96,-.76]],[.13,.080,.030],5],
 [[[.12,2.65,-.02],[-.35,3.28,-.82],[-.88,3.62,-1.52]],[.11,.068,.028],5],
 [[[.10,2.85,.04],[.56,3.48,.78],[1.02,3.84,1.38]],[.10,.062,.025],5],
 // 4 flared gnarled buttress roots gripping the autumn slope!
 [[[0,.42,0],[.46,.14,.32],[.96,-.14,.64]],[.16,.11,.04],5],
 [[[0,.38,0],[-.48,.12,.26],[-.92,-.14,.52]],[.15,.10,.04],5],
 [[[0,.40,0],[.34,.12,-.44],[.74,-.14,-.82]],[.15,.10,.04],5],
 [[[0,.36,0],[-.38,.10,-.40],[-.82,-.14,-.76]],[.14,.09,.04],5]
]);
const ch2MapleCrownGeo=buildFluffyClusterGeo([
 [-1.85,2.78,.72,1.32,.84],[-1.12,2.62,.42,1.10,.72],
 [1.88,3.22,-.72,1.34,.86],[1.15,3.06,-.38,1.12,.74],
 [-.82,3.82,-1.44,1.24,.78],[.96,4.04,1.32,1.22,.76],
 [.05,4.28,.08,1.38,.88],[.15,4.78,.04,1.02,.70]
],['#521016','#c8281c','#ff8c24'],4.6,.35);
const ch2MapleMat=new T.MeshStandardMaterial({map:mapleLeafAtlas,normalMap:makeLeafNormalMap(mapleLeafAtlas,3.0),normalScale:new T.Vector2(.82,.82),vertexColors:true,alphaTest:.26,alphaToCoverage:true,side:T.DoubleSide,roughness:.84,metalness:0,envMapIntensity:.22});
ch2MapleMat.onBeforeCompile=shader=>{
 shader.uniforms.uTime=grassClock;shader.uniforms.originStation=meadowOrigin;
 shader.vertexShader='uniform float uTime,originStation;varying float mpH,mpSeed,mpAhead,mpWave;\n'+shader.vertexShader
  .replace('#include <begin_vertex>',`#include <begin_vertex>
   mpH=clamp((position.y-2.0)/2.9,0.,1.);
   float st=originStation-instanceMatrix[3].z;
   mpSeed=fract(sin(floor(st*.3)*127.1+floor(instanceMatrix[3].x*.5)*311.7)*43758.5453);
   mpWave=.5+.5*sin(uTime*1.5-st*.09+instanceMatrix[3].x*.15);
   transformed.x+=sin(uTime*1.65+st*.12+instanceMatrix[3].x*.25)*.14*mpH;
   transformed.y+=cos(uTime*2.8+position.x*1.8+position.z*1.5)*.024*mpH;`)
  .replace('#include <project_vertex>','#include <project_vertex>\n mpAhead=-(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).z;');
 shader.fragmentShader='varying float mpH,mpSeed,mpAhead,mpWave;\n'+shader.fragmentShader
  .replace('#include <alphatest_fragment>',`
   diffuseColor.a=clamp((diffuseColor.a-.24)/max(fwidth(diffuseColor.a),.001)+.5,0.,1.);
   #include <alphatest_fragment>
   if(mpAhead>164.){float cov=1.-smoothstep(164.,216.,mpAhead);if(smoothstep(.0,.45,cov)<fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))))discard;}`)
  .replace('#include <color_fragment>',`#include <color_fragment>
   float ml=dot(diffuseColor.rgb,vec3(.30,.59,.11));
   vec3 mCore=vec3(.26,.04,.07);
   vec3 mOut=mpSeed<.42?vec3(.98,.16,.12):mpSeed<.76?vec3(1.04,.40,.10):vec3(1.08,.76,.14);
   diffuseColor.rgb=mix(mCore,mOut,smoothstep(.08,.92,mpH))*clamp(ml*2.05,.38,1.42)*(.95+.08*mpWave);`)
  .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
   #if NUM_DIR_LIGHTS > 0
   vec3 lD=directionalLights[0].direction,vN=normalize(vViewPosition);
   float bLit=pow(max(1e-4,dot(vN,-normalize(lD+normal*.25))),2.2);
   float rim=pow(max(1e-4,1.-abs(dot(normal,vN))),2.4)*mpH;
   vec3 hV=normalize(lD+vN);
   float wax=min(.045,pow(max(1e-4,dot(normal,hV)),28.)*.085*mpH*(.6+.4*mpWave));
   reflectedLight.indirectDiffuse+=diffuseColor.rgb*directionalLights[0].color*(vec3(.98,.34,.08)*bLit*.82+vec3(.36,.18,.06)*rim);
   reflectedLight.directSpecular+=diffuseColor.rgb*directionalLights[0].color*vec3(1.2,.82,.45)*wax;
   #endif`);
};
ch2MapleMat.customProgramCacheKey=()=>'ch2-bonsai-maple-v3';
const ch2MapleTrunks=new T.InstancedMesh(ch2MapleTrunkGeo,stemMaterial,36);ch2MapleTrunks.frustumCulled=false;ch2MapleTrunks.castShadow=true;strip.add(ch2MapleTrunks);
const ch2MapleCrowns=new T.InstancedMesh(ch2MapleCrownGeo,ch2MapleMat,36);ch2MapleCrowns.frustumCulled=false;ch2MapleCrowns.castShadow=ch2MapleCrowns.receiveShadow=true;strip.add(ch2MapleCrowns);

// 3) Ch3 Bridges Bay: Towering Wind-Swept Nordic Spruces with 512x512 Feathery Pine Needles + Hanging Spruce Cones & Old-Man's-Beard Lichen!
const spruceBoughTex=brushTexture(512,512,(g,w,h)=>{
 g.clearRect(0,0,w,h);
 g.strokeStyle='#322820';g.lineWidth=10;g.lineCap='round';
 g.beginPath();g.moveTo(w*.5,h-12);g.quadraticCurveTo(w*.5,h*.5,w*.5,28);g.stroke();
 const branches=[[w*.5,h*.78,-145,-60],[w*.5,h*.78,145,-60],[w*.5,h*.58,-132,-72],[w*.5,h*.58,132,-72],[w*.5,h*.38,-96,-68],[w*.5,h*.38,96,-68],[w*.5,h*.22,-54,-46],[w*.5,h*.22,54,-46]];
 for(const [bx,by,dx,dy] of branches){
  g.strokeStyle='#3c3127';g.lineWidth=5.5;g.beginPath();g.moveTo(bx,by);g.lineTo(bx+dx,by+dy);g.stroke();
  const steps=28;
  for(let i=0;i<=steps;i++){
   const t=i/steps,nx=bx+dx*t,ny=by+dy*t,bAng=Math.atan2(dy,dx);
   for(const side of [-1,1]){
    const len=(28+16*Math.sin(t*Math.PI))*(1-t*.35)+hash(i*17+bx+side)*12;
    const na=bAng+side*(.58+.34*hash(i*31+by));
    g.strokeStyle=t>.72?'#527d64':t>.45?'#2c5444':(i%2?'#19372e':'#264c3e');
    g.lineWidth=3.4-t*1.1;
    g.beginPath();g.moveTo(nx,ny);g.lineTo(nx+Math.cos(na)*len,ny+Math.sin(na)*len);g.stroke();
   }
  }
  // Delicate hanging misty silver-green Old-Man's-Beard Lichen (Usnea) wisps along lower spruce boughs!
  if(by>h*.45){
   for(let l=0;l<3;l++){
    const lt=.35+l*.22,lx=bx+dx*lt,ly=by+dy*lt;
    g.strokeStyle='rgba(148,176,158,.58)';g.lineWidth=1.8;
    for(let s=-1;s<=1;s++){
     g.beginPath();g.moveTo(lx+s*3,ly);g.quadraticCurveTo(lx+s*6,ly+16,lx+s*2,ly+26+l*4);g.stroke();
    }
   }
  }
  // Tiny sculpted hanging reddish-brown Nordic spruce pinecones tucked beneath mid-boughs!
  if(by>h*.30&&by<h*.82){
   const px=bx+dx*.56,py=by+dy*.56+10;
   g.fillStyle='#5c3d28';g.beginPath();g.ellipse(px,py,5.5,11,.15*Math.sign(dx),0,tau);g.fill();
   g.strokeStyle='#865d3f';g.lineWidth=1.1;
   for(let sc=-6;sc<=6;sc+=4){g.beginPath();g.moveTo(px-4,py+sc);g.lineTo(px+4,py+sc+2);g.stroke();}
  }
 }
 for(let i=0;i<58;i++){
  const t=i/57,ny=h-22-t*(h-46),spread=(1-t*.65)*52;
  for(const side of [-1,1]){
   const na=-Math.PI/2+side*(.52+.42*hash(i*23+side*7));
   const len=24+spread*(.45+.55*hash(i*13));
   g.strokeStyle=t>.74?'#548066':(i%3?'#1a382f':'#294f41');
   g.lineWidth=3.2;g.beginPath();g.moveTo(w*.5,ny);g.lineTo(w*.5+Math.cos(na)*len,ny+Math.sin(na)*len);g.stroke();
  }
 }
});
spruceBoughTex.anisotropy=R.capabilities.getMaxAnisotropy();

// Flared 4-way gnarled buttress roots gripping the Icelandic mossy terrain at every spruce trunk base!
const ch3SpruceTrunkGeo=buildBranchingTrunkGeo([
 [[[0,-.22,0],[.05,2.2,-.04],[-.03,4.8,.05],[.02,7.4,0]],[.42,.22,.11,.025],7],
 [[[0,.48,0],[.46,.14,.38],[.96,-.16,.76]],[.19,.12,.045],5],
 [[[0,.45,0],[-.48,.12,.34],[-.98,-.16,.68]],[.18,.11,.045],5],
 [[[0,.44,0],[.40,.12,-.42],[.86,-.16,-.84]],[.18,.11,.045],5],
 [[[0,.42,0],[-.42,.10,-.38],[-.88,-.16,-.78]],[.17,.10,.045],5]
]);
const ch3SpruceCrownGeo=(()=>{
 const pos=[],uv=[],rgb=[],idx=[],c=col(0),cDark=col('#4d6a5f'),cMid=col('#729284'),cTip=col('#a4c0b0');
 for(let tier=0;tier<9;tier++){
  const top=2.65+tier*.68,base=1.12+tier*.66,radius=2.38*(1-tier*.092);
  const fronds=tier>6?11:16;
  for(let j=0;j<fronds;j++){
   const n=tier*53+j*17,a=j*tau/fronds+tier*.68,r=radius*(.76+.36*hash(n)),h=base+.22*hash(n+2);
   const first=pos.length/3;
   const pts=[
    [-.34,.62,h+.26,.34, 0,.45],
    [0,1.08,h-.12,.58, .5,1.0],
    [.34,.62,h+.24,.64, 1,.45],
    [.02,.18,top-.16,.80, .5,.12],
    [0,0,top,.46, .5,0]
   ];
   for(const [wA,dist,y,sh,uu,vv] of pts){
    pos.push(Math.sin(a+wA)*dist*r,y,Math.cos(a+wA)*dist*r);
    uv.push(uu,vv);
    c.copy(cDark).lerp(cMid,.28+.38*tier/8).lerp(cTip,sh*.55+.16*hash(n+7));
    rgb.push(c.r,c.g,c.b);
   }
   idx.push(first,first+1,first+3,first+1,first+2,first+3,first,first+3,first+4,first+2,first+4,first+3);
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
 g.setIndex(idx);g.computeVertexNormals();
 const nm=g.attributes.normal;
 for(let i=0;i<nm.count;i++){
  const sn=V(pos[i*3],pos[i*3+1]*.35+1.2,pos[i*3+2]).normalize();
  nm.setXYZ(i,T.MathUtils.lerp(nm.getX(i),sn.x,.62),T.MathUtils.lerp(nm.getY(i),sn.y,.62),T.MathUtils.lerp(nm.getZ(i),sn.z,.62));
 }
 return g;
})();
const ch3SpruceMat=new T.MeshStandardMaterial({map:spruceBoughTex,normalMap:makeLeafNormalMap(spruceBoughTex,3.4),normalScale:new T.Vector2(.95,.95),vertexColors:true,alphaTest:.26,alphaToCoverage:true,side:T.DoubleSide,roughness:.84,metalness:0,envMapIntensity:.14});
ch3SpruceMat.onBeforeCompile=shader=>{
 shader.uniforms.uTime=grassClock;shader.uniforms.originStation=meadowOrigin;
 shader.vertexShader='uniform float uTime,originStation;varying float spH,spAhead;varying vec3 spP;\n'+shader.vertexShader
  .replace('#include <begin_vertex>',`#include <begin_vertex>
   spH=clamp(position.y/8.4,0.,1.);spP=position;
   float st=originStation-instanceMatrix[3].z;
   transformed.x+=sin(uTime*1.35+st*.08+instanceMatrix[3].x*.18)*spH*spH*.26;`)
  .replace('#include <project_vertex>','#include <project_vertex>\n spAhead=-(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).z;');
 shader.fragmentShader='varying float spH,spAhead;varying vec3 spP;\n'+shader.fragmentShader
  .replace('#include <alphatest_fragment>',`
   diffuseColor.a=clamp((diffuseColor.a-.24)/max(fwidth(diffuseColor.a),.001)+.5,0.,1.);
   #include <alphatest_fragment>
   if(spAhead>164.){float cov=1.-smoothstep(164.,216.,spAhead);if(smoothstep(.0,.45,cov)<fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))))discard;}`)
  .replace('#include <color_fragment>',`#include <color_fragment>
   float innerAO=smoothstep(.25,1.75,length(spP.xz));
   diffuseColor.rgb*=(.66+.34*innerAO);`)
  .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
   vec3 vN=normalize(vViewPosition);
   float wetRim=pow(max(1e-4,1.-abs(dot(normal,vN))),2.6)*(.35+.65*spH);
   float upSky=smoothstep(.15,.90,normal.y);
   reflectedLight.indirectDiffuse+=diffuseColor.rgb*(vec3(.42,.60,.56)*wetRim+vec3(.16,.24,.24)*upSky);`);
};
ch3SpruceMat.customProgramCacheKey=()=>'ch3-nordic-spruce-needle-v4';
const ch3SpruceTrunks=new T.InstancedMesh(ch3SpruceTrunkGeo,stemMaterial,58);ch3SpruceTrunks.frustumCulled=false;ch3SpruceTrunks.castShadow=true;strip.add(ch3SpruceTrunks);
const ch3SpruceCrowns=new T.InstancedMesh(ch3SpruceCrownGeo,ch3SpruceMat,58);ch3SpruceCrowns.frustumCulled=false;ch3SpruceCrowns.castShadow=ch3SpruceCrowns.receiveShadow=true;strip.add(ch3SpruceCrowns);

// 4) Ch1 Windmill Valley Radiant Flowering Alpine Blossom Trees (luminous sunlit sakura-cream & warm blush pink!)
const blossomAtlas=brushTexture(512,512,(g,w,h)=>{
 g.clearRect(0,0,w,h);g.scale(2,2);
 for(let i=0;i<26;i++){
  const a=i*2.39996,r=18+Math.sqrt(i/26)*78,x=128+Math.cos(a)*r,y=124+Math.sin(a)*r*.92;
  g.fillStyle=i%2?'#689b52':'#88b864';
  g.beginPath();g.ellipse(x,y,13,6.5,a,0,tau);g.fill();
 }
 for(let i=0;i<78;i++){
  const a=i*2.39996+.5,r=6+Math.sqrt(i/78)*98,cx=128+Math.cos(a)*r,cy=124+Math.sin(a)*r*.94;
  const sc=8.2+hash(i*31)*8.0;
  const pink=i%3===0?'#ffc4d6':i%2?'#ffe6ee':'#ffffff';
  for(let p=0;p<5;p++){
   const pa=p*tau/5+hash(i*17);
   g.fillStyle=pink;g.beginPath();g.ellipse(cx+Math.cos(pa)*sc*.72,cy+Math.sin(pa)*sc*.72,sc*.66,sc*.46,pa,0,tau);g.fill();
  }
  g.fillStyle='#ffbe48';g.beginPath();g.arc(cx,cy,sc*.26,0,tau);g.fill();
 }
});
blossomAtlas.anisotropy=R.capabilities.getMaxAnisotropy();
const ch1BlossomCrownGeo=buildFluffyClusterGeo([
 [.04,2.24,.02,.88],[-.68,1.98,.28,.72],[.64,2.08,-.26,.74],[.12,2.16,-.52,.68],
 [-.26,1.76,-.16,.64],[.30,1.84,.36,.62],[.02,2.78,.04,.68]
],['#f5c2d2','#ffedf3','#ffffff'],2.6,.42);
const ch1BlossomMat=new T.MeshStandardMaterial({map:blossomAtlas,normalMap:makeLeafNormalMap(blossomAtlas,2.4),normalScale:new T.Vector2(.65,.65),vertexColors:true,emissive:'#46242c',emissiveIntensity:.34,alphaTest:.24,alphaToCoverage:true,side:T.DoubleSide,roughness:.84,metalness:0,envMapIntensity:.24});
ch1BlossomMat.onBeforeCompile=shader=>{
 shader.uniforms.uTime=grassClock;shader.uniforms.originStation=meadowOrigin;
 shader.vertexShader='uniform float uTime,originStation;varying float blH,blAhead;\n'+shader.vertexShader
  .replace('#include <begin_vertex>',`#include <begin_vertex>
   blH=clamp(position.y/2.8,0.,1.);
   float st=originStation-instanceMatrix[3].z;
   transformed.x+=sin(uTime*1.75+st*.11+instanceMatrix[3].x*.22)*.10*blH;`)
  .replace('#include <project_vertex>','#include <project_vertex>\n blAhead=-(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).z;');
 shader.fragmentShader='varying float blH,blAhead;\n'+shader.fragmentShader
  .replace('#include <alphatest_fragment>',`
   diffuseColor.a=clamp((diffuseColor.a-.22)/max(fwidth(diffuseColor.a),.001)+.5,0.,1.);
   #include <alphatest_fragment>
   if(blAhead>164.){float cov=1.-smoothstep(164.,216.,blAhead);if(smoothstep(.0,.45,cov)<fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))))discard;}`)
  .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
   #if NUM_DIR_LIGHTS > 0
   vec3 lD=directionalLights[0].direction,vN=normalize(vViewPosition);
   float bLit=pow(max(1e-4,dot(vN,-normalize(lD+normal*.25))),2.0);
   float rimB=pow(max(1e-4,1.-abs(dot(normal,vN))),2.4)*blH;
   reflectedLight.indirectDiffuse+=diffuseColor.rgb*directionalLights[0].color*(vec3(.78,.54,.60)*bLit*.72+vec3(.36,.28,.30)*rimB);
   #endif`);
};
ch1BlossomMat.customProgramCacheKey=()=>'ch1-alpine-blossom-v3';
const ch1BlossomTrunks=new T.InstancedMesh(saplingSkeletonGeo,stemMaterial,22);ch1BlossomTrunks.frustumCulled=false;ch1BlossomTrunks.castShadow=true;strip.add(ch1BlossomTrunks);
const ch1BlossomCrowns=new T.InstancedMesh(ch1BlossomCrownGeo,ch1BlossomMat,22);ch1BlossomCrowns.frustumCulled=false;ch1BlossomCrowns.castShadow=ch1BlossomCrowns.receiveShadow=true;strip.add(ch1BlossomCrowns);

// === FOREST-FLOOR MICRO-ECOLOGY: 72 BOTANICAL ARCHING WOODLAND FERNS + 24 MOSSY FALLEN LOGS WITH ALPINE MUSHROOMS ===
const fernAtlas=brushTexture(512,512,(g,w,h)=>{
 g.clearRect(0,0,w,h);
 // Classic botanical pinnate woodland sword fern frond with alternating tapering pinnae & central rachis vein
 g.strokeStyle='#385e2a';g.lineWidth=7;g.lineCap='round';
 g.beginPath();g.moveTo(w*.5,h-8);g.quadraticCurveTo(w*.51,h*.48,w*.5,24);g.stroke();
 for(let i=0;i<24;i++){
  const t=i/23,y=h-38-t*(h-72),len=Math.sin(Math.pow(t,.72)*Math.PI)*188+18;
  for(const side of [-1,1]){
   const ang=side*(.30+.22*t),tipX=w*.5+side*len,tipY=y-len*.28;
   const gr=g.createLinearGradient(w*.5,y,tipX,tipY);
   gr.addColorStop(0,'#2c582b');gr.addColorStop(.55,'#558a3c');gr.addColorStop(1,'#8eb854');
   g.fillStyle=gr;g.beginPath();
   g.moveTo(w*.5,y+7*(1-t*.5));
   g.quadraticCurveTo(w*.5+side*len*.5,y-14*(1-t*.45),tipX,tipY);
   g.quadraticCurveTo(w*.5+side*len*.5,y+12*(1-t*.45),w*.5,y-5*(1-t*.5));
   g.closePath();g.fill();
  }
 }
});
fernAtlas.anisotropy=R.capabilities.getMaxAnisotropy();
const fernGeo=(()=>{
 // 7 gracefully outward-arching curved botanical fern fronds radiating from a lush forest-floor rosette!
 const pos=[],nrm=[],uv=[],idx=[];let vOff=0;
 for(let f=0;f<7;f++){
  const a=f*tau/7+.22*Math.sin(f*3),ca=Math.cos(a),sa=Math.sin(a),arch=.85+.25*hash(f*17);
  const segs=4;
  for(let s=0;s<=segs;s++){
   const t=s/segs,dist=t*1.18*arch,rise=Math.sin(t*Math.PI*.74)*.62*arch,halfW=(.36*(1-t*.35))*Math.sin(Math.max(.12,t*Math.PI));
   const px=-sa,pz=ca;
   pos.push(ca*dist-px*halfW,rise,sa*dist-pz*halfW, ca*dist+px*halfW,rise,sa*dist+pz*halfW);
   const nv=V(ca*.35,.88,sa*.35).normalize();
   nrm.push(nv.x,nv.y,nv.z, nv.x,nv.y,nv.z);
   uv.push(0,t, 1,t);
   if(s){const k=vOff+(s-1)*2;idx.push(k,k+1,k+2,k+1,k+3,k+2);}
  }
  vOff+=(segs+1)*2;
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setAttribute('normal',new T.Float32BufferAttribute(nrm,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 g.setIndex(idx);return g;
})();
const fernMat=new T.MeshStandardMaterial({map:fernAtlas,normalMap:makeLeafNormalMap(fernAtlas,2.8),normalScale:new T.Vector2(.80,.80),alphaTest:.26,alphaToCoverage:true,side:T.DoubleSide,roughness:.76,metalness:0,envMapIntensity:.18});
fernMat.onBeforeCompile=shader=>{
 shader.uniforms.uTime=grassClock;shader.uniforms.uWake=bikeWake;shader.uniforms.chapterMix=mountainU.mChapter;shader.uniforms.originStation=meadowOrigin;
 shader.vertexShader='uniform float uTime,originStation;uniform vec4 uWake;varying float fTip,fAhead;\n'+shader.vertexShader
  .replace('#include <begin_vertex>',`#include <begin_vertex>
   fTip=uv.y;
   float st=originStation-instanceMatrix[3].z;
   transformed.y+=sin(uTime*2.4+instanceMatrix[3].x*.6+st*.25)*.048*fTip*fTip;
   vec2 fD=vec2(instanceMatrix[3].x,instanceMatrix[3].z+uWake.w)-uWake.xy;
   float fR=length(fD),fPush=exp(-fR*fR*.18)*uWake.z*fTip*fTip*.28;
   vec2 fDir=fR>.01?fD/fR:vec2(1.,0.);
   transformed.x+=fDir.x*fPush;transformed.z+=fDir.y*fPush;`)
  .replace('#include <project_vertex>','#include <project_vertex>\n fAhead=-(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).z;');
 shader.fragmentShader='uniform vec3 chapterMix;varying float fTip,fAhead;\n'+shader.fragmentShader
  .replace('#include <alphatest_fragment>',`
   diffuseColor.a=clamp((diffuseColor.a-.24)/max(fwidth(diffuseColor.a),.001)+.5,0.,1.);
   #include <alphatest_fragment>
   if(fAhead>150.){float cov=1.-smoothstep(150.,195.,fAhead);if(smoothstep(.0,.45,cov)<fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))))discard;}`)
  .replace('#include <color_fragment>',`#include <color_fragment>
   diffuseColor.rgb*=mix(vec3(.62,.74,.62),vec3(1.14,1.12,.92),fTip);
   if(chapterMix.y>.005){
    float fl=dot(diffuseColor.rgb,vec3(.30,.59,.11));
    diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.56,.26,.12),vec3(.96,.66,.24),fTip)*clamp(fl*1.7,.42,1.3),chapterMix.y*.92);
   }
   if(chapterMix.z>.005){
    float fl=dot(diffuseColor.rgb,vec3(.30,.59,.11));
    diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.12,.22,.18),vec3(.30,.44,.34),fTip)*clamp(fl*1.7,.40,1.28),chapterMix.z*.90);
   }`)
  .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
   #if NUM_DIR_LIGHTS > 0
   vec3 lD=directionalLights[0].direction,vN=normalize(vViewPosition);
   float sss=pow(max(1e-4,dot(vN,-normalize(lD+normal*.25))),2.3)*fTip;
   reflectedLight.indirectDiffuse+=diffuseColor.rgb*directionalLights[0].color*mix(vec3(.56,.66,.16),vec3(.92,.44,.12),chapterMix.y)*sss*.72;
   #endif`);
};
fernMat.customProgramCacheKey=()=>'woodland-botanical-ferns-v1';
const woodlandFerns=new T.InstancedMesh(fernGeo,fernMat,72);woodlandFerns.frustumCulled=false;woodlandFerns.receiveShadow=true;strip.add(woodlandFerns);

// Mossy Fallen Woodland Logs + Tiny Alpine Toadstool Mushrooms nestled into the roadside grass!
const fallenLogGeo=new T.CylinderGeometry(.22,.27,2.15,9);fallenLogGeo.rotateZ(Math.PI/2);
const forestLogs=new T.InstancedMesh(fallenLogGeo,stemMaterial,24);forestLogs.frustumCulled=false;forestLogs.castShadow=forestLogs.receiveShadow=true;strip.add(forestLogs);
const mushGeo=mergeSimple([
 [cyl,0,.09,0,.032,.18,.032,'#f2ead4'],
 [new T.ConeGeometry(.105,.075,8),0,.19,0,1,1,1,'#cf4832'],
 [cyl,.12,.06,.08,.024,.12,.024,'#f0e6cc'],
 [new T.ConeGeometry(.078,.06,7),.12,.13,.08,1,1,1,'#e6a638'],
 [cyl,-.09,.055,-.06,.022,.11,.022,'#eee4c8'],
 [new T.ConeGeometry(.068,.055,7),-.09,.115,-.06,1,1,1,'#d45238']
]);
const forestMushrooms=new T.InstancedMesh(mushGeo,new T.MeshStandardMaterial({vertexColors:true,roughness:.78}),24);
forestMushrooms.frustumCulled=false;strip.add(forestMushrooms);

function stockFieldBoundary(chunk){
 const origin=chunk*20,oakStation=48+Math.ceil((origin-36-48)/266)*266,x=center(oakStation)-12.2;
 postalOak.position.set(x,surface(x,oakStation)-.39,origin-oakStation);
 postalOak.userData.siteClear=Math.abs(mod(oakStation-169+246,492)-246)>19;
 let count=0;
 for(let s=origin-20;s<origin+260;s++){
  const phase=mod(s-48+133,266)-133;
  if(phase< -33||phase>48||Math.abs(phase-9)<2.5||Math.abs(mod(s-169+246,492)-246)<12)continue;
  for(let row=0;row<(phase< -22||phase>33?2:3);row++){
   const q=s+.46*(row%2),n=s*31+row*177;
   const wx=center(q)-5.85-.38*Math.sin(q*.11)-row*.065,base=surface(wx,q);
   const h=.231+.060*hash(n);
   put(fieldWall,count++,wx,base+.14+row*.31,origin-q,.36+.14*hash(n+7),h,.54+.066*hash(n+1),.105*Math.sin(n),-Math.atan(slope(q))+.16*hash(n+3),.07*Math.cos(n));
  }
 }
 fieldWall.count=count;fieldWall.instanceMatrix.needsUpdate=true;

 // Stock rolled golden hay bales on open sunny meadow flanks (strictly |offset| >= 11.8 m, zero overlap with depot/bridge/oak!)
 let hCnt=0;
 const hayBase=Math.floor((origin-20)/42)*42;
 for(let s=hayBase;s<origin+250&&hCnt<18;s+=42){
  const chS=mod(s,2160);if(chS>=1260&&chS<2120)continue;
  if(Math.abs(mod(s-169+246,492)-246)<24)continue;
  if(Math.abs(mod(s-63+133,266)-133)<18)continue;
  const side=hash(s*17+3)>.5?1:-1,off=12.4+hash(s*31+5)*6.8;
  const hx=center(s)+side*off,hy=surface(hx,s);
  put(hayBales,hCnt++,hx,hy+.64,origin-s,1,1,1,0,hash(s*43)*tau,0);
  if(hCnt<18&&hash(s*59)>.42){
   const hx2=hx+side*2.15,hy2=surface(hx2,s+1.8);
   put(hayBales,hCnt++,hx2,hy2+.64,origin-(s+1.8),.96,.96,.96,0,hash(s*71)*tau,0);
  }
 }
 hayBales.count=hCnt;hayBales.instanceMatrix.needsUpdate=true;

 // Stock chapter-specific roadside markers cleanly outside road shoulder (|offset| = 4.95 m):
 // Ch1 = Granite Postal Mile-Stone | Ch2 = Glowing Oriental Stone Lantern | Ch3 = Bridges Electric-Cyan Holo-Pylon!
 let mCnt=0,lCnt=0,pCnt=0;
 const mBase=Math.floor((origin-20)/64)*64;
 for(let s=mBase;s<origin+250;s+=64){
  if(Math.abs(mod(s-169+246,492)-246)<16)continue;
  if(Math.abs(mod(s-63+133,266)-133)<13)continue;
  const side=Math.floor(s/64)%2===0?-1:1,mx=center(s)+side*4.95,my=surface(mx,s),chS=mod(s,2160);
  if(chS>=600&&chS<1300){
   if(lCnt<10)put(ch2StoneLanterns,lCnt++,mx,my-.04,origin-s,1,1,1,0,-Math.atan(slope(s)),0);
  }else if(chS>=1300&&chS<2100){
   if(pCnt<10)put(ch3HoloPylons,pCnt++,mx,my-.04,origin-s,1,1,1,0,-Math.atan(slope(s)),0);
  }else{
   if(mCnt<10)put(mileStones,mCnt++,mx,my+.32,origin-s,1,1,1,0,-Math.atan(slope(s)),0);
  }
 }
 mileStones.count=mCnt;mileStones.instanceMatrix.needsUpdate=true;
 ch2StoneLanterns.count=lCnt;ch2StoneLanterns.instanceMatrix.needsUpdate=true;
 ch3HoloPylons.count=pCnt;ch3HoloPylons.instanceMatrix.needsUpdate=true;

 // Stock Ch2 roadside Vermilion Torii gateways (|offset| = 6.45 m) & Ch3 Golden Chiral Crystal clusters (|offset| = 5.4..7.6 m)!
 let tCnt=0,cCnt=0;
 const tBase=Math.floor((origin-20)/48)*48;
 for(let s=tBase;s<origin+250&&tCnt<10;s+=48){
  const chS=mod(s,2160);
  if(chS<590||chS>=1310)continue;
  if(Math.abs(mod(s-169+246,492)-246)<18)continue;
  if(Math.abs(mod(s-63+133,266)-133)<15)continue;
  const side=Math.floor(s/48)%2===0?1:-1,tx=center(s)+side*6.65,ty=surface(tx,s);
  put(ch2WayTorii,tCnt++,tx,ty-.06,origin-s,1.02,1.02,1.02,0,-Math.atan(slope(s))+side*.38,0);
 }
 ch2WayTorii.count=tCnt;ch2WayTorii.instanceMatrix.needsUpdate=true;

 const cBase=Math.floor((origin-20)/34)*34;
 for(let s=cBase;s<origin+250&&cCnt<16;s+=34){
  const chS=mod(s,2160);
  if(chS<1290||chS>=2110)continue;
  if(Math.abs(mod(s-169+246,492)-246)<16)continue;
  if(Math.abs(mod(s-63+133,266)-133)<13)continue;
  const n=s*67+13,side=hash(n)>.5?1:-1,off=5.35+hash(n+5)*2.45;
  const cx=center(s)+side*off,cy=surface(cx,s),sc=.72+hash(n+11)*.58;
  put(ch3ChiralCrystals,cCnt++,cx,cy-.05,origin-s,sc,sc,sc,.08*Math.sin(n),hash(n+19)*tau,.08*Math.cos(n));
 }
 ch3ChiralCrystals.count=cCnt;ch3ChiralCrystals.instanceMatrix.needsUpdate=true;

 // Stock vivid roadside botanical wildflower clusters (world-station locked color -> zero chunk-shift flicker!)
 let wfCnt=0;
 const wfStartIdx=Math.floor((origin-20)/3.5);
 for(let wi=wfStartIdx;wi*3.5<origin+230&&wfCnt<144;wi++){
  const s=wi*3.5;
  if(Math.abs(mod(s-169+246,492)-246)<10)continue;
  const n=wi*53+19,side=hash(n)>.5?1:-1,off=4.30+hash(n+7)*3.9;
  if(side>0&&Math.abs(mod(s-63+133,266)-133)<9.5)continue;
  const fx=center(s)+side*off,fy=surface(fx,s),sc=.52+hash(n+13)*.38;
  const cIdx=Math.min(wfPalette.length-1,Math.floor(hash(wi*73+11)*wfPalette.length));
  wildflowers.setColorAt(wfCnt,wfPalette[cIdx]);
  put(wildflowers,wfCnt++,fx,fy-.02,origin-s,sc*1.18,sc*.98,sc*1.18,0,hash(n+29)*tau,0);
 }
 wildflowers.count=wfCnt;wildflowers.instanceMatrix.needsUpdate=true;
 if(wildflowers.instanceColor)wildflowers.instanceColor.needsUpdate=true;

 // Stock mid-tier fluffy shrubs (|offset| = 5.4..12.8 m) & organic Y-forked roadside saplings (|offset| = 6.8..14.4 m)
 let shCnt=0,sapCnt=0;
 const shStart=Math.floor((origin-20)/6)*6;
 for(let s=shStart;s<origin+240&&shCnt<84;s+=6){
  if(Math.abs(mod(s-169+246,492)-246)<16)continue;
  const n=s*79+31,side=hash(n)>.5?1:-1,off=5.65+hash(n+5)*7.4;
  if(side>0&&Math.abs(mod(s-63+133,266)-133)<14.5)continue;
  const wallPh=mod(s-48+133,266)-133;
  if(side<0&&wallPh>=-35&&wallPh<=50&&off<7.8)continue;
  const sx=center(s)+side*off,sy=surface(sx,s),sc=.72+hash(n+11)*.72;
  put(roadsideShrubs,shCnt++,sx,sy-.08,origin-s,sc*1.12,sc*.92,sc*1.12,0,hash(n+17)*tau,0);
 }
 roadsideShrubs.count=shCnt;roadsideShrubs.instanceMatrix.needsUpdate=true;

 const sapStart=Math.floor((origin-20)/14)*14;
 for(let s=sapStart;s<origin+240&&sapCnt<32;s+=14){
  const chS=mod(s,2160);if(chS>=1315&&chS<2095)continue;
  if(Math.abs(mod(s-169+246,492)-246)<18)continue;
  const n=s*103+47,side=hash(n)>.5?1:-1,off=6.8+hash(n+3)*7.6;
  if(side>0&&Math.abs(mod(s-63+133,266)-133)<15.5)continue;
  const wallPh=mod(s-48+133,266)-133;
  if(side<0&&wallPh>=-35&&wallPh<=50&&off<8.6)continue;
  const tx=center(s)+side*off,ty=surface(tx,s),sc=.84+hash(n+9)*.54;
  const yaw=hash(n+19)*tau,lean=.06*Math.sin(n);
  put(saplingTrunks,sapCnt,tx,ty-.04,origin-s,sc,sc,sc,lean,yaw,lean*.5);
  put(saplingCrowns,sapCnt++,tx,ty-.04,origin-s,sc,sc,sc,lean,yaw,lean*.5);
 }
 saplingTrunks.count=sapCnt;saplingTrunks.instanceMatrix.needsUpdate=true;
 saplingCrowns.count=sapCnt;saplingCrowns.instanceMatrix.needsUpdate=true;

 // Stock Three-World Signature Roadside Tree Species cleanly outside road, bridges, depots & stone walls!
 let cyCnt=0,blCnt=0,mpCnt=0,spCnt=0;
 const sigStart=Math.floor((origin-20)/10)*10;
 for(let s=sigStart;s<origin+235;s+=10){
  if(Math.abs(mod(s-169+246,492)-246)<20)continue;
  const n=s*137+59,side=hash(n)>.5?1:-1,off=7.6+hash(n+7)*10.8;
  if(side>0&&Math.abs(mod(s-63+133,266)-133)<16.5)continue;
  const wallPh=mod(s-48+133,266)-133;
  if(side<0&&wallPh>=-35&&wallPh<=50&&off<9.8)continue;
  const chS=mod(s,2160),tx=center(s)+side*off,ty=surface(tx,s),yaw=hash(n+23)*tau;
  if((chS<575||chS>=2115)){
   if(hash(n+31)>.46&&cyCnt<22){
    const sc=.86+hash(n+11)*.52;
    put(ch1CypressTrunks,cyCnt,tx,ty-.05,origin-s,sc,sc,sc,0,yaw,0);
    put(ch1CypressCrowns,cyCnt++,tx,ty-.05,origin-s,sc,sc,sc,0,yaw,0);
   }else if(blCnt<22&&hash(n+33)>.34){
    const sc=1.28+hash(n+15)*.50;
    put(ch1BlossomTrunks,blCnt,tx,ty-.05,origin-s,sc,sc,sc,0,yaw,0);
    put(ch1BlossomCrowns,blCnt++,tx,ty-.05,origin-s,sc,sc,sc,0,yaw,0);
   }
  }else if(chS>=605&&chS<1295&&mpCnt<36&&hash(n+37)>.16){
   const sc=.88+hash(n+13)*.46;
   put(ch2MapleTrunks,mpCnt,tx,ty-.06,origin-s,sc,sc,sc,0,yaw,0);
   put(ch2MapleCrowns,mpCnt++,tx,ty-.06,origin-s,sc,sc,sc,0,yaw,0);
  }else if(chS>=1315&&chS<2095&&spCnt<58){
   const sc=.82+hash(n+17)*.68;
   put(ch3SpruceTrunks,spCnt,tx,ty-.08,origin-s,sc,sc,sc,0,yaw,0);
   put(ch3SpruceCrowns,spCnt++,tx,ty-.08,origin-s,sc,sc,sc,0,yaw,0);
   // Secondary & tertiary companion spruces on both flanks create an authentic dense Nordic/Icelandic conifer forest!
   if(spCnt<58){
    const tx2=tx+side*(4.2+hash(n+43)*4.8),s2=s+2.8,ty2=surface(tx2,s2),sc2=sc*(.68+hash(n+47)*.48);
    put(ch3SpruceTrunks,spCnt,tx2,ty2-.08,origin-s2,sc2,sc2,sc2,0,yaw+1.7,0);
    put(ch3SpruceCrowns,spCnt++,tx2,ty2-.08,origin-s2,sc2,sc2,sc2,0,yaw+1.7,0);
   }
   if(spCnt<58&&hash(n+53)>.48){
    const oSide=-side,tx3=center(s+4.5)+oSide*(9.2+hash(n+59)*9.5),ty3=surface(tx3,s+4.5),sc3=.72+hash(n+61)*.62;
    put(ch3SpruceTrunks,spCnt,tx3,ty3-.08,origin-(s+4.5),sc3,sc3,sc3,0,yaw+3.1,0);
    put(ch3SpruceCrowns,spCnt++,tx3,ty3-.08,origin-(s+4.5),sc3,sc3,sc3,0,yaw+3.1,0);
   }
  }
 }
 ch1CypressTrunks.count=cyCnt;ch1CypressTrunks.instanceMatrix.needsUpdate=true;
 ch1CypressCrowns.count=cyCnt;ch1CypressCrowns.instanceMatrix.needsUpdate=true;
 ch1BlossomTrunks.count=blCnt;ch1BlossomTrunks.instanceMatrix.needsUpdate=true;
 ch1BlossomCrowns.count=blCnt;ch1BlossomCrowns.instanceMatrix.needsUpdate=true;
 ch2MapleTrunks.count=mpCnt;ch2MapleTrunks.instanceMatrix.needsUpdate=true;
 ch2MapleCrowns.count=mpCnt;ch2MapleCrowns.instanceMatrix.needsUpdate=true;
 ch3SpruceTrunks.count=spCnt;ch3SpruceTrunks.instanceMatrix.needsUpdate=true;
 ch3SpruceCrowns.count=spCnt;ch3SpruceCrowns.instanceMatrix.needsUpdate=true;

 // Stock 72 botanical arching woodland sword ferns & 24 mossy fallen logs with alpine mushrooms along forest flanks!
 let fnCnt=0,lgCnt=0;
 const fnStart=Math.floor((origin-20)/5.5)*5.5;
 for(let s=fnStart;s<origin+215&&fnCnt<72;s+=5.5){
  if(Math.abs(mod(s-169+246,492)-246)<13)continue;
  const n=s*149+67,side=hash(n)>.5?1:-1,off=4.85+hash(n+5)*7.8;
  if(side>0&&Math.abs(mod(s-63+133,266)-133)<13)continue;
  const wallPh=mod(s-48+133,266)-133;
  if(side<0&&wallPh>=-35&&wallPh<=50&&Math.abs(off-5.85)<1.4)continue;
  const fx=center(s)+side*off,fy=surface(fx,s),sc=.62+hash(n+11)*.52;
  put(woodlandFerns,fnCnt++,fx,fy-.04,origin-s,sc,sc,sc,0,hash(n+19)*tau,0);
 }
 woodlandFerns.count=fnCnt;woodlandFerns.instanceMatrix.needsUpdate=true;

 const lgStart=Math.floor((origin-20)/18)*18;
 for(let s=lgStart;s<origin+210&&lgCnt<24;s+=18){
  if(Math.abs(mod(s-169+246,492)-246)<18)continue;
  const n=s*173+89,side=hash(n)>.5?1:-1,off=6.6+hash(n+7)*8.2;
  if(side>0&&Math.abs(mod(s-63+133,266)-133)<15)continue;
  const wallPh=mod(s-48+133,266)-133;
  if(side<0&&wallPh>=-35&&wallPh<=50&&off<8.2)continue;
  const lx=center(s)+side*off,ly=surface(lx,s),yaw=hash(n+13)*tau,sc=.85+hash(n+17)*.45;
  put(forestLogs,lgCnt,lx,ly+.12,origin-s,sc,sc,sc,.06*Math.sin(n),yaw,.08*Math.cos(n));
  put(forestMushrooms,lgCnt++,lx+Math.cos(yaw)*.45,ly+.02,origin-s+Math.sin(yaw)*.45,sc*1.15,sc*1.15,sc*1.15,0,yaw+1.2,0);
 }
 forestLogs.count=lgCnt;forestLogs.instanceMatrix.needsUpdate=true;
 forestMushrooms.count=lgCnt;forestMushrooms.instanceMatrix.needsUpdate=true;
 stockGameplayProps(origin);
}

// === INTERACTIVE GAMEPLAY 3D ASSETS: CLEAN 4-BEAT RHYTHM (56m SPACING — ZERO VISUAL CLUTTER!) ===
function gameplaySlot(idx){
 if(idx<3)return null;
 const s=idx*56;
 // Generous clearance around bridge decks and postal depot aprons!
 if(Math.abs(mod(s-169+246,492)-246)<26)return null;
 if(Math.abs(mod(s-63+133,266)-133)<26)return null;
 if(typeof state!=='undefined'&&state.mode==='tutor'){
  if(state.tutorStep===3)return {idx,type:'ramp',s,lane:0,ringS:s+14.5,ringY:2.45};
  return {idx,type:'ring',s,lane:0,ringY:1.52};
 }
 const kind=idx%4; // 0 = Ramp + Aerial Ring | 1 = Hazard/Chicane | 2 = Ground Wind Ring | 3 = Rolling Boulder (Ch2/3) or Hazard
 const side=hash(idx*37+11)>.5?1:-1;
 if(kind===0)return {idx,type:'ramp',s,lane:side*1.05,ringS:s+14.5,ringY:2.45};
 if(kind===2)return {idx,type:'ring',s,lane:side*1.52,ringY:1.52};
 if(kind===3&&idx>=6)return {idx,type:'roller',s,lane:0,phase:hash(idx*61)*tau,amp:1.95};
 const isTwin=(s>560||idx%8===5);
 if(isTwin)return {idx,type:'chicane',s,lanes:[side*1.92,-side*1.92]};
 return {idx,type:'hazard',s,lane:side*1.48};
}
// 1) Sculpted 3D Alpine Timber Bridge-Style Jump Ramp with truss rails, twin pennants & flowing chevron boost strip!
const jumpRampGeo=(()=>{
 const s=new T.Shape();s.moveTo(0,0);s.lineTo(5.6,0);s.lineTo(5.6,.82);s.lineTo(0,.04);s.closePath();
 const deck=new T.ExtrudeGeometry(s,{depth:2.35,bevelEnabled:true,bevelThickness:.05,bevelSize:.04,bevelSegments:2});
 deck.translate(-2.8,0,-1.175);deck.rotateY(Math.PI/2);
 const parts=[[deck,0,0,0,1,1,1,'#a87c4e']];
 // Side truss beams, vertical posts, cross-braces & twin launch-lip crimson-gold pennants!
 for(const sx of [-1.22,1.22]){
  parts.push([box,sx,.36,-.1,.12,.14,5.4,'#5a3f28']);
  parts.push([cyl,sx,.48,-2.55,.055,1.05,.055,'#4d3522']);
  parts.push([cyl,sx,.92,-2.55,.035,1.15,.035,'#725034']);
  parts.push([new T.ConeGeometry(.24,.62,3),sx+(sx>0?.18:-.18),1.38,-2.55,1,1,1,'#d6422c']);
  parts.push([new T.OctahedronGeometry(.14,0),sx,1.62,-2.55,1,1.25,1,'#ffdf78']);
  parts.push([cyl,sx,.26,.4,.05,.55,.05,'#4d3522']);
  parts.push([box,sx,.22,-1.15,.08,.10,2.8,'#6c4c30']);
 }
 // Illuminated metal launch lip bar + twin warm edge chevrons
 parts.push([box,0,.84,-2.72,2.44,.09,.20,'#ffcf54']);
 parts.push([box,0,.44,-1.0,2.38,.05,.14,'#e8b84a']);
 return mergeSimple(parts);
})();
const jumpRampMat=new T.MeshStandardMaterial({vertexColors:true,map:treeBarkDiff,normalMap:treeBarkNor,normalScale:new T.Vector2(.85,.85),roughness:.80});
jumpRampMat.onBeforeCompile=shader=>{
 shader.uniforms.uTime=grassClock;
 shader.vertexShader='varying vec3 rpP;varying float rpAhead;\n'+shader.vertexShader
  .replace('#include <begin_vertex>','#include <begin_vertex>\n rpP=position;')
  .replace('#include <project_vertex>','#include <project_vertex>\n rpAhead=-(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).z;');
 shader.fragmentShader='uniform float uTime;varying vec3 rpP;varying float rpAhead;\n'+shader.fragmentShader
  .replace('#include <alphatest_fragment>',`#include <alphatest_fragment>
   if(rpAhead>148.){float cov=1.-smoothstep(148.,188.,rpAhead);if(smoothstep(.0,.45,cov)<fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))))discard;}`)
  .replace('#include <color_fragment>',`#include <color_fragment>
   float onDeck=step(abs(rpP.x),1.12)*step(rpP.y,.88);
   float plank=step(.06,fract(rpP.z*2.6));
   float chevFlow=step(.58,fract(abs(rpP.x)*1.65+rpP.z*.95+uTime*2.8))*onDeck*step(abs(rpP.x),.92);
   diffuseColor.rgb*=mix(.78,1.08,plank);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.0,.84,.28),chevFlow*.85);`)
  .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
   float lipGlow=smoothstep(-2.35,-2.85,rpP.z)*step(abs(rpP.x),1.15)*step(.65,rpP.y);
   float chevE=step(.62,fract(abs(rpP.x)*1.65+rpP.z*.95+uTime*2.8))*step(abs(rpP.x),.88)*step(rpP.y,.86);
   totalEmissiveRadiance+=vec3(1.15,.78,.22)*(lipGlow*1.05+chevE*.45);`);
};
jumpRampMat.customProgramCacheKey=()=>'gameplay-jump-ramp-v2';
const jumpRamps=new T.InstancedMesh(jumpRampGeo,jumpRampMat,6);jumpRamps.frustumCulled=false;jumpRamps.castShadow=jumpRamps.receiveShadow=true;strip.add(jumpRamps);

// 2) Sculpted Double-Concentric Aerodynamic Wind-Vane Boost Rings (outer hoop + inner energy ring + 4 bronze wind fins!)
const windRingGeo=(()=>{
 const parts=[
  [new T.TorusGeometry(1.44,.078,10,32),0,0,0,1,1,1,'#7cf4ff'],
  [new T.TorusGeometry(1.18,.032,8,28),0,0,0,1,1,1,'#ffe888']
 ];
 for(let i=0;i<4;i++){
  const a=i*Math.PI*.5+Math.PI*.25;
  parts.push([new T.OctahedronGeometry(.22,0),Math.cos(a)*1.54,Math.sin(a)*1.54,0,.48,1.25,.35,'#ffd466']);
  const cA=i*Math.PI*.5;
  parts.push([new T.OctahedronGeometry(.11,0),Math.cos(cA)*1.18,Math.sin(cA)*1.18,0,.6,1.1,.4,'#fff4c2']);
 }
 return mergeSimple(parts);
})();
const windRingMat=new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.90,blending:T.AdditiveBlending,depthWrite:false});
windRingMat.onBeforeCompile=shader=>{
 shader.uniforms.uTime=grassClock;shader.uniforms.chapterMix=mountainU.mChapter;
 shader.vertexShader='varying vec3 wrP;varying float wrAhead;\n'+shader.vertexShader
  .replace('#include <begin_vertex>','#include <begin_vertex>\n wrP=position;')
  .replace('#include <project_vertex>','#include <project_vertex>\n wrAhead=-(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).z;');
 shader.fragmentShader='uniform float uTime;uniform vec3 chapterMix;varying vec3 wrP;varying float wrAhead;\n'+shader.fragmentShader
  .replace('#include <color_fragment>',`#include <color_fragment>
   float ang=atan(wrP.y,wrP.x);
   float swirl=.70+.30*sin(ang*4.-uTime*7.5);
   vec3 ringC=mix(vec3(.32,.96,1.0),vec3(1.0,.80,.28),.5+.5*sin(ang*2.+uTime*4.0));
   ringC=mix(ringC,vec3(1.0,.52,.18),chapterMix.y*.45);
   ringC=mix(ringC,vec3(.22,.94,1.0),chapterMix.z*.65);
   diffuseColor.rgb*=ringC*swirl*1.45;
   diffuseColor.a*=1.-smoothstep(145.,185.,wrAhead);`);
};
windRingMat.customProgramCacheKey=()=>'gameplay-wind-ring-v2';
const windRings=new T.InstancedMesh(windRingGeo,windRingMat,10);windRings.frustumCulled=false;strip.add(windRings);

// 3) Sculpted Alpine Landslide Road Hazard (3-rock cluster + crossed timber barricade + glowing amber warning lantern!)
const roadHazardGeo=mergeSimple([
 [new T.DodecahedronGeometry(.66,1),.08,.44,0,1.28,.82,1.08,'#6c706a'],
 [new T.DodecahedronGeometry(.44,1),.54,.28,.22,1.12,.72,.96,'#5b605a'],
 [new T.DodecahedronGeometry(.34,1),-.32,.24,.34,1.05,.65,.92,'#7a7d74'],
 // Timber warning A-frame barricade + yellow/black striped hazard plank + hanging lantern
 [cyl,-.56,.58,-.12,.055,1.22,.055,'#573d28'],
 [cyl,.56,.54,-.18,.05,1.12,.05,'#573d28'],
 [box,0,.78,-.15,1.28,.20,.07,'#f0b22a'],
 [box,0,.46,-.15,1.18,.14,.06,'#d99522'],
 [cyl,-.56,1.18,-.12,.14,.04,.14,'#3c2b1e'],
 [new T.OctahedronGeometry(.14,0),-.56,1.04,-.12,1,1.25,1,'#ff9424']
]);
const roadHazardMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.84,emissive:'#ff7b18',emissiveIntensity:1.25});
roadHazardMat.onBeforeCompile=shader=>{
 shader.uniforms.uTime=grassClock;
 shader.vertexShader='varying vec3 hzP;varying float hzAhead;\n'+shader.vertexShader
  .replace('#include <begin_vertex>','#include <begin_vertex>\n hzP=position;')
  .replace('#include <project_vertex>','#include <project_vertex>\n hzAhead=-(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).z;');
 shader.fragmentShader='uniform float uTime;varying vec3 hzP;varying float hzAhead;\n'+shader.fragmentShader
  .replace('#include <alphatest_fragment>',`#include <alphatest_fragment>
   if(hzAhead>148.){float cov=1.-smoothstep(148.,188.,hzAhead);if(smoothstep(.0,.45,cov)<fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))))discard;}`)
  .replace('#include <color_fragment>',`#include <color_fragment>
   float isBoard=step(.36,hzP.y)*step(hzP.y,.92)*step(abs(hzP.z+.15),.06);
   float stripe=step(.5,fract((hzP.x+hzP.y)*3.6));
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.14,.12),isBoard*stripe*.82);`)
  .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
   float pulse=.72+.28*sin(uTime*8.5);
   totalEmissiveRadiance*=step(.92,hzP.y)*step(hzP.x,-.38)*pulse;`);
};
roadHazardMat.customProgramCacheKey=()=>'gameplay-road-hazard-v2';
const roadHazards=new T.InstancedMesh(roadHazardGeo,roadHazardMat,18);roadHazards.frustumCulled=false;roadHazards.castShadow=roadHazards.receiveShadow=true;strip.add(roadHazards);
// 3.2) Sculpted Mossy Cracked Rolling Cross-Boulder with Ground Caution Halo!
const rollerGeo=mergeSimple([
 [new T.DodecahedronGeometry(.76,1),0,0,0,1.06,.94,1.04,'#686c64'],
 [new T.DodecahedronGeometry(.46,1),.32,.24,.18,1,.88,.95,'#555c52'],
 [new T.DodecahedronGeometry(.38,1),-.34,-.18,.26,.95,1.02,.90,'#777b70']
]);
const rollerMat=new T.MeshStandardMaterial({vertexColors:true,map:cliffDiff,normalMap:cliffNor,roughness:.84,emissive:'#ff5418',emissiveIntensity:.28});
const rollingBoulder=new T.Mesh(rollerGeo,rollerMat);rollingBoulder.castShadow=rollingBoulder.receiveShadow=true;rollingBoulder.visible=false;scene.add(rollingBoulder);
const rollerHalo=new T.Mesh(new T.RingGeometry(.72,.96,24).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:'#ff7a2e',transparent:true,opacity:.55,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}));
rollerHalo.visible=false;scene.add(rollerHalo);

// 3.5) Sculpted Winged Bronze Postal Bell Chimes (clean 5-chime apex curves, 52m rhythm!)
function chimeGroup(gIdx){
 if(gIdx<3)return null;
 const baseS=gIdx*52;
 if(Math.abs(mod(baseS-169+246,492)-246)<24)return null;
 if(Math.abs(mod(baseS-63+133,266)-133)<22)return null;
 const side=hash(gIdx*53+7)>.5?1:-1;
 const lane=side*(.85+hash(gIdx*29+3)*.85);
 return {gIdx,baseS,lane};
}
const windChimeGeo=mergeSimple([
 [new T.ConeGeometry(.24,.38,10),0,.06,0,1,1,1,'#f2c85b'],
 [new T.SphereGeometry(.12,8,6),0,-.14,0,1,1,1,'#ffe9a8'],
 [new T.TorusGeometry(.32,.028,6,18),0,.04,0,1,1,1,'#7ef4ff'],
 [box,-.28,.12,0,.22,.05,.10,'#fff3cf'],
 [box,.28,.12,0,.22,.05,.10,'#fff3cf']
]);
const windChimeMat=new T.MeshStandardMaterial({vertexColors:true,metalness:.55,roughness:.24,emissive:'#ffbf36',emissiveIntensity:.75});
windChimeMat.onBeforeCompile=shader=>{
 shader.uniforms.uTime=grassClock;
 shader.vertexShader='uniform float uTime;varying float chAhead;\n'+shader.vertexShader
  .replace('#include <begin_vertex>',`#include <begin_vertex>
   float ang=uTime*2.8;
   float cs=cos(ang),sn=sin(ang);
   transformed.xz=mat2(cs,-sn,sn,cs)*transformed.xz;
   transformed.y+=sin(uTime*3.6)*.10;`)
  .replace('#include <project_vertex>','#include <project_vertex>\n chAhead=-(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).z;');
 shader.fragmentShader='varying float chAhead;\n'+shader.fragmentShader
  .replace('#include <alphatest_fragment>',`#include <alphatest_fragment>
   if(chAhead>112.){float cov=1.-smoothstep(112.,148.,chAhead);if(smoothstep(.0,.45,cov)<fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))))discard;}`);
};
windChimeMat.customProgramCacheKey=()=>'gameplay-wind-chime-v1';
const windChimes=new T.InstancedMesh(windChimeGeo,windChimeMat,45);windChimes.frustumCulled=false;strip.add(windChimes);
const activeChimes=[],collectedChimes=new Set();

// 4) Glowing Express Mail Delivery Beacon hovering over the next Postal Depot mailbox zone!
const mailBeaconMat=new T.ShaderMaterial({
 uniforms:{uTime:grassClock,uPulse:{value:0}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
 vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec2 vUv;uniform float uTime,uPulse;
 void main(){
  float vFade=smoothstep(0.,.18,vUv.y)*smoothstep(1.,.12,vUv.y);
  float bands=.62+.38*sin(vUv.y*16.-uTime*4.5);
  float a=vFade*bands*(.28+.48*uPulse);
  if(a<.01)discard;
  gl_FragColor=vec4(mix(vec3(1.,.82,.32),vec3(.32,.96,1.),uPulse*.35),a);
 }`
});
const mailBeaconMesh=new T.Mesh(new T.CylinderGeometry(1.15,1.45,7.2,20,1,true),mailBeaconMat);
mailBeaconMesh.visible=false;strip.add(mailBeaconMesh);
const mailGroundRingMat=new T.MeshBasicMaterial({color:'#ffe07a',transparent:true,opacity:.68,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide});
const mailGroundRing=new T.Mesh(new T.RingGeometry(1.35,1.95,32).rotateX(-Math.PI/2),mailGroundRingMat);
mailGroundRing.visible=false;strip.add(mailGroundRing);
// Giant rotating 3D golden wax-sealed envelope floating 3.8m above the Postal Depot mailbox (unmistakable from 150m away!)
const mailFloatSignGeo=mergeSimple([
 [box,0,0,0,1.55,1.02,.16,'#fbf0d4'],
 [box,0,.22,.09,1.42,.08,.05,'#c9402e'],
 [cyl,0,-.02,.10,.22,.06,.22,'#c43424'],
 [new T.TorusGeometry(1.08,.055,8,24),0,0,0,1,1,1,'#ffd966']
]);
const mailFloatSign=new T.Mesh(mailFloatSignGeo,new T.MeshBasicMaterial({vertexColors:true}));
mailFloatSign.visible=false;strip.add(mailFloatSign);
// Mario Kart / Burnout Risk-Reward Glowing Road Boost Pads on outer lines!
const boostPadTex=brushTexture(128,256,(g,w,h)=>{
 g.fillStyle='rgba(12,38,48,.55)';g.fillRect(0,0,w,h);
 g.strokeStyle='#54f0ff';g.lineWidth=6;g.strokeRect(4,4,w-8,h-8);
 for(let y=28;y<h-10;y+=54){
  g.fillStyle=y%108<54?'#ffe066':'#5cf6ff';
  g.beginPath();g.moveTo(w*.5,y);g.lineTo(w-18,y+28);g.lineTo(w-18,y+42);g.lineTo(w*.5,y+16);g.lineTo(18,y+42);g.lineTo(18,y+28);g.closePath();g.fill();
 }
});
const boostPadMat=new T.MeshBasicMaterial({map:boostPadTex,transparent:true,opacity:.90,blending:T.AdditiveBlending,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4});
const boostPads=new T.InstancedMesh(new T.PlaneGeometry(1.75,4.8).rotateX(-Math.PI/2),boostPadMat,6);
boostPads.frustumCulled=false;strip.add(boostPads);
const activeBoostPads=[];

// 5) 3D Parabolic Flying Express Mail Parcel (kraft box + crimson twine + wax seal stamp + twin flutter wing tags!)
const thrownParcel=new T.Group();thrownParcel.visible=false;scene.add(thrownParcel);
{
 const pBox=new T.Mesh(box,new T.MeshStandardMaterial({color:'#ddb880',roughness:.82}));pBox.scale.set(.40,.25,.32);thrownParcel.add(pBox);
 const pRibA=new T.Mesh(box,new T.MeshStandardMaterial({color:'#c43a2e',roughness:.55}));pRibA.scale.set(.42,.27,.06);thrownParcel.add(pRibA);
 const pRibB=new T.Mesh(box,new T.MeshStandardMaterial({color:'#c43a2e',roughness:.55}));pRibB.scale.set(.06,.27,.34);thrownParcel.add(pRibB);
 const pSeal=new T.Mesh(cyl,new T.MeshStandardMaterial({color:'#a81e1c',roughness:.35,metalness:.15}));pSeal.scale.set(.08,.025,.08);pSeal.position.set(0,.14,0);thrownParcel.add(pSeal);
 for(const wx of [-.24,.24]){
  const wing=new T.Mesh(box,new T.MeshStandardMaterial({color:'#fff6dc',roughness:.7}));wing.scale.set(.16,.02,.12);wing.position.set(wx,.14,0);wing.rotation.z=wx>0?.32:-.32;thrownParcel.add(wing);
 }
 const pGlow=new T.Mesh(round,new T.MeshBasicMaterial({color:'#ffd866',transparent:true,opacity:.52,blending:T.AdditiveBlending,depthWrite:false}));pGlow.scale.setScalar(.40);thrownParcel.add(pGlow);
}

// 6) Twin Multi-Layer Turbo Afterburner Flames (with Mach Shock-Diamond Rings!), Continuous Twin Exhaust Puffs & Soft Volumetric Drift Smoke / Sparks!
const softPuffTex=brushTexture(128,128,(g,w,h)=>{
 g.clearRect(0,0,w,h);
 const gr=g.createRadialGradient(w*.5,h*.5,4,w*.5,h*.5,w*.48);
 gr.addColorStop(0,'rgba(255,255,255,.92)');
 gr.addColorStop(.32,'rgba(255,252,244,.58)');
 gr.addColorStop(.68,'rgba(245,242,235,.18)');
 gr.addColorStop(1,'rgba(245,242,235,0)');
 g.fillStyle=gr;g.fillRect(0,0,w,h);
});
const turboFlames=new T.Group();turboFlames.visible=false;scene.add(turboFlames);
const turboFlameMat=new T.MeshBasicMaterial({color:'#4ceeff',transparent:true,opacity:.88,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide});
const turboCoreMat=new T.MeshBasicMaterial({color:'#fff8d0',transparent:true,opacity:.96,blending:T.AdditiveBlending,depthWrite:false});
const turboHaloMat=new T.MeshBasicMaterial({color:'#4ceeff',transparent:true,opacity:.32,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide});
for(const sx of [-.205,.205]){
 const cone=new T.Mesh(new T.ConeGeometry(.088,.96,10,1,true),turboFlameMat);
 cone.rotation.x=Math.PI/2;cone.position.set(sx,.52,1.36);turboFlames.add(cone);
 const core=new T.Mesh(new T.ConeGeometry(.044,.56,8,1,true),turboCoreMat);
 core.rotation.x=Math.PI/2;core.position.set(sx,.52,1.18);turboFlames.add(core);
 const halo=new T.Mesh(new T.ConeGeometry(.145,1.18,10,1,true),turboHaloMat);
 halo.rotation.x=Math.PI/2;halo.position.set(sx,.52,1.44);turboFlames.add(halo);
 // Twin Mach shock-diamond rings inside the afterburner jet!
 for(const dz of [1.14,1.34]){
  const ring=new T.Mesh(new T.TorusGeometry(.052,.011,6,14),turboCoreMat);
  ring.position.set(sx,.52,dz);turboFlames.add(ring);
 }
}
// Continuous Twin Tailpipe Exhaust Puffs (soft feathered sprites billowing from both brass muffler tips!)
const exhaustPuffMat=new T.MeshBasicMaterial({map:softPuffTex,color:'#f2ece0',transparent:true,opacity:.42,depthWrite:false,side:T.DoubleSide});
const tailpipePuffs=new T.InstancedMesh(new T.PlaneGeometry(.46,.46),exhaustPuffMat,24);
tailpipePuffs.frustumCulled=false;scene.add(tailpipePuffs);
// Brief amber-orange exhaust backfire flash right at both tailpipe mouths on decel pops!
const backfireMat=new T.MeshBasicMaterial({map:softPuffTex,color:'#ff9638',transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide});
const backfireGlow=new T.Group();backfireGlow.visible=false;scene.add(backfireGlow);
for(const sx of [-.205,.205]){
 const bf=new T.Mesh(new T.PlaneGeometry(.38,.38),backfireMat);
 bf.position.set(sx,.52,1.08);backfireGlow.add(bf);
}
const driftSparkMat=new T.MeshBasicMaterial({color:'#ffcf52',transparent:true,opacity:.96,blending:T.AdditiveBlending,depthWrite:false});
const driftSparks=new T.InstancedMesh(new T.BoxGeometry(.028,.028,.44),driftSparkMat,28);
driftSparks.frustumCulled=false;driftSparks.visible=false;scene.add(driftSparks);
// 6.5) QQ-Speed Drift Twin Ground Skid Marks, Silky Volumetric Tire Smoke & Fever Overdrive Golden Aura!
const driftSkidMat=new T.MeshBasicMaterial({color:'#1c1814',transparent:true,opacity:.48,depthWrite:false});
const driftSkids=new T.InstancedMesh(new T.PlaneGeometry(.15,.72).rotateX(-Math.PI/2),driftSkidMat,36);
driftSkids.frustumCulled=false;driftSkids.visible=false;scene.add(driftSkids);
const driftSmokeMat=new T.MeshBasicMaterial({map:softPuffTex,color:'#f6f2e8',transparent:true,opacity:.54,depthWrite:false,side:T.DoubleSide});
const driftSmoke=new T.InstancedMesh(new T.PlaneGeometry(.78,.78),driftSmokeMat,20);
driftSmoke.frustumCulled=false;driftSmoke.visible=false;scene.add(driftSmoke);
const feverHaloMat=new T.MeshBasicMaterial({color:'#ffd24c',transparent:true,opacity:.34,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide});
const feverHalo=new T.Mesh(new T.TorusGeometry(1.08,.07,8,28).rotateX(Math.PI/2),feverHaloMat);
feverHalo.visible=false;scene.add(feverHalo);
// 6.8) High-Speed Twin Crimson Taillight Light-Ribbons (Need for Speed / Forza Horizon night & turbo light trails!)
const tailRibbonMat=new T.MeshBasicMaterial({color:'#ff3824',transparent:true,opacity:.62,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide});
const tailRibbons=new T.Group();tailRibbons.visible=false;scene.add(tailRibbons);
for(const sx of [-.18,.18]){
 const rb=new T.Mesh(new T.PlaneGeometry(.055,2.6).rotateX(-Math.PI/2),tailRibbonMat);
 rb.position.set(sx,.76,2.15);tailRibbons.add(rb);
}
// 6.9) Dynamic Brake-Light Bloom Halo (ignites bright crimson when braking or entering heavy drift!)
const brakeBloomMat=new T.MeshBasicMaterial({color:'#ff2416',transparent:true,opacity:.85,blending:T.AdditiveBlending,depthWrite:false});
const brakeBloom=new T.Mesh(round,brakeBloomMat);brakeBloom.scale.set(.26,.16,.22);brakeBloom.visible=false;scene.add(brakeBloom);
// 6.10) Landing Impact Dust/Gold Shockwave Ring & Parabolic Parcel Golden Trail!
const landRingMat=new T.MeshBasicMaterial({color:'#ffe49c',transparent:true,opacity:.68,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide});
const landRing=new T.Mesh(new T.RingGeometry(.45,.95,28).rotateX(-Math.PI/2),landRingMat);landRing.visible=false;scene.add(landRing);
const parcelTrailMat=new T.MeshBasicMaterial({color:'#ffdc7a',transparent:true,opacity:.58,blending:T.AdditiveBlending,depthWrite:false});
const parcelTrail=new T.InstancedMesh(new T.SphereGeometry(.09,6,6),parcelTrailMat,10);parcelTrail.frustumCulled=false;parcelTrail.visible=false;scene.add(parcelTrail);

// 6.11) 3-World Hero Roadside Signature Architecture (upgraded micro-details, zero extra shadow cost, IGN distant fade!)
// Ch1: Alpine Timber Lantern & Weathervane Windmill Waypost | Ch2: Vermilion Shrine Torii with Upturned Eaves & Shide | Ch3: Icelandic Chiral Spire
const ch1WaypostGeo=mergeSimple([
 [cyl,0,1.72,0,.11,3.44,.11,'#5e422b'],
 [box,0,.24,0,.44,.48,.44,'#828078'],
 [box,.44,3.06,0,.98,.11,.11,'#4d3522'],
 [box,.28,2.80,0,.52,.08,.08,'#3a281a'],
 [new T.ConeGeometry(.30,.24,4),.84,2.84,0,1,1,1,'#365850'],
 [box,.84,2.55,0,.26,.34,.26,'#ffe39c'],
 [box,.84,2.35,0,.32,.05,.32,'#365850'],
 // Mini brass weathervane windmill finial atop post
 [cyl,0,3.55,0,.04,.28,.04,'#c89e4c'],
 [box,0,3.68,.06,.62,.07,.02,'#f2e4c4'],
 [box,0,3.68,.06,.07,.62,.02,'#e6c372']
]);
// Reuse forestMushrooms.material (built-in vertexColors MeshStandardMaterial already compiled!) -> zero extra shader compile & pure authentic PBR lighting!
const heroPropMat=forestMushrooms.material;
const ch1Wayposts=new T.InstancedMesh(ch1WaypostGeo,heroPropMat,8);ch1Wayposts.frustumCulled=false;ch1Wayposts.receiveShadow=true;strip.add(ch1Wayposts);

const ch2RoadToriiGeo=mergeSimple([
 [cyl,-1.55,2.2,0,.17,4.4,.17,'#c43828'],[cyl,1.55,2.2,0,.17,4.4,.17,'#c43828'],
 [cyl,-1.55,.28,0,.25,.56,.25,'#262422'],[cyl,1.55,.28,0,.25,.56,.25,'#262422'],
 [box,0,3.62,0,4.02,.22,.22,'#c43828'],
 [box,0,4.28,0,4.58,.28,.34,'#c43828'],
 [box,-2.36,4.36,0,.46,.22,.36,'#c43828'],[box,2.36,4.36,0,.46,.22,.36,'#c43828'],
 [box,0,4.48,0,4.96,.14,.38,'#24201e'],
 [box,0,3.96,0,.40,.54,.26,'#1e1b18'],
 [box,0,3.96,.14,.25,.36,.04,'#e8bf68'],
 [box,-.86,3.38,.02,.10,.26,.03,'#eee4cf'],[box,.86,3.38,.02,.10,.26,.03,'#eee4cf'],
 [box,-.42,3.40,.02,.09,.22,.03,'#eee4cf'],[box,.42,3.40,.02,.09,.22,.03,'#eee4cf']
]);
const ch2RoadToriis=new T.InstancedMesh(ch2RoadToriiGeo,heroPropMat,8);ch2RoadToriis.frustumCulled=false;ch2RoadToriis.receiveShadow=true;strip.add(ch2RoadToriis);

const ch3SpireGeo=mergeSimple([
 [new T.DodecahedronGeometry(.62,0),0,.38,0,1.25,.78,1.15,'#232a30'],
 [new T.ConeGeometry(.24,2.35,5),0,1.45,0,1,1,1,'#f2c454'],
 [new T.ConeGeometry(.16,1.65,5),.38,1.02,.18,1,1,1,'#4ceeff'],
 [new T.ConeGeometry(.14,1.42,5),-.34,.92,-.14,1,1,1,'#ffe078']
]);
const ch3Spires=new T.InstancedMesh(ch3SpireGeo,heroPropMat,8);ch3Spires.frustumCulled=false;ch3Spires.receiveShadow=true;strip.add(ch3Spires);

// 6.12) Grand Postal Terminus Clocktower Archway at 2160m Finish Line + Fluttering Wax-Sealed Letter Confetti!
const terminusArch=new T.Group();terminusArch.visible=false;scene.add(terminusArch);
let terminusBell=null;
{
 const archParts=[
  // Twin ashlar stone plinths & timber belfry columns (wide 9.1m span -> 100% clear of road & chase camera!)
  [box,-4.55,.95,0,1.35,1.9,1.35,'#8a867c'],[box,4.55,.95,0,1.35,1.9,1.35,'#8a867c'],
  [box,-4.55,1.98,0,1.52,.18,1.52,'#a6a094'],[box,4.55,1.98,0,1.52,.18,1.52,'#a6a094'],
  [cyl,-4.55,4.15,0,.42,4.3,.42,'#5e402a'],[cyl,4.55,4.15,0,.42,4.3,.42,'#5e402a'],
  // Twin warm-lit pillar lanterns
  [box,-3.75,3.25,0,.32,.46,.32,'#ffe49e'],[box,3.75,3.25,0,.32,.46,.32,'#ffe49e'],
  // Overhead timber lintel beams, vermilion postal banner & pitched belfry gable roof
  [box,0,6.15,0,10.6,.38,.52,'#4e3522'],
  [box,0,5.52,0,7.6,.56,.12,'#bf3e2b'],
  [box,0,5.52,.08,7.2,.08,.04,'#f0c978'],
  [box,0,6.72,0,11.4,.28,1.35,'#9e4230'],
  // Central clocktower cupola + glowing ivory clock face + golden finial spire
  [box,0,7.55,0,2.15,1.45,1.25,'#dfd2b5'],
  [new T.ConeGeometry(1.62,1.15,4),0,8.82,0,1,1,1,'#8c3828'],
  [cyl,0,9.68,0,.06,.75,.06,'#e6be68']
 ];
 const archMat=heroPropMat;
 const archMesh=new T.Mesh(mergeSimple(archParts),archMat);
 archMesh.receiveShadow=true;terminusArch.add(archMesh);
 const clockFace=new T.Mesh(new T.CylinderGeometry(.52,.52,.08,20).rotateX(Math.PI/2),new T.MeshBasicMaterial({color:'#fff6dc'}));
 clockFace.position.set(0,7.58,.64);terminusArch.add(clockFace);
 terminusBell=new T.Mesh(mergeSimple([
  [new T.ConeGeometry(.42,.58,14),0,-.22,0,1,1,1,'#e2b254'],
  [new T.SphereGeometry(.14,8,8),0,-.52,0,1,1,1,'#fff0b8']
 ]),archMat);
 terminusBell.position.set(0,5.98,0);terminusArch.add(terminusBell);
 const curtainMat=new T.MeshBasicMaterial({color:'#ffe28a',transparent:true,opacity:.18,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide});
 const curtain=new T.Mesh(new T.PlaneGeometry(8.2,5.6),curtainMat);curtain.position.set(0,2.85,0);terminusArch.add(curtain);
}
const letterConfettiGeo=mergeSimple([
 [box,0,0,0,.28,.018,.19,'#fbf2dc'],
 [cyl,0,.014,0,.042,.012,.042,'#c43a2b']
]);
const confettiLetters=new T.InstancedMesh(letterConfettiGeo,new T.MeshBasicMaterial({vertexColors:true}),22);
confettiLetters.frustumCulled=false;confettiLetters.visible=false;scene.add(confettiLetters);

// 6.13) Soaring Alpine Valley Bird Flocks (14 animated gliding birds) + High-Speed 3D Airflow Wisps + Volumetric Headlamp Cone!
const valleyBirdGeo=mergeSimple([
 [new T.ConeGeometry(.09,.48,5),0,0,0,1,1,1,'#f8f4e8'],
 [box,-.34,.04,0,.62,.025,.20,'#e8e4d8'],
 [box,.34,.04,0,.62,.025,.20,'#e8e4d8'],
 [box,0,.02,.26,.16,.02,.18,'#2e3a42']
]);
const skySwallows=new T.InstancedMesh(valleyBirdGeo,new T.MeshBasicMaterial({vertexColors:true}),14);
skySwallows.frustumCulled=false;scene.add(skySwallows);
const airWispMat=new T.MeshBasicMaterial({color:'#e8faff',transparent:true,opacity:.36,blending:T.AdditiveBlending,depthWrite:false});
const airWisps=new T.InstancedMesh(new T.BoxGeometry(.022,.022,2.4),airWispMat,14);
airWisps.frustumCulled=false;airWisps.visible=false;scene.add(airWisps);
const coneFadeTex=brushTexture(64,128,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'rgba(255,232,178,.85)');gr.addColorStop(.38,'rgba(255,224,162,.36)');gr.addColorStop(1,'rgba(255,220,150,0)');g.fillStyle=gr;g.fillRect(0,0,w,h);});
const headlampConeMat=new T.MeshBasicMaterial({map:coneFadeTex,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide});
const headlampCone=new T.Mesh(new T.ConeGeometry(1.75,13.5,18,1,true),headlampConeMat);
headlampCone.rotation.x=Math.PI/2-.12;headlampCone.visible=false;scene.add(headlampCone);
// 6.14) Ghost of Tsushima Guiding Wind Streamers (10 graceful diegetic wind ribbons curving toward next depot/turn!) + 3-World Rear-Tire Dust/Spray Plume!
const guideWindMat=new T.MeshBasicMaterial({color:'#fff6dc',transparent:true,opacity:.28,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide});
const depotWindRibbons=new T.InstancedMesh(new T.PlaneGeometry(.085,3.2).rotateX(-Math.PI/2),guideWindMat,10);
depotWindRibbons.frustumCulled=false;scene.add(depotWindRibbons);
const roadDustMat=new T.MeshBasicMaterial({map:softPuffTex,color:'#ebd8b2',transparent:true,opacity:.42,depthWrite:false,side:T.DoubleSide});
const roadDust=new T.InstancedMesh(new T.PlaneGeometry(.62,.62),roadDustMat,18);
roadDust.frustumCulled=false;roadDust.visible=false;scene.add(roadDust);
// 6.15) Living Day/Night Micro-Fauna: Sunlit Drifting Dandelion Pollen by day -> Glowing Emerald-Gold Fireflies at night!
const fireflyMat=new T.MeshBasicMaterial({color:'#fff8d6',transparent:true,opacity:.55,blending:T.AdditiveBlending,depthWrite:false});
const valleyFireflies=new T.InstancedMesh(new T.OctahedronGeometry(.075,0),fireflyMat,24);
valleyFireflies.frustumCulled=false;scene.add(valleyFireflies);

function stockGameplayProps(origin){
 let rCnt=0,wCnt=0,hCnt=0,cCnt=0;
 activeChimes.length=0;
 const startIdx=Math.max(3,Math.floor((origin-15)/56));
 for(let idx=startIdx;idx*56<origin+195;idx++){
  const item=gameplaySlot(idx);if(!item)continue;
  const yaw=-Math.atan(slope(item.s));
  if(item.type==='ramp'){
   if(rCnt<6){
    const rx=center(item.s)+item.lane,ry=surface(rx,item.s);
    put(jumpRamps,rCnt++,rx,ry-.02,origin-item.s,1,1,1,0,yaw,0);
   }
   if(wCnt<10){
    const ax=center(item.ringS)+item.lane,ay=surface(ax,item.ringS)+item.ringY;
    put(windRings,wCnt++,ax,ay,origin-item.ringS,1,1,1,0,-Math.atan(slope(item.ringS)),0);
   }
  }else if(item.type==='ring'&&wCnt<10){
   const wx=center(item.s)+item.lane,wy=surface(wx,item.s)+item.ringY;
   put(windRings,wCnt++,wx,wy,origin-item.s,1,1,1,0,yaw,0);
  }else if(item.type==='hazard'&&hCnt<18){
   const hx=center(item.s)+item.lane,hy=surface(hx,item.s);
   put(roadHazards,hCnt++,hx,hy-.02,origin-item.s,1,1,1,0,yaw+hash(idx*19)*.6,0);
  }else if(item.type==='chicane'&&hCnt<17){
   for(const ln of item.lanes){
    const hx=center(item.s)+ln,hy=surface(hx,item.s);
    put(roadHazards,hCnt++,hx,hy-.02,origin-item.s,1,1,1,0,yaw+hash(idx*19+ln)*.6,0);
   }
  }
 }
 // Populate apex-guiding 5-chime golden curves (52m rhythm)!
 const cStart=Math.max(3,Math.floor((origin-12)/52));
 for(let gIdx=cStart;gIdx*52<origin+175&&cCnt<45;gIdx++){
  const grp=chimeGroup(gIdx);if(!grp)continue;
  for(let k=0;k<5&&cCnt<45;k++){
   const cs=grp.baseS+k*4.2,cid='c'+gIdx+'_'+k;
   const cl=grp.lane+Math.sin((k-2)*.48)*.32;
   const cx=center(cs)+cl,cy=surface(cx,cs)+.98;
   const collected=typeof collectedChimes!=='undefined'&&collectedChimes.has(cid);
   const sc=collected?.0001:1;
   put(windChimes,cCnt,cx,cy,origin-cs,sc,sc,sc,0,cs*.35,0);
   activeChimes.push({id:cid,idx:cCnt,s:cs,lane:cl,cx,cy,z:origin-cs});
   cCnt++;
  }
 }
 jumpRamps.count=rCnt;jumpRamps.instanceMatrix.needsUpdate=true;
 windRings.count=wCnt;windRings.instanceMatrix.needsUpdate=true;
 roadHazards.count=hCnt;roadHazards.instanceMatrix.needsUpdate=true;
 windChimes.count=cCnt;windChimes.instanceMatrix.needsUpdate=true;
 // Position express mail drop beacon beside the next upcoming Postal Depot!
 const depotS=63+Math.ceil((origin-18-63)/266)*266;
 if(depotS>origin-15&&depotS<origin+190){
  const bx=center(depotS)+5.65,by=surface(bx,depotS);
  mailBeaconMesh.position.set(bx,by+3.4,origin-depotS);
  mailBeaconMesh.visible=true;
  mailGroundRing.position.set(bx,by+.09,origin-depotS);
  mailGroundRing.visible=true;
  mailFloatSign.position.set(bx,by+4.3,origin-depotS);
  mailFloatSign.visible=true;
 }else{mailBeaconMesh.visible=false;mailGroundRing.visible=false;mailFloatSign.visible=false;}
 // Populate Risk-Reward Glowing Road Boost Pads on outer lines (every 84m, clear of depots & bridges!)
 let bpCnt=0;activeBoostPads.length=0;
 const bpStart=Math.max(2,Math.floor((origin-12)/84));
 for(let bIdx=bpStart;bIdx*84<origin+185&&bpCnt<6;bIdx++){
  const bs=bIdx*84+24;
  if(Math.abs(mod(bs-169+246,492)-246)<24)continue;
  if(Math.abs(mod(bs-63+133,266)-133)<24)continue;
  const side=(bIdx%2===0)?1:-1,lane=side*1.82;
  const bx=center(bs)+lane,by=surface(bx,bs)+.055;
  put(boostPads,bpCnt++,bx,by,origin-bs,1,1,1,0,-Math.atan(slope(bs)),0);
  activeBoostPads.push({id:'bp'+bIdx,s:bs,lane});
 }
 boostPads.count=bpCnt;boostPads.instanceMatrix.needsUpdate=true;
 // Populate 3-World Hero Roadside Signature Architecture (Ch1 Lantern Wayposts / Ch2 Shrine Toriis / Ch3 Chiral Spires)!
 let wpCnt=0,trCnt=0,crCnt=0;
 const archStart=Math.max(4,Math.floor((origin-10)/44));
 for(let aIdx=archStart;aIdx*44<origin+180;aIdx++){
  const as=aIdx*44;
  if(Math.abs(mod(as-169+246,492)-246)<24)continue;
  if(Math.abs(mod(as-63+133,266)-133)<22)continue;
  const chD=mod(as,2160),side=(aIdx%2===0)?1:-1,yaw=-Math.atan(slope(as));
  if(chD<620&&wpCnt<8){
   const wx=center(as)+side*5.2,wy=surface(wx,as);
   put(ch1Wayposts,wpCnt++,wx,wy-.04,origin-as,1,1,1,0,yaw+(side>0?Math.PI:0),0);
  }else if(chD>=620&&chD<1300&&trCnt<8){
   const tx=center(as)+side*6.8,ty=surface(tx,as);
   put(ch2RoadToriis,trCnt++,tx,ty-.05,origin-as,1,1,1,0,yaw+side*.42,0);
  }else if(chD>=1300&&crCnt<8){
   const cx=center(as)+side*5.8,cy=surface(cx,as);
   const sc=.9+hash(aIdx*31)*.45;
   put(ch3Spires,crCnt++,cx,cy-.05,origin-as,sc,sc,sc,0,yaw+hash(aIdx*17)*tau,0);
  }
 }
 ch1Wayposts.count=wpCnt;ch1Wayposts.instanceMatrix.needsUpdate=true;
 ch2RoadToriis.count=trCnt;ch2RoadToriis.instanceMatrix.needsUpdate=true;
 ch3Spires.count=crCnt;ch3Spires.instanceMatrix.needsUpdate=true;
}


// Generated from 山谷美术/邮筒.py. Blender Z-up is converted to Three.js Y-up during export.
function appendPostbox(depot,x,base,z){
 const vertices=Uint8Array.from(atob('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8QuXDsoINJjMY4JyoQtvDsoIAKamY4JyWwtvDsoIAKamY4JyMwuXDqIIAKamY4JyyQuXDqIIAKamY4JyWwtvDsoIzJjMY4JyMwtvDvIIzJjMY4JyCwuXDsoIzJjMY4JyMwuXDqIIzJjMY4JyMwtvDvIIpqYAY4JyMwtvDn4JpqYAY4JyCwuXDqYJpqYAY4JyCwuXDsoIpqYAY4JyMwtvDn4JzJg0Y4JyWwtvDqYJzJg0Y4JyMwuXDs4JzJg0Y4JyCwuXDqYJzJg0Y4JyMwuXDs4JAAB/Y4JyyQuXDs4JAAB/Y4JyyQu9M84JAAB/Y4JyMwu9M84JAAB/Y4JyyQuXDs4JWgBaY4Jy8QuXDqYJWgBaY4Jy8Qu9M6YJWgBaY4JyyQu9M84JWgBaY4Jy8QuXDqYJfwAAY4Jy8QuXDsoIfwAAY4Jy8Qu9M8oIfwAAY4Jy8Qu9M6YJfwAAY4Jy8QuXDsoIWgCmY4JyyQuXDqIIWgCmY4JyyQu9M6IIWgCmY4Jy8Qu9M8oIWgCmY4JyyQuXDqIIAACBY4JyMwuXDqIIAACBY4JyMwu9M6IIAACBY4JyyQu9M6IIAACBY4JyMwuXDqIIpgCmY4JyCwuXDsoIpgCmY4JyCwu9M8oIpgCmY4JyMwu9M6IIpgCmY4JyCwuXDsoIgQAAY4JyCwuXDqYJgQAAY4JyCwu9M6YJgQAAY4JyCwu9M8oIgQAAY4JyCwuXDqYJpgBaY4JyMwuXDs4JpgBaY4JyMwu9M84JpgBaY4JyCwu9M6YJpgBaY4JyMwu9M84JAFpaY4JyyQu9M84JAFpaY4JyoQvlM6YJAFpaY4JyWwvlM6YJAFpaY4JyyQu9M84JNGg0Y4Jy8Qu9M6YJNGg0Y4JyyQvlM34JNGg0Y4JyoQvlM6YJNGg0Y4Jy8Qu9M6YJWloAY4Jy8Qu9M8oIWloAY4JyyQvlM/IIWloAY4JyyQvlM34JWloAY4Jy8Qu9M8oINGjMY4JyyQu9M6IINGjMY4JyoQvlM8oINGjMY4JyyQvlM/IINGjMY4JyyQu9M6IIAFqmY4JyMwu9M6IIAFqmY4JyWwvlM8oIAFqmY4JyoQvlM8oIAFqmY4JyMwu9M6IIzGjMY4JyCwu9M8oIzGjMY4JyMwvlM/IIzGjMY4JyWwvlM8oIzGjMY4JyCwu9M8oIploAY4JyCwu9M6YJploAY4Jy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'),c=>c.charCodeAt(0));
 const faces=Uint8Array.from(atob('AAABAAIAAgADAAQABAAFAAYABgAHAAAAAAACAAQABAAGAAAACAAJAAoACgALAAwADAANAA4ADgAPAAgACAAKAAwADAAOAAgAEAARABIAEAASABMAFAAVABYAFAAWABcAGAAZABoAGAAaABsAHAAdAB4AHAAeAB8AIAAhACIAIAAiACMAJAAlACYAJAAmACcAKAApACoAKAAqACsALAAtAC4ALAAuAC8AMAAxADIAMAAyADMANAA1ADYANAA2ADcAOAA5ADoAOAA6ADsAPAA9AD4APAA+AD8AQABBAEIAQABCAEMARABFAEYARABGAEcASABJAEoASABKAEsATABNAE4ATABOAE8AUABRAFIAUABSAFMAVABVAFYAVABWAFcAWABZAFoAWABaAFsAXABdAF4AXABeAF8AYABhAGIAYABiAGMAZABlAGYAZABmAGcAaABpAGoAaABqAGsAbABtAG4AbABuAG8AcABxAHIAcgBzAHQAdAB1AHYAdgB3AHAAcAByAHQAdAB2AHAAeAB5AHoAegB7AHwAfAB9AH4AfgB/AHgAeAB6AHwAfAB+AHgAgACBAIIAgACCAIMAhACFAIYAhACGAIcAiACJAIoAiACKAIsAjACNAI4AjACOAI8AkACRAJIAkACSAJMAlACVAJYAlACWAJcAmACZAJoAmACaAJsAnACdAJ4AnACeAJ8AoAChAKIAoACiAKMApAClAKYApACmAKcAqACpAKoAqACqAKsArACtAK4ArACuAK8AsACxALIAsACyALMAtAC1ALYAtAC2ALcAuAC5ALoAuAC6ALsAvAC9AL4AvAC+AL8AwADBAMIAwADCAMMAxADFAMYAxADGAMcAyADJAMoAyADKAMsAzADNAM4AzADOAM8A0ADRANIA0ADSANMA1ADVANYA1ADWANcA2ADZANoA2ADaANsA3ADdAN4A3ADeAN8A4ADhAOIA4gDjAOQA5ADlAOYA5gDnAOAA4ADiAOQA5ADmAOAA6ADpAOoA6gDrAOwA7ADtAO4A7gDvAOgA6ADqAOwA7ADuAOgA8ADxAPIA8ADyAPMA9AD1APYA9AD2APcA+AD5APoA+AD6APsA/AD9AP4A/AD+AP8AAAEBAQIBAAECAQMBBAEFAQYBBAEGAQcBCAEJAQoBCAEKAQsBDAENAQ4BDAEOAQ8BEAERARIBEAESARMBFAEVARYBFAEWARcBGAEZARoBGAEaARsBHAEdAR4BHAEeAR8BIAEhASIBIAEiASMBJAElASYBJAEmAScBKAEpASoBKAEqASsBLAEtAS4BLAEuAS8BMAExATIBMAEyATMBNAE1ATYBNAE2ATcBOAE5AToBOAE6ATsBPAE9AT4BPAE+AT8BQAFBAUIBQAFCAUMBRAFFAUYBRAFGAUcBSAFJAUoBSAFKAUsBTAFNAU4BTAFOAU8BUAFRAVIBUgFTAVQBVAFVAVYBVgFXAVABUAFSAVQBVAFWAVABWAFZAVoBWgFbAVwBXAFdAV4BXgFfAVgBWAFaAVwBXAFeAVgBYAFhAWIBYAFiAWMBZAFlAWYBZAFmAWcBaAFpAWoBaAFqAWsBbAFtAW4BbAFuAW8BcAFxAXIBcAFyAXMBdAF1AXYBdAF2AXcBeAF5AXoBeAF6AXsBfAF9AX4BfAF+AX8BgAGBAYIBgAGCAYMBhAGFAYYBhAGGAYcBiAGJAYoBiAGKAYsBjAGNAY4BjAGOAY8BkAGRAZIBkAGSAZMBlAGVAZYBlAGWAZcBmAGZAZoBmAGaAZsBnAGdAZ4BnAGeAZ8BoAGhAaIBoAGiAaMBpAGlAaYBpAGmAacBqAGpAaoBqAGqAasBrAGtAa4BrAGuAa8BsAGxAbIBsAGyAbMBtAG1AbYBtAG2AbcBuAG5AboBuAG6AbsBvAG9Ab4BvAG+Ab8BwAHBAcIBwgHDAcQBxAHFAcYBxgHHAcABwAHCAcQBxAHGAcAByAHJAcoBygHLAcwBzAHNAc4BzgHPAcgByAHKAcwBzAHOAcgB0AHRAdIB0AHSAdMB1AHVAdYB1AHWAdcB2AHZAdoB2AHaAdsB3AHdAd4B3AHeAd8B4AHhAeIB4AHiAeMB5AHlAeYB5AHmAecB6AHpAeoB6AHqAesB7AHtAe4B7AHuAe8B8AHxAfIB8AHyAfMB9AH1AfYB9AH2AfcB+AH5AfoB+AH6AfsB/AH9Af4B/AH+Af8BAAIBAgICAAICAgMCBAIFAgYCBAIGAgcCCAIJAgoCCAIKAgsCDAINAg4CDAIOAg8CEAIRAhICEAISAhMCFAIVAhYCFAIWAhcCGAIZAhoCGAIaAhsCHAIdAh4CHAIeAh8CIAIhAiICIAIiAiMCJAIlAiYCJAImAicCKAIpAioCKAIqAisCLAItAi4CLAIuAi8CMAIxAjICMAIyAjMCNAI1AjYCNAI2AjcCOAI5AjoCOAI6AjsCPAI9Aj4CPAI+Aj8CQAJBAkICQAJCAkMCRAJFAkYCRAJGAkcCSAJJAkoCSAJKAksCTAJNAk4CTAJOAk8CUAJRAlICUgJTAlQCVAJVAlYCVgJXAlACUAJSAlQCVAJWAlACWAJZAloCWgJbAlwCXAJdAl4CXgJfAlgCWAJaAlwCXAJeAlgCYAJhAmICYAJiAmMCZAJlAmYCZAJmAmcCaAJpAmoCaAJqAmsCbAJtAm4CbAJuAm8CcAJxAnICcAJyAnMCdAJ1AnYCdAJ2AncCeAJ5AnoCeAJ6AnsCfAJ9An4CfAJ+An8CgAKBAoICgAKCAoMChAKFAoYChAKGAocCiAKJAooCiAKKAosCjAKNAo4CjAKOAo8CkAKRApICkAKSApMClAKVApYClAKWApcCmAKZApoCmAKaApsCnAKdAp4CnAKeAp8CoAKhAqICoAKiAqMCpAKlAqYCpAKmAqcCqAKpAqoCqAKqAqsCrAKtAq4CrAKuAq8CsAKxArICsAKyArMCtAK1ArYCtAK2ArcCuAK5AroCuAK6ArsCvAK9Ar4CvAK+Ar8CwALBAsICwALCAsMCxALFAsYCxALGAscCyALJAsoCyALKAssCzALNAs4CzALOAs8C0ALRAtIC0ALSAtMC1ALVAtYC1ALWAtcC2ALZAtoC2ALaAtsC3ALdAt4C3ALeAt8C4ALhAuIC4ALiAuMC5ALlAuYC5ALmAucC6ALpAuoC6ALqAusC7ALtAu4C7ALuAu8C8ALxAvIC8ALyAvMC9AL1AvYC9AL2AvcC+AL5AvoC+AL6AvsC/AL9Av4C/AL+Av8CAAMBAwIDAAMCAwMDBAMFAwYDBAMGAwcDCAMJAwoDCAMKAwsDDAMNAw4DDAMOAw8DEAMRAxIDEAMSAxMDFAMVAxYDFAMWAxcDGAMZAxoDGAMaAxsDHAMdAx4DHAMeAx8DIAMhAyIDIAMiAyMDJAMlAyYDJAMmAycDKAMgAyMDKAMjAykDIQMkAycDIQMnAyIDJQMqAyYDKwMoAykDKQMjAywDKQMsAy0DIgMnAy4DIgMuAy8DJgMqAzADKwMpAy0DIwMiAy8DIwMvAywDJwMmAzADJwMwAy4DLQMsAzEDLQMxAzIDLwMuAzMDLwMzAzQDMAMqAzUDKwMtAzIDLAMvAzQDLAM0AzEDLgMwAzUDLgM1AzMDMgMxAzYDMgM2AzcDNAMzAzgDNAM4AzkDNQMqAzoDKwMyAzcDMQM0AzkDMQM5AzYDMwM1AzoDMwM6AzgDOQM4AzsDOQM7AzwDOgMqAz0DKwM3Az4DNgM5AzwDNgM8Az8DOAM6Az0DOAM9AzsDNwM2Az8DNwM/Az4DPQMqA0ADKwM+A0EDPwM8A0IDPwNCA0MDOwM9A0ADOwNAA0QDPgM/A0MDPgNDA0EDPAM7A0QDPANEA0IDKwNBA0UDQwNCA0YDQwNGA0cDRANAA0gDRANIA0kDQQNDA0cDQQNHA0UDQgNEA0kDQgNJA0YDQAMqA0gDKwNFA0oDRwNGA0sDRwNLA0wDSQNIA00DSQNNA04DRQNHA0wDRQNMA0oDRgNJA04DRgNOA0sDSAMqA00DKwNKA08DTANLA1ADTANQA1EDTgNNA1IDTgNSA1MDSgNMA1EDSgNRA08DSwNOA1MDSwNTA1ADTQMqA1IDUQNQA1QDUQNUA1UDUwNSA1YDUwNWA1cDTwNRA1UDTwNVA1gDUANTA1cDUANXA1QDUgMqA1YDKwNPA1gDVwNWA1kDVwNZA1oDWANVA1sDWANbA1wDVANXA1oDVANaA10DVgMqA1kDKwNYA1wDVQNUA10DVQNdA1sDXANbAyADXAMgAygDXQNaAyQDXQMkAyEDWQMqAyUDKwNcAygDWwNdAyEDWwMhAyADWgNZAyUDWgMlAyQDXgNfA2ADXgNgA2EDYgNjA2QDZQNiA2QDZANeA2EDZANhA2UDZgNnA2gDZgNoA2kDagNrA2wDbQNqA2wDbANmA2kDaQNtA2wDbgNvA3ADbgNwA3EDcgNzA3QDcgN0A3UDdgN3A3gDdwN5A3gDegN7A3wDegN8A30DfgN/A4ADfgOAA4EDggODA4QDggOEA4UDhgOHA4gDhwOJA4gDigOLA4wDigOMA40DjgOPA5ADjgOQA5EDkgOTA5QDkgOUA5UDlgOXA5gDlgOYA5kDmgObA5wDmgOcA50DngOfA6ADngOgA6EDogOjA6QDogOkA6UDpgOnA6gDpgOoA6kDqgOrA6wDqgOsA60DrgOvA7ADrgOwA7EDsgOzA7QDsgO0A7UDtgO3A7gDtwO5A7gDugO7A7wDugO8A70DvgO/A8ADvgPAA8EDwgPDA8QDwgPEA8UDxgPHA8gDxwPJA8gDygPLA8wDygPMA80DzgPPA9ADzgPQA9ED0gPTA9QD1QPSA9QD1APOA9ED1APRA9UD1gPXA9gD1gPYA9kD2gPbA9wD3QPaA9wD3APWA9kD2QPdA9wD3gPfA+AD3gPgA+ED4gPjA+QD4gPkA+UD5gPnA+gD5wPpA+gD6gPrA+wD6gPsA+0D7gPvA/AD7gPwA/ED8gPzA/QD8gP0A/UD9gP3A/gD9wP5A/gD+gP7A/wD+gP8A/0D/gP/AwAE/gMABAEEAgQDBAQEAgQEBAUEBgQHBAgEBgQIBAkECgQLBAwECgQMBA0EDgQPBBAEDgQQBBEEEgQTBBQEEgQUBBUEFgQXBBgEFgQYBBkEGgQbBBwEGgQcBB0EHgQfBCAEHgQgBCEEIgQjBCQEIgQkBCUEJgQnBCgEJwQpBCgEKgQrBCwEKgQsBC0ELgQvBDAELgQwBDEEMgQzBDQEMgQ0BDUENgQ3BDgENwQ5BDgEOgQ7BDwEOgQ8BD0EPgQ/BEAEPgRABEEEQgRDBEQERQRCBEQERAQ+BEEERARBBEUERgRHBEgERgRIBEkESgRLBEwETQRKBEwETARGBEkESQRNBEwETgRPBFAETgRQBFEEUgRTBFQEUgRUBFUEVgRXBFgEVwRZBFgEWgRbBFwEWgRcBF0EXgRfBGAEXgRgBGEEYgRjBGQEYgRkBGUEZgRnBGgEZwRpBGgEagRrBGwEagRsBG0EbgRvBHAEbgRwBHEEcgRzBHQEcgR0BHUEdgR3BHgEdgR4BHkEegR7BHwEegR8BH0EfgR/BIAEfgSABIEEggSDBIQEggSEBIUEhgSHBIgEhgSIBIkEigSLBIwEigSMBI0EjgSPBJAEjgSQBJEEkgSTBJQEkgSUBJUElgSXBJgElwSZBJgEmgSbBJwEmgScBJ0EngSfBKAEngSgBKEEogSjBKQEogSkBKUEpgSnBKgEpwSpBKgEqgSrBKwEqgSsBK0ErgSvBLAEsASxBLIEsgSzBLQEtAS1BK4ErgSwBLIEsgS0BK4EtgS3BLgEuAS5BLoEugS7BLwEvAS9BLYEtgS4BLoEugS8BLYEvgS/BMAEvgTABMEEwgTDBMQEwgTEBMUExgTHBMgExgTIBMkEygTLBMwEygTMBM0EzgTPBNAEzgTQBNEE0gTTBNQE0gTUBNUE1gTXBNgE1gTYBNkE2gTbBNwE2gTcBN0E3gTfBOAE3gTgBOEE4gTjBOQE4gTkBOUE5gTnBOgE5gToBOkE6gTrBOwE6gTsBO0E7gTvBPAE7gTwBPEE8gTzBPQE8gT0BPUE9gT3BPgE9gT4BPkE+gT7BPwE+gT8BP0E/gT/BAAF/gQABQEFAgUDBQQFAgUEBQUFBgUHBQgFBgUIBQkFCgULBQwFCgUMBQ0FDgUPBRAFDgUQBREFEgUTBRQFEgUUBRUFFgUXBRgFFgUYBRkFGgUbBRwFGgUcBR0FHgUfBSAFIAUhBSIFIgUjBSQFJAUlBR4FHgUgBSIFIgUkBR4FJgUnBSgFKAUpBSoFKgUrBSwFLAUtBSYFJgUoBSoFKgUsBSYFLgUvBTAFLgUwBTEFMgUzBTQFMgU0BTUFNgU3BTgFNgU4BTkFOgU7BTwFOgU8BT0FPgU/BUAFPgVABUEFQgVDBUQFQgVEBUUFRgVHBUgFRgVIBUkFSgVLBUwFSgVMBU0FTgVPBVAFTgVQBVEFUgVTBVQFUgVUBVUFVgVXBVgFVgVYBVkFWgVbBVwFWgVcBV0FXgVfBWAFXgVgBWEFYgVjBWQFYgVkBWUFZgVnBWgFZgVoBWkFagVrBWwFagVsBW0FbgVvBXAFbgVwBXEFcgVzBXQFcgV0BXUFdgV3BXgFdgV4BXkFegV7BXwFegV8BX0FfgV/BYAFfgWABYEFggWDBYQFggWEBYUFhgWHBYgFhgWIBYkFigWLBYwFigWMBY0FjgWPBZAFjgWQBZEFkQWQBZIFkQWSBZMFkwWSBZQFkwWUBZUFlQWUBZYFlQWWBZcFmAWZBZoFmgWbBZwFnAWdBZgFmgWcBZgFlwWWBZ4FlwWeBZ8FnwWeBY8FnwWPBY4FoAWhBaIFogWjBaQFpAWlBaAFogWkBaAFpgWnBagFqAWpBaoFqgWrBawFrAWtBaYFpgWoBaoFqgWsBaYFrgWvBbAFsAWxBbIFsgWzBbQFtAW1Ba4FrgWwBbIFsgW0Ba4FtgW3BbgFtgW4BbkFugW7BbwFugW8Bb0FvgW/BcAFvgXABcEFwgXDBcQFwgXEBcUFxgXHBcgFxgXIBckFygXLBcwFygXMBc0FzgXPBdAFzgXQBdEF0gXTBdQF0gXUBdUF1gXXBdgF1gXYBdkF2gXbBdwF2gXcBd0F3gXfBeAF3gXgBeEF4gXjBeQF4gXkBeUF5gXnBegF5gXoBekF6gXrBewF6gXsBe0F7gXvBfAF7gXwBfEF8gXzBfQF8gX0BfUF9gX3BfgF9gX4BfkF+gX7BfwF+gX8Bf0F/gX/BQAG/gUABgEGAgYDBgQGAgYEBgUGBgYHBggGBgYIBgkGCgYLBgwGCgYMBg0GDgYPBhAGDgYQBhEGEgYTBhQGEgYUBhUGFgYXBhgGFgYYBhkGGgYbBhwGHQYaBhwGHAYWBhkGHAYZBh0GHgYfBiAGHgYgBiEGIgYjBiQGJQYiBiQGJAYeBiEGIQYlBiQGJgYnBigGJgYoBikGKgYrBiwGKgYsBi0GLgYvBjAGLwYxBjAGMgYzBjQGMgY0BjUGNgY3BjgGNgY4BjkGOgY7BjwGOgY8Bj0GPgY/BkAGPwZBBkAGQgZDBkQGQgZEBkUGRgZHBkgGRgZIBkkGSgZLBkwGSgZMBk0GTgZPBlAGTgZQBlEGUgZTBlQGUgZUBlUGVgZXBlgGVgZYBlkGWgZbBlwGWgZcBl0GXgZfBmAGXgZgBmEGYgZjBmQGYgZkBmUGZgZnBmgGZgZoBmkGagZrBmwGagZsBm0GbgZvBnAGbwZxBnAGcgZzBnQGcgZ0BnUGdgZ3BngGdgZ4BnkGegZ7BnwGegZ8Bn0GfgZ/BoAGfwaBBoAGggaDBoQGggaEBoUGhgaHBogGiAaJBooGigaLBowGjAaNBoYGhgaIBooGigaMBoYGjgaPBpAGkAaRBpIGkgaTBpQGlAaVBo4GjgaQBpIGkgaUBo4GlgaXBpgGlgaYBpkGmgabBpwGmgacBp0GngafBqAGngagBqEGogajBqQGogakBqUGpganBqgGpgaoBqkGqgarBqwGqgasBq0GrgavBrAGrgawBrEGsgazBrQGsga0BrUGtga3BrgGtga4BrkGuga7BrwGuga8Br0Gvga/BsAGvgbABsEGwgbDBsQGwgbEBsUGxgbHBsgGxgbIBskGygbLBswGygbMBs0GzgbPBtAGzgbQBtEG0gbTBtQG0gbUBtUG1gbXBtgG1gbYBtkG2gbbBtwG2gbcBt0G3gbfBuAG3gbgBuEG4gbjBuQG4gbkBuUG5gbnBugG5gboBukG6gbrBuwG6gbsBu0G7gbvBvAG7gbwBvEG8gbzBvQG8gb0BvUG9gb3BvgG+Ab5BvoG+gb7BvwG/Ab9BvYG9gb4BvoG+gb8BvYG/gb/BgAHAAcBBwIHAgcDBwQHBAcFB/4G/gYABwIHAgcEB/4GBgcHBwgHBgcIBwkHCgcLBwwHCgcMBw0HDgcPBxAHDgcQBxEHEgcTBxQHEgcUBxUHFgcXBxgHFgcYBxkHGgcbBxwHGgccBx0HHgcfByAHHgcgByEHIgcjByQHIgckByUHJgcnBygHJgcoBykHKgcrBywHKgcsBy0HLgcvBzAHLgcwBzEHMgczBzQHMgc0BzUHNgc3BzgHNgc4BzkHOgc7BzwHOgc8Bz0HPgc/B0AHPgdAB0EHQgdDB0QHQgdEB0UHRgdHB0gHRgdIB0kHSgdLB0wHSgdMB00HTgdPB1AHTgdQB1EHUgdTB1QHUgdUB1UHVgdXB1gHVgdYB1kHWgdbB1wHWgdcB10HXgdfB2AHXgdgB2EHYgdjB2QHYgdkB2UHZgdnB2gHZgdoB2kHaQdoB2oHaQdqB2sHawdqB2wHawdsB20HbQdsB24HbQduB28HcAdxB3IHcgdzB3QHdAd1B3AHcgd0B3AHbwduB3YHbwd2B3cHdwd2B2cHdwdnB2YHeAd5B3oHegd7B3wHfAd9B3gHegd8B3gHfgd/B4AHfgeAB4EHgQeAB4IHgQeCB4MHgweCB4QHgweEB4UHhQeEB4YHhQeGB4cHiAeJB4oHigeLB4wHjAeNB4gHigeMB4gHhweGB44HhweOB48HjweOB38Hjwd/B34HkAeRB5IHkgeTB5QHlAeVB5AHkgeUB5AHlgeXB5gHlgeYB5kHmQeYB5oHmQeaB5sHmweaB5wHmwecB50HnQecB54HnQeeB58HoAehB6IHogejB6QHpAelB6AHogekB6AHnweeB6YHnwemB6cHpwemB5cHpweXB5YHqAepB6oHqgerB6wHrAetB6gHqgesB6gHrgevB7AHrgewB7EHsQewB7IHsQeyB7MHsweyB7QHswe0B7UHtQe0B7YHtQe2B7cHuAe5B7oHuge7B7wHvAe9B7gHuge8B7gHtwe2B74Htwe+B78Hvwe+B68HvwevB64HwAfBB8IHwgfDB8QHxAfFB8AHwgfEB8AHxgfHB8gHxgfIB8kHyQfIB8oHyQfKB8sHywfKB8wHywfMB80HzQfMB84HzQfOB88H0AfRB9IH0gfTB9QH1AfVB9AH0gfUB9AHzwfOB9YHzwfWB9cH1wfWB8cH1wfHB8YH2AfZB9oH2gfbB9wH3AfdB9gH2gfcB9gH3gffB+AH3gfgB+EH4QfgB+IH4QfiB+MH4wfiB+QH4wfkB+UH5QfkB+YH5QfmB+cH6AfpB+oH6gfrB+wH7AftB+gH6gfsB+gH5wfmB+4H5wfuB+8H7wfuB98H7wffB94H8AfxB/IH8gfzB/QH9Af1B/AH8gf0B/AH9gf3B/gH9gf4B/kH+Qf4B/oH+Qf6B/sH+wf6B/wH+wf8B/0H/Qf8B/4H/Qf+B/8HAAgBCAIIAggDCAQIBAgFCAAIAggECAAI/wf+BwYI/wcGCAcIBwgGCPcHBwj3B/YHCAgJCAoICggLCAwIDAgNCAgICggMCAgIDggPCBAIDggQCBEIEQgQCBIIEQgSCBMIEwgSCBQIEwgUCBUIFQgUCBYIFQgWCBcIGAgZCBoIGggbCBwIHAgdCBgIGggcCBgIFwgWCB4IFwgeCB8IHwgeCA8IHwgPCA4IIAghCCIIIggjCCQIJAglCCAIIggkCCAIJggnCCgIJggoCCkIKQgoCCoIKQgqCCsIKwgqCCwIKwgsCC0ILQgsCC4ILQguCC8IMAgxCDIIMggzCDQINAg1CDAIMgg0CDAILwguCDYILwg2CDcINwg2CCcINwgnCCYIOAg5CDoIOgg7CDwIPAg9CDgIOgg8CDgIPgg/CEAIPghACEEIQQhACEIIQQhCCEMIQwhCCEQIQwhECEUIRQhECEYIRQhGCEcISAhJCEoISghLCEwITAhNCEgISghMCEgIRwhGCE4IRwhOCE8ITwhOCD8ITwg/CD4IUAhRCFIIUghTCFQIVAhVCFAIUghUCFAIVghXCFgIVghYCFkIWQhYCFoIWQhaCFsIWwhaCFwIWwhcCF0IXQhcCF4IXQheCF8IYAhhCGIIYghjCGQIZAhlCGAIYghkCGAIXwheCGYIXwhmCGcIZwhmCFcIZwhXCFYIaAhpCGoIaghrCGwIbAhtCGgIaghsCGgIbghvCHAIbghwCHEIcQhwCHIIcQhyCHMIcwhyCHQIcwh0CHUIdQh0CHYIdQh2CHcIeAh5CHoIegh7CHwIfAh9CHgIegh8CHgIdwh2CH4Idwh+CH8Ifwh+CG8IfwhvCG4IgAiBCIIIggiDCIQIhAiFCIAIggiECIAIhgiHCIgIiAiJCIoIigiLCIwIjAiNCIYIhgiICIoIigiMCIYIjgiPCJAIkAiRCJIIkgiTCJQIlAiVCI4IjgiQCJIIkgiUCI4IlgiXCJgIlgiYCJkImgibCJwImgicCJ0IngifCKAIngigCKEIogijCKQIogikCKUIpginCKgIpgioCKkIqgirCKwIqgisCK0IrgivCLAIrgiwCLEIsgizCLQIsgi0CLUItgi3CLgItgi4CLkIugi7CLwIugi8CL0Ivgi/CMAIvgjACMEIwgjDCMQIwgjECMUIxgjHCMgIxgjICMkIygjLCMwIygjMCM0IzgjPCNAIzgjQCNEI0gjTCNQI0gjUCNUI1gjXCNgI1gjYCNkI2gjbCNwI2gjcCN0I3gjfCOAI3gjgCOEI4gjjCOQI4gjkCOUI5gjnCOgI5gjoCOkI6gjrCOwI6gjsCO0I7gjvCPAI7gjwCPEI8gjzCPQI8gj0CPUI9gj3CPgI+Aj5CPoI+gj7CPwI/Aj9CPYI9gj4CPoI+gj8CPYI/gj/CAAJAAkBCQIJAgkDCQQJBAkFCf4I/ggACQIJAgkECf4IBgkHCQgJBgkICQkJCgkLCQwJCgkMCQ0JDgkPCRAJDgkQCREJEgkTCRQJEgkUCRUJFgkXCRgJFgkYCRkJGgkbCRwJGgkcCR0JHgkfCSAJHgkgCSEJIgkjCSQJIgkkCSUJJgknCSgJJgkoCSkJKgkrCSwJKgksCS0JLgkvCTAJLgkwCTEJMgkzCTQJMgk0CTUJNgk3CTgJNgk4CTkJOgk7CTwJOgk8CT0JPgk/CUAJPglACUEJQglDCUQJQglECUUJRglHCUgJRglICUkJSglLCUwJSglMCU0JTglPCVAJTglQCVEJUglTCVQJUglUCVUJVglXCVgJVglYCVkJWglbCVwJWglcCV0JXglfCWAJXglgCWEJYgljCWQJYglkCWUJZglnCWgJaAlpCWoJaglrCWwJbAltCWYJZgloCWoJaglsCWYJbglvCXAJcAlxCXIJcglzCXQJdAl1CW4JbglwCXIJcgl0CW4Jdgl3CXgJdgl4CXkJegl7CXwJegl8CX0Jfgl/CYAJfgmACYEJggmDCYQJggmECYUJhgmHCYgJhgmICYkJigmLCYwJigmMCY0JjgmPCZAJjgmQCZEJkgmTCZQJkgmUCZUJlgmXCZgJlgmYCZkJmgmbCZwJmgmcCZ0JngmfCaAJngmgCaEJogmjCaQJogmkCaUJpgmnCagJpgmoCakJqgmrCawJqgmsCa0JrgmvCbAJrgmwCbEJsgmzCbQJsgm0CbUJtgm3CbgJtgm4CbkJugm7CbwJugm8Cb0Jvgm/CcAJvgnACcEJwgnDCcQJwgnECcUJxgnHCcgJxgnICckJygnLCcwJygnMCc0JzgnPCdAJzgnQCdEJ0gnTCdQJ0gnUCdUJ1gnXCdgJ1gnYCdkJ2gnbCdwJ3QnaCdwJ3AnWCdkJ2QndCdwJ3gnfCeAJ3gngCeEJ4gnjCeQJ5QniCeQJ5AneCeEJ5AnhCeUJ5gnnCegJ5wnpCegJ6gnrCewJ6gnsCe0J7gnvCfAJ7gnwCfEJ8gnzCfQJ8gn0CfUJ9gn3CfgJ9wn5CfgJ+gn7CfwJ+gn8Cf0J/gn/CQAK/gkACgEKAgoDCgQKAgoECgUKBgoHCggKBgoICgkKCgoLCgwKCgoMCg0KDgoPChAKDgoQChEKEgoTChQKEgoUChUKFgoXChgKFgoYChkKGgobChwKGgocCh0KHgofCiAKHgogCiEKIgojCiQKIgokCiUKJgonCigKJwopCigKKgorCiwKKgosCi0KLgovCjAKLgowCjEKMgozCjQKMgo0CjUKNgo3CjgKNwo5CjgKOgo7CjwKOgo8Cj0KPgo/CkAKPgpACkEKQgpDCkQKQgpECkUKRgpHCkgKSApJCkoKSgpLCkwKTApNCkYKRgpICkoKSgpMCkYKTgpPClAKUApRClIKUgpTClQKVApVCk4KTgpQClIKUgpUCk4KVgpXClgKVgpYClkKWgpbClwKWgpcCl0KXgpfCmAKXgpgCmEKYgpjCmQKYgpkCmUKZgpnCmgKZgpoCmkKagprCmwKagpsCm0KbgpvCnAKbgpwCnEKcgpzCnQKcgp0CnUKdgp3CngKdgp4CnkKegp7CnwKegp8Cn0Kfgp/CoAKfgqACoEKggqDCoQKggqECoUKhgqHCogKhgqICokKigqLCowKigqMCo0KjgqPCpAKjgqQCpEKkgqTCpQKkgqUCpUKlgqXCpgKlgqYCpkKmgqbCpwKmgqcCp0KngqfCqAKngqgCqEKogqjCqQKogqkCqUKpgqnCqgKpgqoCqkKqgqrCqwKqgqsCq0KrgqvCrAKrgqwCrEKsgqzCrQKsgq0CrUKtgq3CrgKtgq4CrkKugq7CrwKvQq6CrwKvAq2CrkKuQq9CrwKvgq/CsAKvgrACsEKwgrDCsQKxQrCCsQKxAq+CsEKxArBCsUKxgrHCsgKxwrJCsgKygrLCswKygrMCs0KzgrPCtAKzgrQCtEK0grTCtQK0grUCtUK1grXCtgK1wrZCtgK2grbCtwK2grcCt0K3grfCuAK3grgCuEK4grjCuQK4grkCuUK5grnCugK5groCukK6grrCuwK6grsCu0K7grvCvAK7grwCvEK8grzCvQK8gr0CvUK9gr3CvgK9gr4CvkK+gr7CvwK+gr8Cv0K/gr/CgAL/goACwELAgsDCwQLAgsECwULBgsHCwgLBwsJCwgLCgsLCwwLCgsMCw0LDgsPCxALDgsQCxELEgsTCxQLEgsUCxULFgsXCxgLFwsZCxgLGgsbCxwLGgscCx0LHgsfCyALHgsgCyELIgsjCyQLIgskCyUL'),c=>c.charCodeAt(0));
 const count=vertices.length/12,view=new DataView(vertices.buffer);
 const xyz=new Float32Array(count*3),normal=new Float32Array(count*3),colors=new Float32Array(count*3);
 const uv=new Float32Array(count*2),tint=new T.Color();
 for(let i=0;i<count;i++){
  const at=i*12;
  for(let j=0;j<3;j++){xyz[3*i+j]=view.getInt16(at+2*j,true)/10000;normal[3*i+j]=view.getInt8(at+6+j)/127;}
  tint.setRGB(vertices[at+9]/255,vertices[at+10]/255,vertices[at+11]/255,T.SRGBColorSpace).toArray(colors,3*i);
  uv[2*i]=xyz[3*i]+.5;uv[2*i+1]=xyz[3*i+1]/1.65;
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.BufferAttribute(xyz,3));geo.setAttribute('normal',new T.BufferAttribute(normal,3));
 geo.setAttribute('color',new T.BufferAttribute(colors,3));geo.setAttribute('uv',new T.BufferAttribute(uv,2));
 geo.setIndex(new T.BufferAttribute(new Uint16Array(faces.buffer),1));
 const m=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,metalness:.16,roughness:.64}));
 m.name='Valley enamel postbox';m.position.set(x,base,z);m.castShadow=m.receiveShadow=true;depot.add(m);
 return m;
}

// Roadside sorting office. Its porch faces the rider on the approach.
function buildDepot(){
 const depot=new T.Group();
 function block(mat,x,y,z,w,h,d){
  const m=new T.Mesh(box,typeof mat==='string'?material(mat):mat);m.position.set(x,y,z);m.scale.set(w,h,d);depot.add(m);return m;
 }
 function beam(a,b,r){
  const m=diagonal(depot,a,b,timber,r);m.material=stationOak;return m;
 }
 function tile(x,y,z,w,h,d,pitch){const m=block(tiledRoof,x,y,z,w,h,d);m.rotation.x=pitch;return m;}
 // A raised stone threshold meets the sloped grass at every repeat.
 block(stoneWall,0,-.12,0,5.9,1.05,3.94);
 block('#b9a784',0,.40,.1,5.95,.15,4.14);
 block('#afa185',-.52,.18,2.35,3.65,.36,.5);
 block(stationLime,0,2.02,-.71,5.46,3.18,2.11);
 const gable=new T.Shape();gable.moveTo(-1.13,0);gable.lineTo(1.13,0);gable.lineTo(0,1.11);gable.closePath();
 const face=new T.ExtrudeGeometry(gable,{depth:5.46,bevelEnabled:false});
 const end=new T.Mesh(face,stationLime);end.rotation.y=Math.PI/2;end.position.set(-2.73,3.59,-.71);depot.add(end);
 for(const side of [-1,1])tile(0,4.11,-.71+side*.72,6.02,.19,1.94,side*.71);
 tile(0,3.24,1.47,6.31,.18,3.04,.24);
 for(const x of [-2.63,2.63]){
  block(stationOak,x,1.74,2.00,.19,2.71,.19);
  block('#ae9d7d',x,.65,2.00,.32,.46,.33);
  beam([x,2.45,2.00],[x,3.25,1.27],.135);
  beam([x,2.47,2.00],[x*.72,3.00,2.00],.14);
 }
 block(stationOak,0,3.00,2.16,6.20,.22,.22);
 block(stationOak,0,3.62,.35,5.55,.20,.18);
 for(const x of [-2.67,-1.15,.58,2.67])block(stationOak,x,2.0,.37,.13,3.14,.14);
 block('#396356',-.40,1.52,.40,1.32,2.15,.13);
 for(let k=0;k<4;k++)block('#4f7665',-.89+k*.31,1.52,.48,.275,2.00,.02);
 block('#d7b87a',.07,1.48,.52,.077,.09,.065);
 // Decorative brass Alpine post-horn emblem mounted on the upper timber door panel!
 part(depot,new T.TorusGeometry(.16,.024,6,14),'#c8a052',-.40,1.72,.545,1,1,1);
 block('#c8a052',-.40,1.56,.545,.26,.042,.032);
 const wx=1.67;block('#775c47',wx,2.15,.43,1.57,1.28,.16);
 block('#658384',wx,2.15,.53,1.35,1.09,.035);
 // Soft ivory lace curtain folds inside the shuttered depot window!
 for(const sd of [-1,1])block('#ede1c2',wx+sd*.46,2.17,.545,.34,1.02,.022);
 for(const x of [wx-.7,wx,wx+.7])block(stationOak,x,2.15,.56,.057,1.18,.068);
 block(stationOak,wx,2.16,.57,1.48,.065,.08);
 block(stationOak,wx,1.53,.58,1.73,.12,.31);
 // Hinged shutters, inset door panels and joints remain readable beneath the porch.
 for(const side of [-1,1]){
  const shutter=new T.Group();shutter.position.set(wx+side*.78,2.15,.51);shutter.rotation.y=side*.77;
  depot.add(shutter);
  function shutterPart(color,x,y,z,w,h,d){
   const m=new T.Mesh(box,material(color));m.position.set(x,y,z);m.scale.set(w,h,d);shutter.add(m);
  }
  shutterPart('#365d51',side*.28,0,0,.54,1.16,.065);
  for(let j=0;j<7;j++)shutterPart('#547c63',side*.28,-.44+j*.143,.054,.45,.092,.048);
  for(const y of [-.41,.41])shutterPart('#494d41',side*.19,y,.084,.36,.052,.030);
 }
 for(const y of [.84,1.69]){
  block('#254e46',-.40,y,.503,1.04,.61,.038);
  for(const side of [-1,1])block('#6c8d70',-.40+side*.525,y,.532,.042,.64,.032);
  block('#658365',-.40,y+.32,.53,1.10,.052,.035);
 }
 // Projecting rafter tails and slatted porch ceiling cast shadows across the lime.
 for(let j=0;j<10;j++){
  const x=-2.70+j*.60;
  beam([x,3.48,.15],[x,2.92,2.55],.093);
 }
 for(const y of [.93,1.25,1.57,1.89,2.21,2.53,2.85,3.17])
  block('#c7b28d',-2.73,y,-.69,.095,.10,2.10);
 // Geraniums and a porch lantern sit forward of the lime wall, throwing small contact shadows.
 block(stationOak,1.65,1.46,.77,1.56,.28,.42);
 for(let j=0;j<20;j++){
  const x=1.00+hash(j*31)*1.36,y=1.60+hash(j*19)*.25,z=.71+hash(j*7)*.28;
  part(depot,round,'#62783e',x,y,z,.12,.14,.10);
  if(j%3)part(depot,round,j%2?'#ba473b':'#ce6543',x,y+.12,z+.025,.091,.084,.080);
 }
 const lampGlass=material('#d5ac6b');lampGlass.emissive.set('#8c552b');lampGlass.emissiveIntensity=.34;
 block('#4c5146',.85,2.64,2.08,.043,.40,.043);
 part(depot,new T.ConeGeometry(.24,.20,6),'#474e48',.85,2.46,2.08,1,1,1);
 part(depot,new T.CylinderGeometry(.161,.117,.33,6),'#d5ac6b',.85,2.21,2.08,1,1,1);
 block('#655442',.85,2.02,2.08,.28,.055,.25);
 // Sorting bench and tied parcels. Bindings wrap the top and street-facing sides.
 for(const x of [.53,2.03])block(stationOak,x,.66,.96,.12,.55,.41);
 for(const z of [.82,1.04])block(stationOak,1.29,.98,z,1.92,.10,.17);
 function parcel(x,base,z,w,h,d){
  block('#b89566',x,base+h/2,z,w,h,d);
  block('#e8d6b2',x,base+h/2,z,.033,h+.008,d+.016);
  block('#dcc9a4',x,base+h+.008,z,w+.01,.012,.032);
 }
 parcel(-2.02,.48,1.56,.82,.51,.58);parcel(-1.96,.99,1.54,.66,.36,.50);parcel(-1.40,.48,1.78,.47,.33,.43);
 // Plump tied canvas alpine mail sack & stacked birch firewood logs nestled cleanly beneath the sorting bench!
 part(depot,new T.SphereGeometry(.26,12,10),'#cbb58c',-1.38,.73,1.24,1.05,1.28,.95);
 part(depot,cyl,'#9b4434',-1.38,1.04,1.24,.10,.07,.10);
 for(let lg=0;lg<6;lg++){
  const row=Math.floor(lg/3),colI=lg%3;
  const logM=part(depot,cyl,'#7e5b3e',.88+colI*.28,.58+row*.15,.94,.075,.52,.075);
  logM.rotation.x=Math.PI/2;
 }
 // Carved oak left porch balustrade rail framing the parcel corner
 block(stationOak,-1.96,1.16,2.00,1.34,.085,.095);
 for(let b=0;b<4;b++)block(stationOak,-2.45+b*.31,.82,2.00,.065,.62,.065);
 // Front lintel enamel fascia nameplate ("风邮驿站") hung cleanly right beneath the porch eave so approaching riders read it clearly!
 const fasciaTex=brushTexture(256,64,(g,w,h)=>{
  g.fillStyle='#2a5250';g.fillRect(0,0,w,h);
  g.strokeStyle='#e2c788';g.lineWidth=4;g.strokeRect(5,5,w-10,h-10);
  g.fillStyle='#f5e6bf';g.font='bold 30px Georgia,"SimSun",serif';g.textAlign='center';g.textBaseline='middle';
  g.fillText('风 邮 驿 站',w/2,h/2+2);
 });
 block(stationOak,0,2.74,2.14,1.98,.44,.06);
 const fasciaSign=new T.Mesh(new T.PlaneGeometry(1.88,.38),new T.MeshStandardMaterial({map:fasciaTex,roughness:.58}));
 fasciaSign.position.set(0,2.74,2.176);depot.add(fasciaSign);
 // The enamel box, letter slot, and enamel sign read at different distances.
 const signMap=brushTexture(256,192,(g,w,h)=>{
  g.fillStyle='#ecd6a5';g.fillRect(0,0,w,h);g.strokeStyle='#754b38';g.lineWidth=7;g.strokeRect(7,7,w-14,h-14);
  g.strokeStyle='#9c4737';g.lineWidth=8;g.lineJoin='round';g.strokeRect(50,46,156,98);
  g.beginPath();g.moveTo(51,47);g.lineTo(128,107);g.lineTo(205,47);g.stroke();
 });
 block(stationOak,-2.16,2.92,2.46,.10,.12,.90);
 for(const x of [-2.56,-1.76])block('#595343',x,2.62,2.72,.037,.42,.04);
 block(stationOak,-2.16,2.30,2.72,1.30,.84,.10);
 const sign=new T.Mesh(new T.PlaneGeometry(1.22,.78),new T.MeshStandardMaterial({map:signMap,roughness:.80}));sign.position.set(-2.16,2.30,2.778);depot.add(sign);
 // Stepped chimney with twin terracotta pots, wrought-iron weathervane & curved ridge tiles!
 block(stoneWall,1.88,4.19,-.85,.61,2.42,.57);
 block('#b89b79',1.88,5.40,-.85,.75,.18,.70);
 for(const cx of [1.73,2.03])part(depot,cyl,'#b25b42',cx,5.68,-.85,.10,.42,.10);
 part(depot,cyl,'#464e4d',-2.25,5.22,-.71,.035,1.05,.035);
 block('#c8a052',-2.25,5.62,-.71,.62,.055,.035);
 part(depot,new T.ConeGeometry(.085,.22,6),'#c8a052',-1.92,5.62,-.71,1,1,1).rotation.z=-Math.PI/2;
 for(let j=0;j<13;j++){const cap=part(depot,cyl,'#a6694e',-2.82+j*.47,4.7,-.71,.13,.47,.13);cap.rotation.z=Math.PI/2;}
 // Merge fixed pieces by material so porch detailing does not multiply draw calls on a phone.
 const batches=new Map();
 depot.updateMatrixWorld(true);
 const fixed=[];depot.traverse(m=>{if(m.isMesh)fixed.push(m);});
 for(const m of fixed){
  m.updateMatrix();const geo=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();geo.applyMatrix4(new T.Matrix4().multiplyMatrices(depot.matrixWorld.clone().invert(),m.matrixWorld));
  if(!batches.has(m.material))batches.set(m.material,{position:[],normal:[],uv:[]});
  const buffer=batches.get(m.material);for(const key of Object.keys(buffer))for(const v of geo.attributes[key].array)buffer[key].push(v);
  geo.dispose();
 }
 depot.clear();
 for(const [mat,buffer] of batches){
  const geo=new T.BufferGeometry();
  for(const [key,arr] of Object.entries(buffer))geo.setAttribute(key,new T.Float32BufferAttribute(arr,key==='uv'?2:3));
  const m=new T.Mesh(geo,mat);m.castShadow=m.receiveShadow=true;depot.add(m);
 }
 appendPostbox(depot,2.31,.48,1.62);
 return depot;
}


// Local architecture uses the side facing the lane for its entrance and roof details.
strip.remove(trunks,trees,tops,boughs);
// Poly Haven, Mossy Stone Wall by Amal Kumar (CC0). Bundled for offline play.
const stoneLoader=new T.TextureLoader();
const [bridgeAlbedo,stoneNormal,stoneRough]=await Promise.all([
 './assets/bridge-Diffuse.webp','./assets/bridge-nor_gl.webp','./assets/bridge-Rough.webp'
].map(async encoded=>{
 const map=await loadImgTex(encoded);
 map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=Math.min(8,R.capabilities.getMaxAnisotropy());
 map.repeat.set(.24,.24);return map;
}));
bridgeAlbedo.colorSpace=T.SRGBColorSpace;
// Master Photogrammetry Rock Shader for roadside boulders, hillside crags & dry-stone field walls:
// Real Poly Haven CC0 cliff_side normal + curvature convex edge wear + 3-world top moss cap + ground contact dirt AO!
const rockAlb=cliffDiff.clone(),rockNor=cliffNor.clone(),rockRough=stoneRough.clone();
rockAlb.repeat.set(1.35,1.35);rockAlb.needsUpdate=true;
rockNor.repeat.set(1.45,1.45);rockNor.needsUpdate=true;
rockRough.repeat.set(1.8,1.8);rockRough.needsUpdate=true;
Object.assign(stones.material,{color:new T.Color('#d2d6d0'),map:rockAlb,normalMap:rockNor,normalScale:new T.Vector2(1.28,1.28),roughnessMap:rockRough,roughness:.92});
stones.material.onBeforeCompile=shader=>{
 shader.uniforms.chapterMix=mountainU.mChapter;
 shader.uniforms.rockWet=buildingRain;
 shader.vertexShader='varying vec3 rkP;varying vec3 rkN;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n rkP=position;rkN=normalize(normal);');
 shader.fragmentShader='uniform vec3 chapterMix;uniform float rockWet;varying vec3 rkP;varying vec3 rkN;\n'+shader.fragmentShader
  .replace('#include <color_fragment>',`#include <color_fragment>
   // Neutralize warm cliff scan into crisp natural granite, then tint per biome!
   float rkL=dot(diffuseColor.rgb,vec3(.30,.59,.11));
   vec3 gran=mix(diffuseColor.rgb,vec3(rkL)*vec3(.92,.96,.98),.68);
   if(chapterMix.y>.005)gran=mix(gran,vec3(rkL)*vec3(.88,.84,.78),chapterMix.y*.72);
   if(chapterMix.z>.005)gran=mix(gran,vec3(rkL)*vec3(.36,.42,.48),chapterMix.z*.92);
   // Real-time screen-space normal-derivative convex edge wear highlight!
   float curv=length(dFdx(rkN))+length(dFdy(rkN));
   float wear=smoothstep(.04,.24,curv)*.24;
   gran=mix(gran,gran*1.38+vec3(.07),wear);
   // Organic World-Up Moss / Lichen / Autumn-Moss Cap
   float mNoise=.5+.5*sin(rkP.x*5.2+sin(rkP.z*4.7)*1.6)*cos(rkP.z*4.9-rkP.y*3.8);
   float mossCap=smoothstep(.42,.82,rkN.y+(mNoise-.5)*.38);
   vec3 mossC=mix(vec3(.30,.48,.22),vec3(.62,.46,.20),chapterMix.y);
   mossC=mix(mossC,vec3(.24,.36,.18),chapterMix.z);
   gran=mix(gran,mossC*(.78+.44*mNoise),mossCap*(.58+.18*chapterMix.z));
   // Ground contact dirt & root AO anchoring boulders solidly into the soil!
   float rootAO=1.-smoothstep(-.48,-.08,rkP.y);
   diffuseColor.rgb=gran*(1.-rootAO*.34)*(1.-rockWet*.28);`)
  .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,max(.22,roughnessFactor*.42),rockWet);');
};
stones.material.customProgramCacheKey=()=>'master-boulder-3world-v2';
stones.material.needsUpdate=true;
const cragDiff=cliffDiff.clone(),cragNor=cliffNor.clone();
cragDiff.repeat.set(1.45,1.45);cragDiff.needsUpdate=true;
cragNor.repeat.set(1.45,1.45);cragNor.needsUpdate=true;
castleCrag.material=new T.MeshStandardMaterial({color:'#c4cac8',map:cragDiff,normalMap:cragNor,normalScale:new T.Vector2(1.32,1.32),roughnessMap:rockRough,roughness:.93});
castleCrag.material.onBeforeCompile=shader=>{
 shader.vertexShader='varying vec3 cgN;varying vec3 cgP;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n cgN=normalize(normal);cgP=position;');
 shader.fragmentShader='varying vec3 cgN;varying vec3 cgP;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
  float cragL=dot(diffuseColor.rgb,vec3(.30,.59,.11));
  vec3 cStone=mix(diffuseColor.rgb,vec3(cragL)*vec3(.88,.94,.97),.74);
  float cWear=smoothstep(.03,.18,length(dFdx(cgN))+length(dFdy(cgN)))*.22;
  float cMoss=smoothstep(.50,.86,cgN.y+.18*sin(cgP.x*6.+cgP.z*5.));
  cStone=mix(cStone+vec3(cWear*.16),vec3(.32,.46,.24)*(.75+cragL*.5),cMoss*.42);
  diffuseColor.rgb=cStone;`);
};
castleCrag.material.customProgramCacheKey=()=>'castle-crag-master-granite';
const wallAlb=bridgeAlbedo.clone(),wallNor=stoneNormal.clone();
wallAlb.repeat.set(.58,.58);wallAlb.needsUpdate=true;wallNor.repeat.set(1.6,1.6);wallNor.needsUpdate=true;
Object.assign(fieldStoneMat,{color:new T.Color('#ffffff'),map:wallAlb,normalMap:wallNor,normalScale:new T.Vector2(1.36,1.36),roughnessMap:rockRough,roughness:.90});
fieldStoneMat.onBeforeCompile=shader=>{
 shader.uniforms.chapterMix=mountainU.mChapter;
 shader.uniforms.rockWet=buildingRain;
 shader.vertexShader='varying vec3 fwN;varying vec3 fwP;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n fwN=normal;fwP=position;');
 shader.fragmentShader='uniform vec3 chapterMix;uniform float rockWet;varying vec3 fwN;varying vec3 fwP;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  float mossTop=smoothstep(.42,.92,fwN.y)*(.45+.55*sin(fwP.x*7.3+fwP.z*5.1));
  float mossDrip=smoothstep(.08,.48,fwP.y)*smoothstep(.35,.85,sin(fwP.x*11.4+fwP.z*9.2));
  float seamDark=smoothstep(.32,.50,abs(fwP.y))*0.22;
  float edgeW=smoothstep(.04,.22,length(dFdx(fwN))+length(dFdy(fwN)))*.22;
  diffuseColor.rgb*=(1.28-seamDark+edgeW);
  if(chapterMix.z>.005){
   float l=dot(diffuseColor.rgb,vec3(.3,.59,.11));
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(l)*vec3(.44,.50,.54),chapterMix.z*.85);
  }
  vec3 wallMoss=mix(vec3(.64,.88,.50),vec3(.88,.68,.40),chapterMix.y);
  wallMoss=mix(wallMoss,vec3(.40,.56,.36),chapterMix.z);
  diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*wallMoss,clamp(mossTop*.52+mossDrip*.24,0.,.65));
  diffuseColor.rgb*=1.-rockWet*.22;`)
  .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,max(.26,roughnessFactor*.46),rockWet);');
};
fieldStoneMat.customProgramCacheKey=()=>'dry-stone-wall-master-v2';
fieldStoneMat.needsUpdate=true;
const [trailEarth,grainOak,limewash,roofTiles,paintedPeaks]=await Promise.all([
 './assets/earth.webp','./assets/oak.webp','./assets/lime.webp','./assets/tile.webp','./assets/peaks.webp'
].map(async data=>{
 const t=await loadImgTex(data);t.colorSpace=T.SRGBColorSpace;
 t.wrapS=t.wrapT=T.MirroredRepeatWrapping;t.anisotropy=Math.min(8,R.capabilities.getMaxAnisotropy());return t;
}));
// Layer 3: TRUE 3D CONNECTED SERRATED ALPINE MASSIF RANGE (replaces the old 2D paintedPeaks sticker!).
// Broad sweeping Bernese-Oberland-style connected glacial ridges, asymmetric fault peaks & forward 3D buttress spurs at r = 685..790 m!
const alpineMaterial=makeAlpineRangeMaterial('.14','.34',12);
const alpineRelief=new T.BufferGeometry();
{
 const NU=260,NV=40,pos=[],colArr=[],idx=[];
 for(let j=0;j<=NV;j++){
  const v=j/NV; // 0 = broad mountain base/foot, 1 = high serrated Alpine massif crest
  for(let i=0;i<=NU;i++){
   const u=i/NU,theta=(u-.5)*2.90;
   // Continuous asymmetric Alpine massif spine with broad U-shaped glacial passes (proportioned 90..195 m so dramatic granite & snow balance!)
   const broadRange=72+38*Math.sin(theta*2.3-.4)+28*Math.cos(theta*4.1+.9)+18*Math.sin(theta*7.3-1.2);
   const passDip=.58+.42*T.MathUtils.smoothstep(Math.abs(theta-.04),.06,.68);
   const massifA=Math.max(0,1-Math.abs(theta+.62)/.58)*62;
   const massifB=Math.max(0,1-Math.abs(theta-.72)/.66)*78;
   const serrated=ridgedNoise(theta*9.2+4.1,1.3)*42+ridgedNoise(theta*22.5+8.7,2.8)*16;
   const crestH=(broadRange*passDip+massifA+massifB+serrated);
   // 3D forward-projecting glacial buttress ribs & sculpted valley gullies down the mountain face!
   const spurWave=ridgedNoise(theta*14.0+v*2.2,v*3.4+5.1);
   const slopeNoise=brushNoise(theta*26.0,v*9.0)-.48;
   const profile=Math.pow(v,.78);
   const rad=692+v*88-spurWave*36*Math.sin(v*Math.PI)+slopeNoise*18;
   const y=-22+(crestH*profile)+spurWave*20*Math.sin(v*Math.PI)+slopeNoise*12*v;
   pos.push(Math.sin(theta)*rad,y,-Math.cos(theta)*rad);
   colArr.push(1,1,1);
   if(j&&i){const k=j*(NU+1)+i;idx.push(k-NU-2,k-NU-1,k,k-NU-2,k,k-1);}
  }
 }
 alpineRelief.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 alpineRelief.setAttribute('color',new T.Float32BufferAttribute(colArr,3));
 alpineRelief.setIndex(idx);alpineRelief.computeVertexNormals();alpineRelief.computeBoundingSphere();
}
const farAlpsMesh=new T.Mesh(alpineRelief,alpineMaterial);land.add(farAlpsMesh);
land.children.find(m=>m.material===peakPaint).scale.y=.88;
roofTiles.wrapS=roofTiles.wrapT=T.RepeatWrapping;roofTiles.repeat.set(3,2);
const roofTileNor=roofNor.clone();roofTileNor.repeat.set(3,2);roofTileNor.needsUpdate=true;
const oakBeamNor=barkNor.clone();oakBeamNor.repeat.set(1.4,2.2);oakBeamNor.needsUpdate=true;
const stationOak=new T.MeshStandardMaterial({color:'#beae98',map:grainOak,normalMap:oakBeamNor,normalScale:new T.Vector2(.58,.58),roughness:.86});
const stationLime=new T.MeshStandardMaterial({color:'#fff3df',map:limewash,bumpMap:limewash,bumpScale:.028,roughness:.95});
const tiledRoof=new T.MeshPhysicalMaterial({map:roofTiles,normalMap:roofTileNor,normalScale:new T.Vector2(1.25,1.25),roughness:.74,clearcoat:.18,clearcoatRoughness:.45});
// Upgrade roadside wooden fence posts & rails with weathered cedar + real oak bark normals + iron collar bands + Three-World Dynamic Guardrail Skinning!
const fencePostOak=grainOak.clone(),fenceRailOak=grainOak.clone();
fencePostOak.repeat.set(1.2,2.4);fencePostOak.needsUpdate=true;
fenceRailOak.repeat.set(3.2,.8);fenceRailOak.needsUpdate=true;
Object.assign(posts.material,{color:new T.Color('#a4835e'),map:fencePostOak,normalMap:oakBeamNor,normalScale:new T.Vector2(.85,.85),roughness:.88});
posts.material.onBeforeCompile=shader=>{
 shader.uniforms.chapterMix=mountainU.mChapter;
 shader.vertexShader='varying vec3 fpL;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n fpL=position;');
 shader.fragmentShader='varying vec3 fpL;uniform vec3 chapterMix;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  // Weathered timber base moss & dark wrought-iron top cap ring in Ch1
  float baseMoss=1.-smoothstep(-.48,-.12,fpL.y);
  float ironBand=smoothstep(.42,.46,fpL.y);
  diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.60,.74,.52),baseMoss*.65);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.24,.24,.23),ironBand*.75);
  if(chapterMix.y>.01){
   vec3 ch2P=mix(vec3(.22,.16,.13),vec3(.68,.16,.12),smoothstep(.26,.34,fpL.y));
   diffuseColor.rgb=mix(diffuseColor.rgb,ch2P,chapterMix.y*.85);
  }
  if(chapterMix.z>.01){
   float capGlow=smoothstep(.34,.42,fpL.y);
   vec3 ch3P=mix(vec3(.24,.28,.31),vec3(.46,.52,.55),smoothstep(.12,.34,fpL.y));
   ch3P=mix(ch3P,vec3(.18,.92,1.15),capGlow*.85);
   diffuseColor.rgb=mix(diffuseColor.rgb,ch3P,chapterMix.z*.92);
  }`);
};
posts.material.customProgramCacheKey=()=>'3world-fence-post-v2';posts.material.needsUpdate=true;
Object.assign(rails.material,{color:new T.Color('#ad8c66'),map:fenceRailOak,normalMap:oakBeamNor,normalScale:new T.Vector2(.75,.75),roughness:.86});
rails.material.onBeforeCompile=shader=>{
 shader.uniforms.chapterMix=mountainU.mChapter;
 shader.vertexShader='varying vec3 frL;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n frL=position;');
 shader.fragmentShader='varying vec3 frL;uniform vec3 chapterMix;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  float topSun=smoothstep(-.4,.5,frL.y);
  diffuseColor.rgb*=(.86+.20*topSun);
  if(chapterMix.y>.01){
   float knot=step(.88,fract(frL.z*4.5));
   vec3 ch2R=mix(vec3(.62,.52,.30),vec3(.72,.18,.14),knot);
   diffuseColor.rgb=mix(diffuseColor.rgb,ch2R,chapterMix.y*.82);
  }
  if(chapterMix.z>.01){
   float stripe=step(.5,fract(frL.z*1.8+frL.y*1.2));
   float endZone=smoothstep(.26,.40,abs(frL.z));
   vec3 ch3R=mix(vec3(.36,.42,.46),mix(vec3(.11,.13,.15),vec3(.88,.64,.14),stripe),endZone*.88);
   diffuseColor.rgb=mix(diffuseColor.rgb,ch3R,chapterMix.z*.95);
  }`);
};
rails.material.customProgramCacheKey=()=>'3world-fence-rail-v2';rails.material.needsUpdate=true;
// Upgrade Alpine signpost oak post, wrought-iron lantern fittings & stone plinth materials!
Object.assign(signWood.material,{color:new T.Color('#d2c0a4'),map:fencePostOak,bumpMap:fencePostOak,bumpScale:.032,roughness:.86});signWood.material.needsUpdate=true;
Object.assign(signArms.material,{metalness:.68,roughness:.44});signArms.material.needsUpdate=true;
Object.assign(signCaps.material,{metalness:.62,roughness:.40});signCaps.material.needsUpdate=true;
Object.assign(signBases.material,{color:new T.Color('#dfd7c4'),map:rockAlb,normalMap:rockNor,normalScale:new T.Vector2(.85,.85),roughness:.94});signBases.material.needsUpdate=true;
const signEnamelTex=brushTexture(256,96,(g,w,h)=>{
 g.fillStyle='#f0e2c0';g.fillRect(0,0,w,h);
 g.strokeStyle='#2d5a58';g.lineWidth=7;g.strokeRect(7,7,w-14,h-14);
 g.strokeStyle='#c99a4d';g.lineWidth=2.5;g.strokeRect(13,13,w-26,h-26);
 // Mini crimson-framed winged postal envelope icon on left + Alpine trail text
 g.strokeStyle='#a84232';g.lineWidth=4;g.strokeRect(24,28,36,24);
 g.beginPath();g.moveTo(24,29);g.lineTo(42,43);g.lineTo(60,29);g.stroke();
 g.fillStyle='#274c4c';g.font='bold 34px Georgia,"SimSun",serif';g.textAlign='left';g.textBaseline='middle';
 g.fillText('风邮线',74,h/2+2);
 // Pointed teal arrow accent at tip
 g.fillStyle='#2d5a58';g.beginPath();g.moveTo(192,34);g.lineTo(222,48);g.lineTo(192,62);g.closePath();g.fill();
});
signEnamelTex.anisotropy=R.capabilities.getMaxAnisotropy();
signPlanks.material=new T.MeshPhysicalMaterial({map:signEnamelTex,roughness:.38,metalness:.10,clearcoat:.55,clearcoatRoughness:.24});
const buildingRain={value:0};
for(const [mat,porosity,role] of [[stationOak,.23,0],[stationLime,.13,1],[tiledRoof,.17,2]]){
 mat.onBeforeCompile=shader=>{
  shader.uniforms.buildingRain=buildingRain;shader.uniforms.chapterMix=mountainU.mChapter;
  shader.vertexShader='varying float facadeY;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n facadeY=position.y;');
  shader.fragmentShader='uniform float buildingRain;uniform vec3 chapterMix;varying float facadeY;\n'+shader.fragmentShader
   .replace('#include <color_fragment>',`#include <color_fragment>
    // Three-World Dynamic Depot Architecture Skinning (Ch1 Alpine -> Ch2 Oriental Vermilion & Slate -> Ch3 Bridges Brutalist Concrete & Titanium!)
    if(chapterMix.y>.005){
     float bL=dot(diffuseColor.rgb,vec3(.30,.59,.11));
     vec3 ch2C=${role===0?'vec3(.62,.19,.14)*(.75+bL*.9)':role===1?'vec3(.92,.88,.80)*(.70+bL*.5)':'vec3(.22,.27,.31)*(.70+bL*1.1)'};
     diffuseColor.rgb=mix(diffuseColor.rgb,ch2C,chapterMix.y*.88);
    }
    if(chapterMix.z>.005){
     float bL=dot(diffuseColor.rgb,vec3(.30,.59,.11));
     vec3 ch3C=${role===0?'vec3(.28,.34,.38)*(.75+bL*1.1)':role===1?'vec3(.44,.49,.52)*(.68+bL*.8)':'vec3(.20,.24,.28)*(.72+bL*1.1)'};
     diffuseColor.rgb=mix(diffuseColor.rgb,ch3C,chapterMix.z*.92);
    }
    float footingDamp=(1.-smoothstep(.35,1.25,facadeY))*.095;
    diffuseColor.rgb*=1.-footingDamp-buildingRain*${porosity};
   `)
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,max(.26,roughnessFactor*.50),buildingRain);');
 };
 mat.customProgramCacheKey=()=>'depot-3world-'+role+'-'+porosity;
}
const millRoof=mill.children.find(m=>m.geometry?.type==='ConeGeometry');if(millRoof)millRoof.material=tiledRoof;
const millBody=mill.children.find(m=>m.geometry?.type==='CylinderGeometry');if(millBody)millBody.material=stationLime;
const timber='#705442',plaster='#ebd5ab',teal='#46736e';
function diagonal(parent,from,to,color,width){
 const a=V(...from),b=V(...to),direction=b.clone().sub(a);const m=part(parent,box,color,0,0,0,width,direction.length(),width);
 m.position.addVectors(a,b).multiplyScalar(.5);m.quaternion.setFromUnitVectors(V(0,1,0),direction.normalize());return m;
}
for(const [i,house] of villageHouses.entries()){
 for(const m of house.children){
  if(m.material===material('#b5503c'))m.material=tiledRoof;
  else if(m.material===material('#f0dcb6'))m.material=stationLime;
 }
 if(i===0){
  for(let j=0;j<7;j++)part(house,box,j%2?teal:'#e1c796',-1.50+j*.50,2.22,3.03,.50,.30,.10);
  part(house,box,timber,2.35,2.19,1.87,1.17,.12,.12);
  const sign=part(house,box,teal,2.74,1.71,1.87,.64,.69,.10);sign.rotation.z=-.06;
  part(house,box,'#f4d694',2.74,1.71,1.94,.40,.23,.035);
 }else if(i===1){
  house.scale.y*=1.34;
  for(const x of [-1.4,0,1.4]){part(house,box,timber,x,2.90,1.79,.09,.72,.10);}
  diagonal(house,[-1.80,2.59,1.81],[0,3.48,1.81],timber,.10);
  diagonal(house,[0,3.48,1.81],[1.80,2.59,1.81],timber,.10);
 }else if(i===2){
  // Barn doors and hayloft give the low building a wider, darker street face.
  house.scale.x*=1.25;part(house,box,timber,0,1.03,1.84,2.02,2.04,.11);
  diagonal(house,[-.89,.22,1.93],[.89,1.91,1.93],'#b98654',.11);
  diagonal(house,[-.89,1.91,1.93],[.89,.22,1.93],'#b98654',.11);
  part(house,box,'#534a3c',0,2.89,1.76,.7,.59,.12);
 }else{
  const tower=part(house,new T.CylinderGeometry(.99,1.08,4.33,10),plaster,1.82,2.07,.78,1,1,1);
  part(house,new T.ConeGeometry(1.35,1.57,10),'#586c74',tower.position.x,4.91,.78,1,1,1);
 }
 // Add rustic stone chimneys with terracotta pots + alpine red geranium window boxes to every village cottage!
 part(house,box,'#9e937d',-1.15+(i%2)*2.3,3.95,-.55,.68,1.95,.68);
 part(house,box,'#cbb896',-1.15+(i%2)*2.3,4.95,-.55,.82,.16,.82);
 part(house,cyl,'#b2553d',-1.15+(i%2)*2.3,5.20,-.55,.15,.36,.15);
 if(i!==2){
  for(const wx of [-1.35,1.35]){
   part(house,box,timber,wx,1.12,1.90,.82,.18,.22);
   for(let fb=-1;fb<=1;fb++)part(house,round,fb===0?'#e67452':'#c84438',wx+fb*.22,1.28,1.92,.15,.14,.14);
  }
 }
}
const stoneWall=new T.MeshStandardMaterial({color:'#ffecd1',map:bridgeAlbedo,normalMap:stoneNormal,normalScale:new T.Vector2(.88,.88),roughnessMap:stoneRough,roughness:1});
stoneWall.onBeforeCompile=shader=>{
 shader.uniforms.chapterMix=mountainU.mChapter;
 shader.vertexShader='varying vec3 ashlarPos;varying vec3 ashlarN;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n ashlarPos=position;ashlarN=normal;');
 shader.fragmentShader='uniform vec3 chapterMix;varying vec3 ashlarPos;varying vec3 ashlarN;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 float outward=abs(ashlarN.z);float moisture=1.-smoothstep(-.2,2.4,ashlarPos.y);
 float parapetAO=1.-smoothstep(6.2,7.25,ashlarPos.y)*.18;
 float brWear=smoothstep(.04,.22,length(dFdx(ashlarN))+length(dFdy(ashlarN)))*.20;
 float mossPatch=moisture*smoothstep(.15,.85,sin(ashlarPos.x*1.4+ashlarPos.y*2.3)*.5+.5);
 diffuseColor.rgb*=mix(vec3(.84,.89,.91),vec3(1.58,1.44,1.30),outward)*(1.-.18*moisture)*parapetAO+vec3(brWear*.18);
 diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.64,.88,.58),mossPatch*.46);
 if(chapterMix.y>.005){
  float sL=dot(diffuseColor.rgb,vec3(.30,.59,.11));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.44,.44,.42)*(.55+sL*1.15),chapterMix.y*.78);
 }
 if(chapterMix.z>.005){
  float sL=dot(diffuseColor.rgb,vec3(.30,.59,.11));
  float panel=1.-smoothstep(.02,.08,abs(fract(ashlarPos.y*.5)-.5));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.39,.43)*(.62+sL*.95)*(1.-.18*panel),chapterMix.z*.92);
 }`);
};
stoneWall.customProgramCacheKey=()=>'bridge-ashlar-3world';
function viaduct(){
 const g=new T.Group(), profile=new T.Shape(),deck=7.2;
 profile.moveTo(-18,-3);profile.lineTo(-18,deck);profile.lineTo(18,deck);profile.lineTo(18,-3);
 const openings=[[11.3,3,1.7],[0,4.8,1.32],[-11.3,3,1.7]];
 for(const [x,r,spring] of openings){
  profile.lineTo(x+r,-3);profile.lineTo(x+r,spring);profile.absarc(x,spring,r,0,Math.PI,false);profile.lineTo(x-r,-3);
 }
 profile.closePath();
 const wall=new T.Mesh(new T.ExtrudeGeometry(profile,{depth:2.25,bevelEnabled:false,curveSegments:18}),stoneWall);
 wall.castShadow=wall.receiveShadow=true;g.add(wall);
 const cutStone=new T.MeshStandardMaterial({color:'#d5c8ad',roughness:.93});
 cutStone.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 cutLocal;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n cutLocal=position;');
  shader.fragmentShader='varying vec3 cutLocal;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  vec3 q=cutLocal;float grain=sin(79.*q.x+14.*sin(q.y*13.))*sin(71.*q.y+13.*q.z);
  float lip=smoothstep(.28,.49,max(abs(q.x),abs(q.y)));
  diffuseColor.rgb*=.98+.080*grain-.068*lip;`);
 };
 // Trailing ivy breaks the long coping line without hanging into the riding arch.
 const vines=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),material('#84995a'),112);
 const leafTint=col(0);
 for(let i=0;i<vines.count;i++){
  const strand=Math.floor(i/8),j=i%8,along=[-15.5,-14.9,-12.4,-9.2,-7.1,-5.1,-4.7,3.9,4.9,6.2,7.5,12.7,14.0,15.3][strand];
  const n=hash(i*23),size=(1-j*.075)*(.18+n*.085);
  put(vines,i,along+Math.sin(j*1.41+strand)*.15,7.27-j*(.12+.047*hash(strand)),2.50+.046*Math.cos(j),size*1.2,size*.75,size*.34,0,0,j*1.83);
  leafTint.setRGB(.72+n*.26,.79+.20*n,.58+.19*n);vines.setColorAt(i,leafTint);
 }
 g.add(vines);
 // Continuous stone vault. The lips of the voussoirs project past each face;
 // their soffits carry the same stone through the passage under the bridge.
 const archPos=[],archUv=[],archColor=[],tint=col(0);
 function archFace(vertices,coords,shade){
  for(const i of [0,1,2,0,2,3]){
   archPos.push(...vertices[i]);archUv.push(...coords[i]);archColor.push(shade,shade,shade);
  }
 }
 for(const [x,r,spring] of openings){
  const count=x===0?25:17;
  for(let j=0;j<count;j++){
   const from=(j+.023)*Math.PI/count,to=(j+.977)*Math.PI/count;
   const key=j===Math.floor(count/2),outer=r+(key?.84:.54);
   const wear=hash(j*37+x),inner=r-.065-.021*wear,lip=.11+.046*wear;
   const stages=[[-lip-.12,.046],[-lip,.0],[.18,.016],[2.07,.016],[2.25+lip,0],[2.37+lip,.046]];
   const shade=.80+.19*hash(j*7+x),offset=hash(j*13+x)*18;
   const ring=(z,bevel)=>[[from,inner+bevel],[to,inner+bevel],[to,outer-bevel],[from,outer-bevel]]
    .map(([a,rad])=>[x+Math.cos(a)*rad,spring+Math.sin(a)*rad,z]);
   const rings=stages.map(([z,bevel])=>ring(z,bevel));
   for(const face of [0,5]){
    const v=rings[face];archFace(v,v.map(([px,py])=>[offset+px,py]),shade);
   }
   for(let k=1;k<rings.length;k++)for(let side=0;side<4;side++){
    const next=(side+1)%4,vertices=[rings[k-1][side],rings[k-1][next],rings[k][next],rings[k][side]];
    const width=side%2?outer-inner:(to-from)*r;
    archFace(vertices,[[offset,stages[k-1][0]],[offset+width,stages[k-1][0]],[offset+width,stages[k][0]],[offset,stages[k][0]]],shade*(side===0?.92:.96));
   }
  }
 }
 const vault=new T.BufferGeometry();vault.setAttribute('position',new T.Float32BufferAttribute(archPos,3));
 vault.setAttribute('uv',new T.Float32BufferAttribute(archUv,2));vault.setAttribute('color',new T.Float32BufferAttribute(archColor,3));vault.computeVertexNormals();
 const vaultStone=new T.MeshStandardMaterial({map:bridgeAlbedo,color:'#eee1ca',normalMap:stoneNormal,normalScale:new T.Vector2(.27,.27),roughnessMap:stoneRough,roughness:.94,vertexColors:true,side:T.DoubleSide});
 vaultStone.onBeforeCompile=shader=>{
  shader.uniforms.chapterMix=mountainU.mChapter;
  shader.fragmentShader='uniform vec3 chapterMix;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
   // Cut faces expose pale limestone in Ch1 -> weathered dark slate in Ch2 -> Bridges industrial concrete in Ch3!
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.57,.50,.37),.39);
   if(chapterMix.y>.005)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.38,.39,.38),chapterMix.y*.72);
   if(chapterMix.z>.005)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.35,.39),chapterMix.z*.88);`);
 };
 vaultStone.customProgramCacheKey=()=>'bridge-vault-3world';
 const vaultMesh=new T.Mesh(vault,vaultStone);vaultMesh.castShadow=vaultMesh.receiveShadow=true;g.add(vaultMesh);
 // Flush-mounted carved stone & gilded brass postal crest medallion on the central arch keystone (stays strictly inside keystone footprint!)
 const keyPlate=part(g,new T.CylinderGeometry(.56,.60,.12,16),'#c8a256',0,6.68,2.39,1,1,1);keyPlate.rotation.x=Math.PI/2;
 const keyRing=part(g,new T.TorusGeometry(.44,.048,6,18),'#7a5e36',0,6.68,2.44,1,1,1);
 part(g,box,'#503b25',0,6.68,2.45,.46,.30,.04);
 // A light timber parapet and an asymmetric wayside shelter break up the skyline.
 for(const z of [-.05,2.30]){
  const coping=new T.InstancedMesh(box,cutStone,32);
  for(let i=0;i<32;i++){
   const h=.24+.047*hash(i*37);put(coping,i,(i-15.5)*1.136,7.19+h*.32,z,1.11,h,.61+.06*hash(i*9));
   tint.setScalar(.74+.22*hash(i*71));coping.setColorAt(i,tint);
  }g.add(coping);
  part(g,box,'#705648',0,8.06,z,36.05,.13,.13);
  part(g,box,'#967456',0,7.68,z,36.05,.075,.10);
  for(let x=-18;x<=18;x+=3)part(g,box,timber,x,7.69,z,.19,.92,.19);
 }
 for(const x of [-11.5,-7.5])for(const z of [-.42,2.64])part(g,box,timber,x,8.67,z,.23,2.94,.23);
 for(const z of [-.42,2.64])part(g,box,'#8a5947',-9.5,10.05,z,5.28,.24,.25);
 for(const side of [-1,1]){
  const eave=part(g,box,'#516f73',-9.5,10.36,1.11+side*.96,5.85,.19,2.34);
  eave.rotation.x=side*.38;
 }
 part(g,box,'#846d59',-9.5,10.82,1.11,6.04,.15,.25);
 const routeCloth=brushTexture(192,256,(ctx,w,h)=>{
  ctx.fillStyle='#934d3c';ctx.beginPath();ctx.moveTo(4,0);ctx.lineTo(w-4,0);ctx.lineTo(w-12,h);ctx.lineTo(w/2,h-29);ctx.lineTo(12,h);ctx.fill();
  ctx.strokeStyle='#ead7a2';ctx.lineWidth=4;ctx.strokeRect(16,15,w-32,h-75);
  ctx.fillStyle='#f5e6b9';ctx.textAlign='center';ctx.font='bold 90px serif';ctx.fillText('郵',w/2,141);
 });
 const cloth=new T.Mesh(new T.PlaneGeometry(1.26,1.86,8,5),new T.MeshStandardMaterial({map:routeCloth,side:T.DoubleSide,alphaTest:.4,roughness:1}));
 cloth.position.set(-8.0,9.04,2.82);cloth.rotation.z=-.055;g.add(cloth);
 // Raised approaches blend softly into the valley meadow with 2048px turf relief & mossy toe stones (preserving rainFoot() height bounds).
 const bankMat=new T.MeshStandardMaterial({map:turfTex,vertexColors:true,roughness:.96,metalness:0,envMapIntensity:.16,side:T.DoubleSide});
 bankMat.onBeforeCompile=shader=>{
  shader.uniforms.chapterMix=mountainU.mChapter;
  shader.vertexShader='varying vec3 bankP;varying vec3 bankN;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n bankP=position;bankN=normal;');
  shader.fragmentShader='uniform vec3 chapterMix;varying vec3 bankP;varying vec3 bankN;\n'+shader.fragmentShader
   .replace('#include <color_fragment>',`#include <color_fragment>
    float stroke=sin(bankP.x*.52+bankP.z*.38+sin(bankP.z*.61)*1.4)*sin(bankP.z*.44-bankP.x*.28);
    float turf=sin(bankP.x*2.4+bankP.z*2.1)*cos(bankP.x*1.8-bankP.z*2.7);
    float steep=1.-smoothstep(.45,.86,abs(bankN.y));
    diffuseColor.rgb*=.90+.14*stroke+.08*turf;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.47,.25)*(.88+.16*turf),steep*.36);
    if(chapterMix.y>.005){
     float bLum=dot(diffuseColor.rgb,vec3(.30,.59,.11));
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.88,.64,.28)*bLum*1.18,chapterMix.y*.88);
    }
    if(chapterMix.z>.005){
     float bLum=dot(diffuseColor.rgb,vec3(.30,.59,.11));
     vec3 bIce=mix(vec3(.24,.30,.20),vec3(.16,.19,.22),steep*.85)*(.65+bLum*1.1);
     diffuseColor.rgb=mix(diffuseColor.rgb,bIce,chapterMix.z*.92);
    }`)
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    float th=(sin(bankP.x*3.6+bankP.z*3.1)*cos(bankP.z*2.9-bankP.x*2.2))*.016;
    vec3 bvx=dFdx(-vViewPosition),bvy=dFdy(-vViewPosition);
    vec3 bbx=cross(bvy,normal),bby=cross(normal,bvx);
    float bdet=dot(bvx,bbx);
    vec3 bN=normal-sign(bdet)*(bbx*dFdx(th)+bby*dFdy(th))/max(abs(bdet),1e-7);
    normal=normalize(mix(normal,bN,1.-smoothstep(14.,55.,length(vViewPosition))));`);
 };
 bankMat.customProgramCacheKey=()=>'bridge-bank-turf-3world';
 for(const side of [-1,1]){
  const xyz=[],rgb=[],uv=[],faces=[],soil=col('#587d3c'),grass=col('#89a857'),pigment=col(0);
  for(let i=0;i<=16;i++)for(let j=0;j<=14;j++){
   const t=i/16,v=(j-7)/7,crown=1-T.MathUtils.smoothstep(Math.abs(v),.14,1);
   const skirt=T.MathUtils.smoothstep(Math.abs(v),.82,1)+T.MathUtils.smoothstep(t,.88,1);
   const x=side*(15.7+t*31),z=1.15+v*(8+3*t)+Math.sin(t*3)*side*2;
   const rough=brushNoise(x*.25,z*.24);
   const h=-2+(9.4-8.3*T.MathUtils.smoothstep(t,0,1))*crown+(rough-.5)*1.3*(1-crown)-1.6*Math.min(1,skirt);
   uv.push(x*.22,z*.22);
   xyz.push(x,h,z);pigment.copy(soil).lerp(grass,.35+.55*crown).multiplyScalar(.92+.14*rough);rgb.push(pigment.r,pigment.g,pigment.b);
   if(i&&j){const k=i*15+j;faces.push(k-16,k-15,k,k-16,k,k-1);}
  }
  if(side<0)faces.reverse();
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(faces);geo.computeVertexNormals();
  const bankMesh=new T.Mesh(geo,bankMat);bankMesh.receiveShadow=true;g.add(bankMesh);
  // Tuck sculpted geological toe boulders & fluffy botanical shrubs strictly below y < 2.1 m along the front foot of each bridge embankment.
  for(let b=0;b<8;b++){
   const bx=side*(17.8+b*3.4),bz=7.0+b*.42+Math.sin(b*2.1)*.75;
   const cr=new T.Mesh(cragShape,stones.material);
   cr.position.set(bx,.24+hash(b*17+side)*.32,bz);cr.scale.set(1.05+hash(b*23)*.75,.48+hash(b*13)*.32,.85+hash(b*29)*.55);
   cr.rotation.y=hash(b*31)*tau;cr.castShadow=cr.receiveShadow=true;g.add(cr);
   // Real fluffy painterly leaf-card alpine shrub nestled beside each curbing boulder!
   const tuft=new T.Mesh(shrubGeo,new T.MeshStandardMaterial({map:shrubLeafTex,vertexColors:true,alphaTest:.30,alphaToCoverage:true,side:T.DoubleSide,roughness:.92}));
   tuft.position.set(bx+side*.45,.12+hash(b*41)*.18,bz+.65);tuft.scale.setScalar(.85+hash(b*37)*.45);tuft.rotation.y=hash(b*53)*tau;tuft.receiveShadow=true;g.add(tuft);
  }
 }
 // Carved trapezoidal stone keystone crown voussoirs capping all 3 bridge arches!
 for(const [kx,ky] of [[0,4.82],[-11.9,3.96],[11.9,3.96]]){
  const ks=new T.Mesh(new T.CylinderGeometry(.34,.22,.68,4),stoneWall);
  ks.position.set(kx,ky,2.24);ks.rotation.y=Math.PI/4;ks.scale.set(1.15,1,.65);g.add(ks);
 }
 // Twin fluttering alpine crimson-gold postal pennants crowning the outer stone bridge piers!
 for(const px of [-17,17]){
  part(g,cyl,'#68523d',px,6.35,2.48,.055,2.4,.055);
  part(g,round,'#d4a84e',px,7.58,2.48,.11,.11,.11);
  const bGeo=new T.PlaneGeometry(1.75,.52,6,2);bGeo.translate(.88,0,0);
  const bMesh=new T.Mesh(bGeo,new T.MeshStandardMaterial({color:'#b84638',roughness:.88,side:T.DoubleSide}));
  bMesh.position.set(px,7.12,2.48);g.add(bMesh);
 }
 for(const x of [-17,-6.8,6.8,17]){
  const pierProfile=new T.Shape();
  pierProfile.moveTo(-.99,-2.4);pierProfile.lineTo(.99,-2.4);pierProfile.lineTo(.99,1.4);
  pierProfile.lineTo(.71,2.0);pierProfile.lineTo(.53,5.04);pierProfile.lineTo(-.53,5.04);
  pierProfile.lineTo(-.71,2.0);pierProfile.lineTo(-.99,1.4);pierProfile.closePath();
  const pier=new T.Mesh(new T.ExtrudeGeometry(pierProfile,{depth:.75,bevelThickness:.075,bevelSize:.075,bevelSegments:1}),stoneWall);
  pier.position.set(x,0,2.11);g.add(pier);
  part(g,box,'#b5a78c',x,1.59,2.54,1.96,.21,1.07);
  part(g,box,'#cabb9e',x,5.11,2.48,1.37,.24,1.11);
  if(Math.abs(x)<10){
   diagonal(g,[x,4.13,2.90],[x,4.56,3.37],timber,.095);part(g,box,timber,x,4.58,3.15,.14,.13,.74);
   part(g,cyl,'#4f5149',x,4.38,3.46,.039,.34,.039);
   const lamp=part(g,new T.CylinderGeometry(.19,.145,.45,6),'#eed399',x,4.04,3.46,1,1,1);
   lamp.material.emissive.set('#ca873b');lamp.material.emissiveIntensity=.46;
   part(g,new T.ConeGeometry(.275,.23,6),'#485654',x,4.38,3.46,1,1,1);
   part(g,cyl,'#574e40',x,3.79,3.46,.18,.07,.18);
   for(let j=0;j<6;j++){const a=j*tau/6;part(g,cyl,'#594f42',x+.158*Math.sin(a),4.035,3.46+.158*Math.cos(a),.017,.48,.017);}
  }
 }
 g.traverse(m=>{if(m.isMesh)m.castShadow=m.receiveShadow=true;});strip.add(g);return g;
}
const trailBridge=viaduct();
const shelter=buildDepot();shelter.scale.setScalar(1.22);strip.add(shelter);
// Opaque coverage keeps the stones depth-tested as the next landmark comes into sight.
const waypoints=[[trailBridge,169,492,0],[shelter,63,266,1]];
const fadingPlaces=[trailBridge,shelter,postalOak];
for(const model of fadingPlaces){
 const fade={value:1},variants=new Map();model.userData.horizonFade=fade;
 model.traverse(mesh=>{
  if(!mesh.isMesh)return;
  const base=mesh.material;
  if(!variants.has(base)){
   const mat=base.clone(),key=base.customProgramCacheKey();
   mat.onBeforeCompile=shader=>{
    base.onBeforeCompile.call(mat,shader);
    shader.uniforms.landmarkCoverage=fade;
    shader.fragmentShader='uniform float landmarkCoverage;\n'+shader.fragmentShader
     .replace('#include <alphatest_fragment>',`#include <alphatest_fragment>
      if(landmarkCoverage<.999){
       float ign=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
       float cut=smoothstep(.0,.42,landmarkCoverage);
       if(cut<ign)discard;
      }`)
     .replace('#include <fog_fragment>',`#include <fog_fragment>
      #ifdef USE_FOG
      if(landmarkCoverage<.999)gl_FragColor.rgb=mix(fogColor,gl_FragColor.rgb,smoothstep(.12,1.,landmarkCoverage));
      #endif`);
   };
   mat.customProgramCacheKey=()=>key+'-postal-horizon';variants.set(base,mat);
  }
  mesh.material=variants.get(base);
 });
}
function showWaypoints(travelZ){
 for(const model of fadingPlaces){
  const ahead=-(model.position.z+travelZ);
  model.userData.horizonFade.value=1-T.MathUtils.smoothstep(ahead,152,196);
  model.visible=model.userData.siteClear&&ahead<196;
 }
}
function stockWaypoints(chunk){
 // Retire behind the whole camera envelope. Each subsequent bridge is dispersed into the distant fog.
 const origin=chunk*20;
 for(const [m,first,period,side] of waypoints){
  const station=first+Math.ceil((origin-36-first)/period)*period;
  // When the independent repeat periods meet, reserve the site for the bridge.
  m.userData.siteClear=!side||Math.abs(mod(station-169+246,492)-246)>17;
  const x=center(station)+side*9.25;
  m.position.set(x,side?surface(x,station)-.05:-.08,origin-station);
  m.rotation.y=side?-.97:-Math.atan(slope(station));
 }
}


// Bake the same three trees into small cutouts for the static hillside groves.
const distantLeafMats=[];
function treePortrait(pair){
 const target=new T.WebGLRenderTarget(512,512,{samples:2});
 target.texture.colorSpace=T.SRGBColorSpace;
 const stage=new T.Scene(),camera=new T.OrthographicCamera(-4,4,7.3,-.15,.1,30);
 camera.position.set(0,0,12);camera.lookAt(0,0,0);
 const skyLight=new T.HemisphereLight(0xfff6db,0xaac59c,1.35),key=new T.DirectionalLight(0xffecca,2.45);key.position.set(-4,6,4);stage.add(skyLight,key);
 for(const m of pair){const clone=new T.Mesh(m.geometry,m.material.clone());clone.material.alphaToCoverage=false;stage.add(clone);}
 const clear=R.getClearColor(col(0)),alpha=R.getClearAlpha();R.setClearColor(0x000000,0);R.setRenderTarget(target);R.render(stage,camera);
 const raw=new Uint8Array(512*512*4);R.readRenderTargetPixels(target,0,0,512,512,raw);R.setRenderTarget(null);R.setClearColor(clear,alpha);
 target.dispose();for(const m of stage.children)if(m.isMesh)m.material.dispose();
 const map=new T.DataTexture(raw,512,512,T.RGBAFormat);map.colorSpace=T.SRGBColorSpace;map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.generateMipmaps=true;map.needsUpdate=true;
 return map;
}
const portraitGeometry=cardGeometry(false);
const portraitMats=treePaint.map(pair=>{
 const mat=new T.MeshBasicMaterial({map:treePortrait(pair),side:T.DoubleSide,alphaTest:.32,alphaToCoverage:true});distantLeafMats.push(mat);return mat;
});
const portraitsL=portraitMats.map(mat=>{const mesh=new T.InstancedMesh(portraitGeometry,mat,48);castleEstate.add(mesh);return mesh;});
const portraitsR=portraitMats.map(mat=>{const mesh=new T.InstancedMesh(portraitGeometry,mat,48);millEstate.add(mesh);return mesh;});
const pCountL=[0,0,0],pCountR=[0,0,0];
let portraitIndex=0;const trunkMatrix=new T.Matrix4(),originPoint=vec(),rotation=new T.Quaternion(),trunkScale=vec();
for(const trunksBatch of [orchardTrunks,brushTrunks]){
 for(let i=0;i<trunksBatch.count;i++,portraitIndex++){
  trunksBatch.getMatrixAt(i,trunkMatrix);trunkMatrix.decompose(originPoint,rotation,trunkScale);
  const kind=portraitIndex%3,k=trunkScale.y*(trunksBatch===orchardTrunks?.36:.43);
  if(originPoint.x<0){put(portraitsL[kind],pCountL[kind]++,originPoint.x,originPoint.y-trunkScale.y*.5,originPoint.z,8*k,7.45*k,1,0,.14*Math.sin(i*2.15));}
  else{put(portraitsR[kind],pCountR[kind]++,originPoint.x,originPoint.y-trunkScale.y*.5,originPoint.z,8*k,7.45*k,1,0,.14*Math.sin(i*2.15));}
 }
}
for(let k=0;k<3;k++){portraitsL[k].count=pCountL[k];portraitsR[k].count=pCountR[k];}
castleEstate.remove(orchard,orchardTrunks,thicket,brushTrunks);
const ridgeDay=col('#f0f1d8'),ridgeMoon=col('#566e99');
function lightGroves(){
 const low=clamp((.49-weather.dir.y)*2.35,0,1)*(1-weather.night)*(1-weather.rain);
 for(const m of distantLeafMats)m.color.copy(ridgeDay).lerp(weather.light,low*.64).lerp(ridgeMoon,weather.night*.9).multiplyScalar(1-.47*low-.35*weather.rain-.56*weather.night);
}
// Lookout galleries, the receiving hall and the watch belfry share a stepped roof profile.
function watchRoof(parent,x,y,z,r,height,sides){
 const contour=[[0,1],[.06,1.04],[.16,.88],[.35,.57],[.65,.27],[1,.045]].map(([v,u])=>new T.Vector2(r*u,height*v));
 const m=new T.Mesh(new T.LatheGeometry(contour,sides),material('#5f7479'));m.position.set(x,y,z);parent.add(m);
 part(parent,cyl,'#a17b59',x,y-.13*height,z,r*.91,.23*height,r*.91);
}
const belfry=new T.Group();fort.add(belfry);belfry.position.set(21,20,-7);
part(belfry,new T.CylinderGeometry(3.1,4.7,19,8),'#b8a588',0,9.4,0,1,1,1);
part(belfry,cyl,'#806e58',0,19.2,0,4.3,.82,4.3);
for(let i=0;i<8;i++){const a=i*tau/8;part(belfry,box,'#6f5e50',2.91*Math.cos(a),21.6,2.91*Math.sin(a),.42,4.5,.42);}
part(belfry,round,'#aa8c5f',0,21.85,0,1.16,1.50,1.16);watchRoof(belfry,0,24.1,0,4.96,5.6,8);
const hall=new T.Group();fort.add(hall);hall.position.set(-15.3,24,7);hall.rotation.y=.21;
part(hall,box,'#c8ac87',0,4.1,0,16.2,8.3,6.1);
for(const sign of [-1,1]){const slab=part(hall,box,'#a75843',0,9.3,sign*1.78,17.8,.52,4.58);slab.rotation.x=sign*.55;}
const terraces=new T.InstancedMesh(box,material('#a0927c'),18),slits=new T.InstancedMesh(box,material('#524a42'),12);
for(let i=0;i<6;i++){
 const x=-6.7+i*2.64;
 for(let j=0;j<3;j++)put(terraces,i*3+j,x,1.5+j*3.06,3.35,.49,.57,.60);
 for(let j=0;j<2;j++)put(slits,i*2+j,x,2.55+j*3.12,3.13,.98,1.81,.30);
}
hall.add(terraces,slits);
watchRoof(fort,6,42.3,7,3.95,7,8);
const flags=[];
for(const [parent,x,y,z] of [[belfry,0,29.9,0],[hall,-7.8,10.1,0]]){
 part(parent,cyl,'#735d50',x,y+1.38,z,.10,3.23,.10);
 const geometry=new T.PlaneGeometry(3.8,1.0,9,2);geometry.translate(1.9,0,0);
 const m=new T.Mesh(geometry,new T.MeshStandardMaterial({color:'#af5948',roughness:.93,side:T.DoubleSide}));m.position.set(x,y+2.47,z);parent.add(m);flags.push(m);
}
function flagBreeze(time){
 for(const {mesh,base} of sailcloth){const p=mesh.geometry.attributes.position;for(let i=0;i<p.count;i++){const u=mesh.geometry.attributes.uv.getX(i),v=mesh.geometry.attributes.uv.getY(i);p.setZ(i,base[i*3+2]+.038*Math.sin(time*2.8+v*5.2)*Math.sin(Math.PI*u)*Math.sin(Math.PI*v));}p.needsUpdate=true;mesh.geometry.computeVertexNormals();}
 for(const m of flags){const points=m.geometry.attributes.position;for(let i=0;i<points.count;i++){const x=points.getX(i);points.setZ(i,.19*x*Math.sin(x*1.65-time*2.7));}points.needsUpdate=true;}}

// The mill's sailcloth is laced to spars. Its open tips and curved panels give the rotor a readable outline.
{
 const canvasSail=brushTexture(128,192,(g,w,h)=>{
  g.fillStyle='#ded1aa';g.fillRect(0,0,w,h);
  for(let y=0;y<h;y+=7){g.fillStyle='rgba(135,103,69,.18)';g.fillRect(0,y,w,1);}
  for(let x=0;x<w;x+=23){g.fillStyle='rgba(118,97,71,.25)';g.fillRect(x,0,2,h);}
  g.strokeStyle='#aa9472';g.lineWidth=2;g.strokeRect(2,2,w-4,h-4);
 });
 const sailMat=new T.MeshStandardMaterial({map:canvasSail,roughness:1,side:T.DoubleSide});
 for(const blade of sails.children.filter(node=>node.isGroup)){
  const flat=blade.children.find(m=>m.material===material('#f7e2b2'));
  if(!flat)continue;
  blade.remove(flat);const cloth=new T.PlaneGeometry(1,1,4,6),p=cloth.attributes.position;
  for(let i=0;i<p.count;i++){
   const u=p.getX(i)+.5,v=p.getY(i)+.5;
   p.setXYZ(i,.08+u*(.34+v*.47),2.30+v*2.85,.04+.105*Math.sin(Math.PI*u)*Math.sin(Math.PI*v)-.08*u*v);
  }
  cloth.computeVertexNormals();blade.add(new T.Mesh(cloth,sailMat));
  diagonal(blade,[1.26,5.35,.12],[.58,2.18,.12],timber,.095);
  diagonal(blade,[.87,5.35,.12],[.39,2.18,.12],timber,.065);
 }
 part(mill,cyl,'#907352',0,3.34,0,3.26,.21,3.26);
 for(let i=0;i<9;i++){
  const a=i*tau/9,b=(i+1)*tau/9,x=Math.cos(a)*3.11,z=Math.sin(a)*3.11;
  part(mill,box,timber,x,3.91,z,.105,.98,.105);
  diagonal(mill,[x,4.32,z],[Math.cos(b)*3.11,4.32,Math.sin(b)*3.11],timber,.09);
 }
 const door=new T.Shape();door.moveTo(-.56,0);door.lineTo(.56,0);door.lineTo(.56,1.04);door.absarc(0,1.04,.56,0,Math.PI,false);door.closePath();
 const opening=part(mill,new T.ShapeGeometry(door),'#655743',-1.37,4.35,2.10,1,1,1);opening.rotation.y=-.52;
 // Windmill storytelling craft: stacked flour sacks on the timber gallery deck, wooden tail-pole wheel & gilded spire finial!
 for(const [sx,sz,r] of [[1.45,2.35,.32],[1.92,2.08,.28],[1.68,2.22,.24]]){
  part(mill,round,'#d6c49a',sx,3.62+(r<.26?.36:0),sz,r*1.15,r*1.28,r*.95);
 }
 diagonal(mill,[0,8.25,-2.65],[0,1.65,-6.2],timber,.16);
 const tailWheel=part(mill,new T.TorusGeometry(.88,.085,6,14),timber,0,1.85,-6.15,1,1,1);tailWheel.rotation.y=Math.PI/2;
 part(mill,cyl,'#c9a252',0,12.15,0,.09,1.25,.09);
 part(mill,round,'#d8b35e',0,11.75,0,.24,.24,.24);
 part(mill,box,'#c9a252',.35,12.48,0,.95,.14,.05);
}


// Overlapping clay shingles follow the mill roof's conical surface, keeping one draw batch.
{
 const positions=[],colors=[],uvs=[],rgb=col(0);
 function panel(v,tint){
  for(const i of [0,1,2,0,2,3]){
   positions.push(...v[i]);uvs.push(i===0||i===3?0:1,i<2?0:1);colors.push(tint.r,tint.g,tint.b);
  }
 }
 for(let course=0;course<12;course++){
  const y=8.47+course*.254,r=3*(1-(y-8.45)/3.1);
  const count=Math.max(7,Math.round(tau*r/.48));
  for(let i=0;i<count;i++){
   const a=(i+.5*(course%2))*tau/count,b=a+tau/count*.967,top=y+.31;
   const rTop=Math.max(.04,r-.30);
   const lower=(ang,up)=>[Math.sin(ang)*(r+.074-up*.022),y+up*.038,Math.cos(ang)*(r+.074-up*.022)];
   const upper=ang=>[Math.sin(ang)*(rTop+.068),top,Math.cos(ang)*(rTop+.068)];
   rgb.set('#b76746').lerp(col('#d6a074'),.17+.36*hash(i*31+course*89));
   const face=[lower(a,1),lower(b,1),upper(b),upper(a)];panel(face,rgb);
   panel([lower(a,0),lower(b,0),lower(b,1),lower(a,1)],rgb.clone().multiplyScalar(.61));
  }
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));geo.computeVertexNormals();
 const shingles=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.91,side:T.DoubleSide}));
 shingles.castShadow=shingles.receiveShadow=true;mill.add(shingles);
}
// Keep both faces of the sail lit by the same weather clock. Free edges flex with the wind.
const sailcloth=[];
for(const blade of sails.children.filter(m=>m.isGroup)){
 const cloth=blade.children.find(m=>m.geometry?.type==='PlaneGeometry');
 if(!cloth)continue;
 cloth.castShadow=cloth.receiveShadow=true;
 sailcloth.push({mesh:cloth,base:Float32Array.from(cloth.geometry.attributes.position.array)});
}

// Continuous spur under the keep. Exposed cuts and planted benches follow its height.
function castleSpur(x,z){
 const u=(x-3+(z+219)*.32)/54, v=(z+220)/51;
 const radius=Math.sqrt(u*u+v*v), shoulder=Math.max(0,1-radius);
 const grain=brushNoise(x*.073,z*.067),shelf=T.MathUtils.smoothstep(shoulder+(grain-.5)*.15,.15,.62);
 const wx=fort.position.x-3*.76+x*.76,clearRoad=T.MathUtils.smoothstep(wx,-34,-26.5);
 return (-2+shoulder*20+shelf*13+(grain-.5)*(2.3+shoulder*2.7))*(1-clearRoad)-2.6*clearRoad;
}
const shelfPositions=[],shelfUV=[],shelfColors=[],shelfIndices=[],meadow=col('#96af72'),stone=col('#7e867b'),litStone=col('#adad96'),shelfColor=col(0);
for(let row=0;row<56;row++)for(let j=0;j<84;j++){
 const x=(j-41.5)*1.64,z=-165-row*1.82,y=castleSpur(x,z),incline=Math.hypot(castleSpur(x+.8,z)-y,castleSpur(x,z+.8)-y)/.8;
 const n=brushNoise(x*.22,z*.24);shelfColor.copy(stone).lerp(litStone,.24+.55*n).lerp(meadow,1-T.MathUtils.smoothstep(incline+n*.22,.41,.90));
 const face=T.MathUtils.smoothstep(incline,.43,.95),vein=Math.sin(y*1.18+x*.086+2.4*n);
 shelfColor.lerp(litStone,face*.38*T.MathUtils.smoothstep(vein,.48,.97)).multiplyScalar(1-face*.18*T.MathUtils.smoothstep(-vein,.15,.88));
 shelfPositions.push(x,y,z);shelfUV.push(x*.095,z*.095+y*.08);shelfColors.push(shelfColor.r,shelfColor.g,shelfColor.b);
 const k=row*84+j;if(row&&j)shelfIndices.push(k-85,k-84,k,k-85,k,k-1);
}
const spurGeo=new T.BufferGeometry();spurGeo.setAttribute('position',new T.Float32BufferAttribute(shelfPositions,3));
spurGeo.setAttribute('uv',new T.Float32BufferAttribute(shelfUV,2));
spurGeo.setAttribute('color',new T.Float32BufferAttribute(shelfColors,3));spurGeo.setIndex(shelfIndices);spurGeo.computeVertexNormals();
const spurNor=cliffNor.clone();spurNor.repeat.set(1.2,1.2);spurNor.needsUpdate=true;
const castleHillside=new T.Mesh(spurGeo,new T.MeshStandardMaterial({vertexColors:true,normalMap:spurNor,normalScale:new T.Vector2(.82,.82),roughness:.96}));
castleHillside.scale.x=.76;castleHillside.position.set(fort.position.x-3*.76,0,fort.position.z+220);castleEstate.add(castleHillside);
// Shallow bands of fractured limestone follow the steep, unbuilt toe of the hill.
{
 const matrix=new T.Object3D(),placements=[],shades=[],dye=col(0);
 for(let i=0;i<125;i++){
  const x=-48+97*hash(i*83+9),z=-245+70*hash(i*59+12);
  const y=castleSpur(x,z),gx=(castleSpur(x+.5,z)-castleSpur(x-.5,z)),gz=(castleSpur(x,z+.5)-castleSpur(x,z-.5));
  if(y<1.8||y>19||Math.hypot(gx,gz)<.54)continue;
  const run=Math.atan2(gz,gx);
  for(let j=0;j<4;j++){
   const along=(j-1.5)*(1.3+.58*hash(i+13));
   const px=x-Math.sin(run)*along,pz=z+Math.cos(run)*along,bed=castleSpur(px,pz);
   matrix.position.set(px,bed-.11,pz);
   matrix.rotation.set(.08*Math.sin(i),-run-Math.PI*.5,.11*Math.sin(i*7+j));
   matrix.scale.set(1.66+.73*hash(i*19+j),.56+.57*hash(i*67+j),.69+.29*hash(i*31+j));
   matrix.updateMatrix();placements.push(matrix.matrix.clone());
   shades.push(dye.set('#929187').lerp(col('#cec4aa'),hash(i*71+j)*.68).clone());
  }
 }
 const ledgeMat=new T.MeshStandardMaterial({map:rockAlb,normalMap:rockNor,normalScale:new T.Vector2(1.15,1.15),roughnessMap:rockRough,roughness:.93});
 const ledges=new T.InstancedMesh(cragShape,ledgeMat,placements.length);
 placements.forEach((m,i)=>{ledges.setMatrixAt(i,m);ledges.setColorAt(i,shades[i]);});
 ledges.receiveShadow=ledges.castShadow=true;castleHillside.add(ledges);
}
function fieldPatch(cx,cz,rx,rz,cy,ry,plots,parent=estateRight,shiftX=0){
 for(const plot of plots){
  const [ax,az,width,depth,color]=plot,positions=[],colors=[],idx=[],rows=18,cols=24,c=col(color);
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
   const u=i/cols,v=j/rows,warp=1.15*Math.sin((u+v*.65)*Math.PI);
   const x=ax+(u-.5)*width+v*1.2,z=az+(v-.5)*depth+warp,y=terraceY(x,z,cx,cz,rx,rz,cy,ry)+.09;
   const value=.85+.10*Math.cos(Math.PI*i)+.12*brushNoise(x*.24,z*.23);
   positions.push(x+Math.sign(cx)*bankOffset+shiftX,y,z);colors.push(c.r*value,c.g*value,c.b*value);
   const k=j*(cols+1)+i;if(i&&j)idx.push(k-cols-2,k,k-cols-1,k-cols-2,k-1,k);
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(idx);geo.computeVertexNormals();
  parent.add(new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:1})));
 }
}
fieldPatch(-29,-66,22,25,-4,12,[[-25,-55,10,3.8,'#acb763'],[-24,-59.9,11,3.8,'#c5ad63'],[-36,-58,7.5,5,'#93a853']],castleEstate,-6);
// Scatter lush alpine hillside shrubs & wildflower carpets on the castle slope so no bare smooth turf shows under the viaduct!
{
 const hillShrubMat=new T.MeshStandardMaterial({map:shrubLeafTex,vertexColors:true,alphaTest:.30,alphaToCoverage:true,side:T.DoubleSide,roughness:.92});
 const hillShrubs=new T.InstancedMesh(shrubGeo,hillShrubMat,46);
 let hs=0;
 for(let i=0;i<46;i++){
  const ang=i*2.39996,rr=.22+.68*Math.sqrt(i/46);
  const lx=-29+Math.cos(ang)*20*rr,lz=-66+Math.sin(ang)*23*rr;
  const ly=terraceY(lx,lz,-29,-66,22,25,-4,12);
  if(ly<1.2)continue;
  const sc=.85+hash(i*47)*.95;
  put(hillShrubs,hs++,lx-bankOffset-6,ly-.12,lz,sc*1.2,sc*.95,sc*1.2,0,hash(i*31)*tau,0);
 }
 hillShrubs.count=hs;hillShrubs.receiveShadow=true;castleEstate.add(hillShrubs);
 // Anchor lush alpine woodland ferns & toe boulders right along the front-left castle hill base seam!
 const hillFernMat=new T.MeshStandardMaterial({map:fernAtlas,alphaTest:.26,alphaToCoverage:true,side:T.DoubleSide,roughness:.78});
 const hillFerns=new T.InstancedMesh(fernGeo,hillFernMat,28);
 let hf=0;
 for(let i=0;i<28;i++){
  const ang=Math.PI*.12+i*.11,rr=.76+.18*hash(i*37);
  const lx=-29+Math.cos(ang)*22*rr,lz=-66+Math.sin(ang)*25*rr;
  const ly=terraceY(lx,lz,-29,-66,22,25,-4,12);
  if(ly<-.5||ly>6.5)continue;
  const sc=1.05+hash(i*53)*.75;
  put(hillFerns,hf++,lx-bankOffset-6,ly-.08,lz,sc,sc,sc,0,hash(i*71)*tau,0);
 }
 hillFerns.count=hf;hillFerns.receiveShadow=true;castleEstate.add(hillFerns);
}
fieldPatch(34,-77,27,30,-5,13,[[30,-58,9,4.3,'#b9a259'],[39,-58.4,7.2,5.6,'#97a457'],[38,-64,9,3.2,'#b7b064']],estateRight,0);

// A second terrace climbs behind the orchard. All buildings sit beyond the widest road bend.
{
 const hillX=58,hillZ=-117,rx=32,rz=34;
 const ground=(x,z)=>terraceY(x,z,hillX,hillZ,rx,rz,-4,27);
 {const b3=new T.Mesh(bluff,rightBluffMat);b3.position.set(hillX,-4,hillZ);b3.scale.set(rx,27,rz);b3.receiveShadow=true;estateRight.add(b3);}
 fieldPatch(hillX-bankOffset,hillZ,rx,rz,-4,27,[[32,-92,7,3.3,'#b3a16c'],[38,-92,4.6,2.9,'#aab77a'],[59,-105,5.8,2.9,'#a5ad6a']],estateRight,0);
 // Low barns face the byway; the tall gabled farmhouse and its annex form a second cluster.
 const lots=[[48,-107,5.8,6.7,3.4,-.53],[58,-101,6.0,4.4,4.5,.36],[71,-103,5,8.6,2.9,-.84],
  [77,-112,4.8,4.1,5.5,.62],[52,-117,6.1,4.6,5.8,.26],[65,-114,4.1,8.7,2.8,-.70],
  [72,-125,5.3,6.3,4.8,-.38],[59,-132,4.6,7.1,3.8,.74],[45,-132,4.5,5.3,3.4,-.69]];
 const boxes=[],shingles=[],cypresses=[],stonePos=[],stoneUV=[],stoneIndices=[];
 // Downhill foundations end at the actual slope instead of a fixed ground plane.
 function footing(outline,top){
  let u=0;
  for(let i=0;i<outline.length;i++){
   const [x,z]=outline[i],[xx,zz]=outline[(i+1)%outline.length],length=Math.hypot(xx-x,zz-z),segments=Math.ceil(length/1.0);
   for(let j=0;j<segments;j++){
    const k=stonePos.length/3;
    for(const t of [j/segments,(j+1)/segments]){
     const px=T.MathUtils.lerp(x,xx,t),pz=T.MathUtils.lerp(z,zz,t),base=Math.min(top-.30,ground(px,pz)-.48);
     stonePos.push(px,base,pz,px,top,pz);stoneUV.push(u+t*length,base,u+t*length,top);
    }
    stoneIndices.push(k,k+3,k+2,k,k+1,k+3);
   }
   u+=length;
  }
 }
 // Broken dry-stone terraces follow the downhill side of the orchard.
 const terracePos=[],terraceUV=[],terraceRGB=[],terraceFaces=[];
 for(const [cx,cz,length,rise] of [[46,-96,14,.88],[62,-96,13,.70],[68,-100,9,.65],[47,-102,12,.85]]){
  const segments=Math.ceil(length*1.5);
  for(let i=0;i<=segments;i++){
   const u=i/segments,x=cx+(u-.5)*length,z=cz+1.17*Math.sin(u*Math.PI)+.19*Math.sin(4.3*u);
   const y=ground(x,z),cap=rise*(.48+.52*Math.sin(Math.PI*u))+.07*noise2(x*1.8,z);
   const start=terracePos.length/3;
   for(const [pz,h,shade] of [[z+.17,y-.33,.62],[z+.11,y+cap,.92],[z-.38,y+cap+.025,1.14],[z-.48,ground(x,z-.48)-.12,.76]]){
    terracePos.push(x,h,pz);terraceUV.push(x,h+pz-z);terraceRGB.push(shade,shade,shade*.96);
   }
   if(i)for(let k=0;k<3;k++)terraceFaces.push(start-4+k,start+k,start+1+k,start-4+k,start+1+k,start-3+k);
  }
 }
 const terraceGeo=new T.BufferGeometry();terraceGeo.setAttribute('position',new T.Float32BufferAttribute(terracePos,3));
 terraceGeo.setAttribute('uv',new T.Float32BufferAttribute(terraceUV,2));terraceGeo.setAttribute('color',new T.Float32BufferAttribute(terraceRGB,3));terraceGeo.setIndex(terraceFaces);terraceGeo.computeVertexNormals();
 const terraceMesh=new T.Mesh(terraceGeo,new T.MeshStandardMaterial({map:bridgeAlbedo,vertexColors:true,color:'#c4c0a0',roughness:1,side:T.DoubleSide}));
 terraceMesh.castShadow=terraceMesh.receiveShadow=true;estateRight.add(terraceMesh);
 const millPlinth=[];
 for(let i=0;i<40;i++){const a=i*tau/40;millPlinth.push([mill.position.x+4.59*Math.cos(a),mill.position.z+4.59*Math.sin(a)]);}
 footing(millPlinth,mill.position.y+.17);
 part(mill,cyl,'#b4a585',0,.055,0,3.35,.13,3.35);

 function pieces(geometry,rows,mat){
  const mesh=new T.InstancedMesh(geometry,mat,rows.length);
  for(const [i,[color,x,y,z,w,h,d,yaw]] of rows.entries()){
   put(mesh,i,x,y,z,w,h,d,0,yaw,0);mesh.setColorAt(i,col(color));
  }
  mesh.receiveShadow=true;mesh.castShadow=true;estateRight.add(mesh);
 }
 for(const [i,[x,z,w,d,h,yaw]] of lots.entries()){
  const y=ground(x,z);
  const c=Math.cos(yaw),s=Math.sin(yaw);
  function houseBox(color,dx,dy,dz,width,height,depth){
   boxes.push([color,x+c*dx+s*dz,y+dy,z-s*dx+c*dz,width,height,depth,yaw]);
  }
  const lime=['#e5d8b2','#cdbc98','#d5ba91','#e3cca2'][i%4];
  // Bury a narrower rubble footing so a plaster house follows the site without a square podium.
  footing([[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[x+c*a*w*.504+s*b*d*.504,z-s*a*w*.504+c*b*d*.504]),y+.19);
  houseBox(lime,0,h/2-.18,0,w,h+.36,d);
  houseBox('#7b6654',0,h-.16,0,w+.17,.28,d+.16);
  const roofH=w*([.36,.48,.30,.50,.46,.43,.40,.36,.45][i]);
  shingles.push([['#fff1d5','#dfd5c8','#fae5bc','#d2ccbe'][i%4],x,y+h,z,w+.82,roofH,d+.9,yaw]);
  houseBox('#9b846d',w*.27,h+roofH*.5,-d*.16,.53,roofH+.5,.63);
  if(i===0||i===4||i===6){
   const dx=w*.49,dz=d*.18,wingW=w*.59,wingD=d*.67,wingH=h*.65;
   houseBox(lime,dx,wingH*.5-.55,dz,wingW,wingH+1.1,wingD);
   shingles.push(['#eddfca',x+c*dx+s*dz,y+wingH,z-s*dx+c*dz,wingD+.48,wingW*.31,wingW+.64,yaw+Math.PI*.5]);
  }
  for(const tier of h>5?[.29,.72]:[.56]){
   for(const at of [-.32,0,.32]){
    houseBox(i%3===1?'#4a5e57':'#5b554a',w*at,h*tier,d*.5+.045,w*.117,.89,.1);
    houseBox('#b79b76',w*at,h*tier-.48,d*.5+.08,w*.15,.10,.20);
   }
  }
  for(const at of [-.26,.24]){
   houseBox('#55645c',-w*.5-.04,h*.62,d*at,.105,1.04,.78);
   houseBox('#a78057',-w*.5-.09,h*.62-.55,d*at,.22,.14,1.02);
  }
  if(i%3===0){
   houseBox('#7a5a42',w*.1,h*.42,d*.5+.48,w*.65,.24,1.13);
   houseBox('#917154',w*.1,h*.42+.63,d*.5+.97,w*.65,.12,.13);
   for(const at of [-.20,0,.20,.40])houseBox('#7d644d',w*at,h*.42+.33,d*.5+.97,.14,.58,.12);
  }
  for(const at of [-.48,.48])houseBox('#806852',at*w,h*.52,d*.5+.06,.16,h*.94,.14);
 }
 // Bell loggia: daylight stays visible between the four stone columns.
 const tx=64,tz=-125,ty=ground(tx,tz)-4.3,yaw=-.08;
 boxes.push(['#d8c7a4',tx,ty+5,tz,4.2,12,4.35,yaw],['#a0876e',tx,ty+11.1,tz,4.7,.45,4.8,yaw]);
 for(const x of [-1.57,1.57])for(const z of [-1.55,1.55])boxes.push(['#e5cfa8',tx+x,ty+13.1,tz+z,.52,4,.55,yaw]);
 boxes.push(['#a58968',tx,ty+15.19,tz,4.65,.42,4.78,yaw],['#595650',tx,ty+7.5,tz+2.20,.53,2.28,.18,yaw]);
 part(estateRight,round,'#96764b',tx,ty+13.16,tz,.73,.9,.73);
 part(estateRight,new T.ConeGeometry(3.68,5.6,4),'#7c6354',tx,ty+18.10,tz,1,1,1).rotation.y=Math.PI/4+yaw;
 const roofShape=new T.Shape();roofShape.moveTo(-.5,0);roofShape.lineTo(.5,0);roofShape.lineTo(0,1);roofShape.closePath();
 const ridgeRoof=new T.ExtrudeGeometry(roofShape,{depth:1,bevelEnabled:false});ridgeRoof.translate(0,0,-.5);
 // Rooftiles run up each roof slope. A pale gable under the overhang carries its own weathering.
 const roofPos=ridgeRoof.attributes.position,roofNormal=ridgeRoof.attributes.normal,roofUV=ridgeRoof.attributes.uv;
 for(let i=0;i<roofPos.count;i++){
  const end=Math.abs(roofNormal.getZ(i))>.7;
  roofUV.setXY(i,end?roofPos.getX(i)+.5:roofPos.getZ(i)+.5,roofPos.getY(i)*.85);
 }
 // On the visible face of the terrace the road bends twice before it reaches the first houses.
 const lane=new T.CatmullRomCurve3([[27,-58],[29,-66],[32,-73],[38,-74],[43,-71],[47,-72],[46,-79],[41,-83],
  [35,-87],[32,-92],[36,-96],[43,-98],[46,-101],[44,-106],[39,-110],[36,-112.4],[38,-114.35]].map(([x,z])=>V(x,0,z)));
 const pos=[],rgb=[],indices=[],kerbs=[],gravel=col(0),earth=col('#ac946a'),worn=col('#e1c89f'),verge=col('#91a26b');
 const divisions=180,cols=7;
 for(let i=0;i<=divisions;i++){
  const t=i/divisions,p=lane.getPointAt(t),tangent=lane.getTangentAt(t),width=(1.25+.24*Math.sin(t*16))*(.50+.5*T.MathUtils.smoothstep(t,0,.14));
  for(let j=0;j<cols;j++){
   const side=(j-3)/3,x=p.x+tangent.z*width*side,z=p.z-tangent.x*width*side;
   const floor=Math.max(ground(x,z),terraceY(x,z,34+bankOffset,-77,27,30,-5,13));
   pos.push(x,floor+.105,z);
   gravel.copy(earth).lerp(worn,.56+.35*Math.cos((side-.07)*Math.PI*3.1)+.08*brushNoise(x*2,z*2));
   gravel.lerp(verge,.52*T.MathUtils.smoothstep(Math.abs(side),.74,1));rgb.push(gravel.r,gravel.g,gravel.b);
   if(i&&j){const k=i*cols+j;indices.push(k-cols-1,k,k-cols,k-cols-1,k-1,k);}
   if(j===0&&i%2===0&&((t>.36&&t<.45)||(t>.74&&t<.86)))kerbs.push(['#b4ab91',x,floor-.19,z,.33,.62,.82,Math.atan2(tangent.x,tangent.z)]);
  }
 }
 const ribbonGeo=new T.BufferGeometry();ribbonGeo.setAttribute('position',new T.Float32BufferAttribute(pos,3));ribbonGeo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));ribbonGeo.setIndex(indices);ribbonGeo.computeVertexNormals();
 estateRight.add(new T.Mesh(ribbonGeo,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:1})));
 // Columnar evergreens mark field boundaries, leaving the village facades and path open.
 for(const [x,z] of [[43,-125],[45,-128],[46,-132],[51,-137],[62,-138],[78,-120],[80,-115],[75,-100],[71,-97],[67,-95],[62,-95],[37,-103]]){
  const h=4.7+2.9*hash(x*31+z),w=.69+.31*hash(z*x);
  cypresses.push(['#486748',x,ground(x,z)+h*.48,z,w,h*.54,w*.87,hash(z)*tau]);
 }
 for(let i=0;i<22;i++){
  const a=.3+i*.255,x=hillX+(rx-2.3)*Math.cos(a),z=hillZ+(rz-3.1)*Math.sin(a);
  if(x<35||z> -91)continue;
  const h=1.8+hash(i*17+120)*2;
  cypresses.push(['#71825c',x,ground(x,z)+h*.31,z,2.5,h*.69,2.1,hash(i)*tau]);
 }
 const footGeo=new T.BufferGeometry();footGeo.setAttribute('position',new T.Float32BufferAttribute(stonePos,3));
 footGeo.setAttribute('uv',new T.Float32BufferAttribute(stoneUV,2));footGeo.setIndex(stoneIndices);footGeo.computeVertexNormals();
 const masonry=new T.Mesh(footGeo,stoneWall);masonry.castShadow=masonry.receiveShadow=true;estateRight.add(masonry);
 pieces(box,[...boxes,...kerbs],material('#ffffff'));pieces(ridgeRoof,shingles,[stationLime,tiledRoof]);pieces(round,cypresses,material('#ffffff'));
}


// Render the same five Blender mesh batches used for the architectural study.
const abbeySrc='./assets/citadel.mesh.gz',abbeyBlob=abbeySrc.startsWith('./')?(window.__preFetch?.has(abbeySrc)?await window.__preFetch.get(abbeySrc):await(await fetch(abbeySrc)).blob()):new Blob([decodeBytes(abbeySrc)]),abbeyStream=abbeyBlob.stream().pipeThrough(new DecompressionStream('gzip'));
const abbeyBatches=await new Response(abbeyStream).json();
// The original postal keep forms the lower eastern ward of the new hilltop complex.
for(const old of fort.children){
 if(old===ledge||old===sill||old.geometry?.type==='IcosahedronGeometry'&&old.scale.x>=20)continue;
 old.position.set(old.position.x*.70+11,22+(old.position.y-22)*.68,old.position.z*.70+2);
 old.scale.multiplyScalar(.70);
}
const abbey=new T.Group();abbey.name='Western postal belfries and arcade';fort.add(abbey);
const abbeyStone=new T.MeshStandardMaterial({color:'#e2dfc9',map:bridgeAlbedo,normalMap:stoneNormal,normalScale:new T.Vector2(.76,.76),roughnessMap:stoneRough,roughness:.90});
const carvedStone=abbeyStone.clone();carvedStone.color.set('#fff4dc');carvedStone.normalScale.setScalar(.42);
// Meter-scale bedding remains legible at riding distance. Derivatives fade subpixel joints.
abbeyStone.onBeforeCompile=shader=>{
 shader.vertexShader='varying vec3 quarryPos;varying vec3 quarryN;varying vec2 quarryUv;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n quarryPos=position;quarryN=normalize(normal);quarryUv=uv;');
 shader.fragmentShader='varying vec3 quarryPos;varying vec3 quarryN;varying vec2 quarryUv;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  vec2 block=quarryUv/vec2(2.85,1.14);
  block.x+=.5*mod(floor(block.y),2.);
  vec2 grid=fract(block),edge=min(grid,1.-grid);
  vec2 footprint=max(fwidth(quarryUv)/vec2(2.85,1.14),vec2(.001));
  vec2 cut=1.-smoothstep(vec2(.012),vec2(.029)+footprint,edge);
  float joint=max(cut.x/(1.+18.*footprint.x),cut.y/(1.+18.*footprint.y));
  float mineral=sin(dot(floor(block),vec2(11.7,4.1)))*.11/(1.+3.*max(footprint.x,footprint.y));
  float damp=(1.-smoothstep(4.,21.,quarryPos.y))*(.65+.35*sin(quarryPos.x*.31+quarryPos.z*.12));
  float verticalSeep=.5+.5*sin(quarryPos.x*.79+quarryPos.z*.63+1.6*sin(quarryPos.x*.31+quarryPos.z*.28));
  float runoff=smoothstep(.54,.94,verticalSeep)*(.22+.78*damp)*(.74+.26*sin(quarryPos.y*.43));
  // Subtle cathedral stone edge-wear & cornice highlight
  float stoneWear=smoothstep(.03,.18,length(dFdx(quarryN))+length(dFdy(quarryN)))*.22;
  diffuseColor.rgb*=mix(vec3(1.),vec3(.70,.78,.72),runoff);
  diffuseColor.rgb*=mix(vec3(1.10,1.04,.96),vec3(.65,.74,.64),damp)*(1.+mineral-.32*joint);
  diffuseColor.rgb+=vec3(stoneWear*.14);`);
};
const abbeyCopper=new T.MeshPhysicalMaterial({color:'#4c7a7c',metalness:.46,roughness:.36,clearcoat:.28,clearcoatRoughness:.38});
abbeyCopper.onBeforeCompile=shader=>{
 shader.vertexShader='varying vec3 copP;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n copP=position;');
 shader.fragmentShader='varying vec3 copP;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  float patina=smoothstep(24.,58.,copP.y);
  float seam=1.-smoothstep(.05,.18,abs(fract(copP.x*1.8+copP.z*1.8)-.5));
  vec3 agedBronze=vec3(.24,.34,.34),verdigris=vec3(.44,.76,.72);
  diffuseColor.rgb=mix(agedBronze,verdigris,.45+.55*patina)*(1.-.14*seam);`);
};
abbeyCopper.customProgramCacheKey=()=>'abbey-verdigris-copper';
const abbeyPalette={ashlar:abbeyStone,trim:carvedStone,shadow:material('#457077'),
 copper:abbeyCopper,
 gold:new T.MeshStandardMaterial({color:'#e2b85e',metalness:.86,roughness:.22})};
for(const mat of Object.values(abbeyPalette))mat.vertexColors=true;
for(const [key,[positions,normals,uvs,occlusion]] of Object.entries(abbeyBatches)){
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(Float32Array.from(new Int16Array(decodeBytes(positions).buffer),n=>n/128),3));
 geometry.setAttribute('normal',new T.Int8BufferAttribute(new Int8Array(decodeBytes(normals).buffer),3,true));
 geometry.setAttribute('uv',new T.Float32BufferAttribute(Float32Array.from(new Int16Array(decodeBytes(uvs).buffer),n=>n/96),2));
 const shade=decodeBytes(occlusion),rgb=new Uint8Array(shade.length*3);
 for(let i=0;i<shade.length;i++)rgb.fill(shade[i],i*3,i*3+3);
 geometry.setAttribute('color',new T.Uint8BufferAttribute(rgb,3,true));
 const mesh=new T.Mesh(geometry,abbeyPalette[key]);mesh.name='Belfry '+key;mesh.receiveShadow=true;mesh.castShadow=true;abbey.add(mesh);
}

// Spruce groups grow on the existing western slopes, with gaps around the arches.
{
 const ground=[castleHillside,...castleEstate.children.filter(m=>m.geometry===bluff)];
 castleEstate.updateWorldMatrix(true,true);
 const ray=new T.Raycaster(),down=V(0,-1,0),roots=[];
 for(let i=0;i<115;i++){
  const cluster=i%9,n=i*59+73,along=(cluster+.42)/9;
  const x=fort.position.x-16-37*along+(cluster%2?1:-1)*(8+5*hash(n))+6*(hash(n+1)-.5);
  const z=fort.position.z+15+98*along+11*(hash(n+2)-.5);
  ray.set(V(x,60,z),down);const groundHit=ray.intersectObjects(ground,false)[0];
  if(groundHit&&groundHit.point.y>-.45)roots.push([x,groundHit.point.y-.22,z,3.8+4.1*hash(n+3)]);
 }
 const pos=[],tints=[],idx=[],c=col(0),dark=col('#324f48'),light=col('#82916b');
 for(let tier=0;tier<7;tier++){
  const top=.44+tier*.091,base=.09+tier*.108,radius=.253*(1-tier*.127);
  for(let j=0;j<13;j++){
   const n=tier*41+j*11,a=j*tau/13+tier*.75,r=radius*(.72+.37*hash(n)),h=base+.077*hash(n+2);
   const first=pos.length/3;
   for(const [width,dist,y,shade] of [[-.20,.65,h+.073,.36],[0,1,h,.40],[.20,.65,h+.064,.53],[.02,.20,top-.033,.67],[0,0,top,.45]]){
    pos.push(Math.sin(a+width)*dist*r,y,Math.cos(a+width)*dist*r);
    c.copy(dark).lerp(light,shade*.67+.16*hash(n+7));tints.push(c.r,c.g,c.b);
   }
   idx.push(first,first+1,first+3,first+1,first+2,first+3,first,first+3,first+4,first+2,first+4,first+3);
  }
 }
 const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(pos,3));geom.setAttribute('color',new T.Float32BufferAttribute(tints,3));geom.setIndex(idx);geom.computeVertexNormals();
 const cNm=geom.attributes.normal;
 for(let i=0;i<cNm.count;i++){
  const sn=V(pos[i*3],pos[i*3+1]*.45+.34,pos[i*3+2]).normalize();
  cNm.setXYZ(i,T.MathUtils.lerp(cNm.getX(i),sn.x,.66),T.MathUtils.lerp(cNm.getY(i),sn.y,.66),T.MathUtils.lerp(cNm.getZ(i),sn.z,.66));
 }
 const cNeedleMat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 cNeedleMat.onBeforeCompile=shader=>{
  shader.uniforms.gSunDir=grassSunDir;shader.uniforms.gSunCol=grassSunCol;shader.uniforms.uTime=grassClock;
  shader.vertexShader='uniform float uTime;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n transformed.x+=sin(uTime*1.3+instanceMatrix[3].x*.22+instanceMatrix[3].z*.18)*position.y*position.y*.035;');
  shader.fragmentShader='uniform vec3 gSunDir,gSunCol;\n'+shader.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
   vec3 vDir=normalize(vViewPosition),sunV=normalize((viewMatrix*vec4(gSunDir,0.)).xyz);
   float sss=pow(max(1e-4,dot(vDir,-normalize(sunV+normal*.25))),2.5);
   reflectedLight.directDiffuse+=diffuseColor.rgb*gSunCol*vec3(.36,.42,.14)*sss;`);
 };
 cNeedleMat.customProgramCacheKey=()=>'citadel-spruce-sss-v2';
 const needles=new T.InstancedMesh(geom,cNeedleMat,roots.length);
 const bark=new T.InstancedMesh(cyl,material('#675946'),roots.length);
 roots.forEach(([x,y,z,h],i)=>{put(needles,i,x,y,z,h,h,h,0,i*2.4);put(bark,i,x,y+h*.38,z,h*.023,h*.76,h*.023);});
 castleEstate.add(bark,needles);
}

// Chapters 2 & 3 of the 2160 m Three-World Alpine Postal Grand Tour:
// Chapter 1 (windmills/citadel): Storybook Studio Ghibli × BotW European Valley.
// Chapter 2 (aqueductEstate -> "云岚古道"): Ghost of Tsushima Oriental Highland — Five-Story Pagoda & Castle Keep (left), Vermilion Torii, Cliff Waterfall & Lantern Pavilion + Crimson Maples (right).
// Chapter 3 (lighthouseEstate -> "布里吉斯湾"): Death Stranding Icelandic Bridges Expedition — Brutalist Distribution Center, Chiral Relay Towers & Sci-Fi Beacon (left), Concrete Y-Pier Elevated Highway Viaduct with Cyan Holo-Pylons, Hexagonal Timefall Shelters & Glacial Lake Vessel (right).
const aqueductEstate=new T.Group(),lighthouseEstate=new T.Group();
scene.add(aqueductEstate,lighthouseEstate);

// Meter-scale coursed ashlar & stone fortification masonry shader (zero UV stretching).
const romanAshlarMat=new T.MeshStandardMaterial({color:'#cfc8b8',normalMap:rockNor,normalScale:new T.Vector2(.62,.62),roughnessMap:rockRough,roughness:.94});
romanAshlarMat.onBeforeCompile=shader=>{
 shader.vertexShader='varying vec3 romP;varying vec3 romN;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n romP=(modelMatrix*vec4(position,1.)).xyz-modelMatrix[3].xyz;romN=normal;');
 shader.fragmentShader='varying vec3 romP;varying vec3 romN;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  vec2 stoneCoord=vec2((abs(romN.x)>.6?romP.z:romP.x)*.78,romP.y*1.05);
  vec2 blk=stoneCoord/vec2(1.45,.68);
  blk.x+=.5*mod(floor(blk.y),2.);
  vec2 gr=fract(blk),ed=min(gr,1.-gr);
  vec2 fw=max(fwidth(blk),vec2(.002));
  vec2 cut=1.-smoothstep(vec2(.018),vec2(.045)+fw,ed);
  float joint=max(cut.x/(1.+14.*fw.x),cut.y/(1.+14.*fw.y));
  float blockTint=sin(dot(floor(blk),vec2(12.7,5.3)))*.095;
  float damp=smoothstep(6.,-1.,romP.y)*(.55+.45*sin(romP.x*.42+romP.z*.31));
  diffuseColor.rgb*=mix(vec3(1.04,1.01,.96),vec3(.62,.68,.60),damp*.68)*(1.+blockTint-.32*joint);`);
};
romanAshlarMat.customProgramCacheKey=()=>'ishigaki-stone-coursed';

// Brutalist weathered board-formed poured concrete shader (Death Stranding Kojima-grade tie-rod holes, rain streaks, edge wear & moss!)
const bridgesConcreteMat=new T.MeshStandardMaterial({color:'#7d8689',normalMap:rockNor,normalScale:new T.Vector2(.46,.46),roughnessMap:rockRough,roughness:.84,metalness:.08});
bridgesConcreteMat.onBeforeCompile=shader=>{
 shader.vertexShader='varying vec3 bcP;varying vec3 bcN;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n bcP=(modelMatrix*vec4(position,1.)).xyz-modelMatrix[3].xyz;bcN=normalize(normal);');
 shader.fragmentShader='varying vec3 bcP;varying vec3 bcN;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  float panelY=1.-smoothstep(.018,.055,min(fract(bcP.y*.42),1.-fract(bcP.y*.42)));
  float panelX=1.-smoothstep(.014,.042,min(fract((bcP.x+bcP.z)*.24),1.-fract((bcP.x+bcP.z)*.24)));
  // Brutalist formwork tie-rod recess holes grid!
  vec2 boltUv=fract(vec2((bcP.x+bcP.z)*.48,bcP.y*.42))-.5;
  float boltHole=1.-smoothstep(.035,.075,length(boltUv));
  float streak=smoothstep(.42,.95,.5+.5*sin(bcP.x*1.8+bcP.z*1.5+sin(bcP.y*.36)))*smoothstep(12.,1.,bcP.y);
  float damp=smoothstep(7.,-2.,bcP.y)*.42+streak*.24;
  float edgeWear=smoothstep(.03,.20,length(dFdx(bcN))+length(dFdy(bcN)))*.24;
  float topMoss=smoothstep(.65,.92,bcN.y)*(.45+.55*sin(bcP.x*.8+bcP.z*.7));
  vec3 cCol=diffuseColor.rgb*mix(vec3(1.03,1.05,1.06),vec3(.52,.58,.62),damp)*(1.-.20*max(panelY,panelX)-.38*boltHole)+vec3(edgeWear*.16);
  diffuseColor.rgb=mix(cCol,vec3(.24,.34,.20),topMoss*.38);`);
};
bridgesConcreteMat.customProgramCacheKey=()=>'bridges-brutalist-concrete-v2';

// Industrial black-and-yellow hazard stripe trim texture for Bridges Highway deck & bunkers!
const hazardBandTex=brushTexture(256,64,(g,w,h)=>{
 g.fillStyle='#242a2c';g.fillRect(0,0,w,h);
 g.fillStyle='#d8a228';
 for(let x=-64;x<w+64;x+=36){g.beginPath();g.moveTo(x,h);g.lineTo(x+18,h);g.lineTo(x+38,0);g.lineTo(x+20,0);g.closePath();g.fill();}
});
hazardBandTex.wrapS=hazardBandTex.wrapT=T.RepeatWrapping;hazardBandTex.repeat.set(8,1);
const hazardBandMat=new T.MeshStandardMaterial({map:hazardBandTex,roughness:.62,metalness:.22});

// Dark Icelandic volcanic basalt rock material for Chapter 3 cliffs (Poly Haven CC0 cliff_side + edge wear + dark moss!)
const basaltDiff=cliffDiff.clone(),basaltNor=cliffNor.clone();
basaltDiff.repeat.set(1.6,1.6);basaltDiff.needsUpdate=true;
basaltNor.repeat.set(1.6,1.6);basaltNor.needsUpdate=true;
const basaltRockMat=new T.MeshStandardMaterial({color:'#4c565c',map:basaltDiff,normalMap:basaltNor,normalScale:new T.Vector2(1.42,1.42),roughnessMap:rockRough,roughness:.88});
basaltRockMat.onBeforeCompile=shader=>{
 shader.vertexShader='varying vec3 bsN;varying vec3 bsP;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n bsN=normalize(normal);bsP=position;');
 shader.fragmentShader='varying vec3 bsN;varying vec3 bsP;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  float bL=dot(diffuseColor.rgb,vec3(.30,.59,.11));
  vec3 bCol=vec3(bL)*vec3(.44,.52,.58);
  float bWear=smoothstep(.04,.22,length(dFdx(bsN))+length(dFdy(bsN)))*.22;
  float bMoss=smoothstep(.48,.84,bsN.y+.20*sin(bsP.x*4.+bsP.z*4.));
  diffuseColor.rgb=mix(bCol+vec3(bWear*.14),vec3(.22,.34,.18)*(.75+bL*.5),bMoss*.62);`);
};
basaltRockMat.customProgramCacheKey=()=>'iceland-basalt-cliff-v2';

// Oriental & Sci-Fi shared architectural materials (upgraded with Poly Haven CC0 roof tile normal & lacquered sheen!)
const cutTrimMat=new T.MeshStandardMaterial({color:'#e5dcc8',normalMap:rockNor,normalScale:new T.Vector2(.32,.32),roughnessMap:rockRough,roughness:.88});
const agedCopperMat=new T.MeshPhysicalMaterial({color:'#3d6060',metalness:.46,roughness:.38,clearcoat:.25});
const warmBrassMat=new T.MeshStandardMaterial({color:'#dfb454',metalness:.82,roughness:.24});
const darkIronMat=new T.MeshStandardMaterial({color:'#2d3538',metalness:.74,roughness:.34});
const bridgesAlloyMat=new T.MeshStandardMaterial({color:'#5a666a',metalness:.78,roughness:.28});
const shelterGlassMat=new T.MeshPhysicalMaterial({color:'#1d363e',roughness:.08,metalness:.22,clearcoat:1,clearcoatRoughness:.05,envMapIntensity:1.65});
const vermilionMat=new T.MeshPhysicalMaterial({color:'#bd3426',roughness:.54,metalness:.06,clearcoat:.36,clearcoatRoughness:.34});
const cedarDarkMat=new T.MeshStandardMaterial({color:'#4c3629',map:grainOak,normalMap:oakBeamNor,normalScale:new T.Vector2(.55,.55),roughness:.82});
const orientalRoofNor=roofNor.clone();orientalRoofNor.repeat.set(2.8,2.4);orientalRoofNor.needsUpdate=true;
const orientalTileMat=new T.MeshPhysicalMaterial({color:'#37434b',normalMap:orientalRoofNor,normalScale:new T.Vector2(1.22,1.22),roughness:.58,metalness:.18,clearcoat:.42,clearcoatRoughness:.28});
const plasterWhiteMat=new T.MeshStandardMaterial({color:'#f2ead8',map:limewash,bumpMap:limewash,bumpScale:.024,roughness:.90});
plasterWhiteMat.onBeforeCompile=shader=>{
 shader.vertexShader='varying vec3 plP;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n plP=position;');
 shader.fragmentShader='varying vec3 plP;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  float eaveAO=1.-smoothstep(.35,.50,plP.y)*.22;
  float baseDamp=1.-smoothstep(-.50,-.28,plP.y)*.16;
  diffuseColor.rgb*=eaveAO*baseDamp;`);
};
plasterWhiteMat.customProgramCacheKey=()=>'oriental-plaster-ao';

// Glowing Bridges electric-cyan holographic beacon & pylon material (calibrated for rich AgX neon glow!)
const bridgesCyanMat=new T.MeshStandardMaterial({color:'#053e48',emissive:'#00dcff',emissiveIntensity:1.15,roughness:.18,metalness:.15});
const bridgesAmberMat=new T.MeshStandardMaterial({color:'#4c2905',emissive:'#ff9c1a',emissiveIntensity:1.05,roughness:.22});

// Feathery 7-tier × 13-frond drooping alpine spruces with backlit chlorophyll SSS.
function buildConiferSet(parent,roots,darkHex='#2b4a42',midHex='#456a4d',lightHex='#829666'){
 const pos=[],rgb=[],idx=[],c=col(0),dark=col(darkHex),mid=col(midHex),light=col(lightHex);
 for(let tier=0;tier<7;tier++){
  const top=.44+tier*.091,base=.09+tier*.108,radius=.268*(1-tier*.125);
  for(let j=0;j<13;j++){
   const n=tier*41+j*11,a=j*tau/13+tier*.75,r=radius*(.72+.37*hash(n)),h=base+.077*hash(n+2);
   const first=pos.length/3;
   for(const [width,dist,y,shade] of [[-.20,.65,h+.073,.34],[0,1,h,.38],[.20,.65,h+.064,.52],[.02,.20,top-.033,.68],[0,0,top,.46]]){
    pos.push(Math.sin(a+width)*dist*r,y,Math.cos(a+width)*dist*r);
    c.copy(dark).lerp(mid,.35+.3*tier/6).lerp(light,shade*.62+.16*hash(n+7));rgb.push(c.r,c.g,c.b);
   }
   idx.push(first,first+1,first+3,first+1,first+2,first+3,first,first+3,first+4,first+2,first+4,first+3);
  }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
 geo.setIndex(idx);geo.computeVertexNormals();
 const norm=geo.attributes.normal;
 for(let i=0;i<norm.count;i++){
  const n=V(pos[i*3],pos[i*3+1]*.45+.32,pos[i*3+2]).normalize();
  norm.setXYZ(i,T.MathUtils.lerp(norm.getX(i),n.x,.65),T.MathUtils.lerp(norm.getY(i),n.y,.65),T.MathUtils.lerp(norm.getZ(i),n.z,.65));
 }
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 mat.onBeforeCompile=shader=>{
  shader.uniforms.gSunDir=grassSunDir;shader.uniforms.gSunCol=grassSunCol;shader.uniforms.uTime=grassClock;shader.uniforms.chapterMix=mountainU.mChapter;
  shader.vertexShader='uniform float uTime;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n transformed.x+=sin(uTime*1.35+instanceMatrix[3].x*.18+instanceMatrix[3].z*.16)*position.y*position.y*.038;');
  shader.fragmentShader='uniform vec3 gSunDir,gSunCol,chapterMix;\n'+shader.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
   vec3 vDir=normalize(vViewPosition),sunV=normalize((viewMatrix*vec4(gSunDir,0.)).xyz);
   float sss=pow(max(1e-4,dot(vDir,-normalize(sunV+normal*.25))),2.6);
   float wetRim=pow(max(1e-4,1.-abs(dot(normal,vDir))),2.5)*chapterMix.z;
   reflectedLight.directDiffuse+=diffuseColor.rgb*(gSunCol*vec3(.34,.40,.14)*sss+vec3(.34,.50,.48)*wetRim);`);
 };
 mat.customProgramCacheKey=()=>'alpine-spruce-sss-v2-'+darkHex;
 const leaves=new T.InstancedMesh(geo,mat,roots.length);
 const hillBarkMat=new T.MeshStandardMaterial({color:'#6b5a49',map:barkDiff,normalMap:barkNor,normalScale:new T.Vector2(1.1,1.1),roughness:.94});
 const trunks=new T.InstancedMesh(cyl,hillBarkMat,roots.length);
 roots.forEach(([x,y,z,h],i)=>{
  put(leaves,i,x,y,z,h,h,h,0,hash(i*47+9)*tau);
  put(trunks,i,x,y+h*.36,z,h*.026,h*.72,h*.026);
 });
 leaves.castShadow=leaves.receiveShadow=true;trunks.castShadow=true;
 parent.add(trunks,leaves);
}

// Crimson & golden autumn Japanese bonsai-tiered maple trees for Chapter 2 (Ghost of Tsushima highland signature!)
function buildMapleGrove(parent,spots){
 const mat=new T.MeshStandardMaterial({map:mapleLeafAtlas,vertexColors:true,alphaTest:.28,alphaToCoverage:true,side:T.DoubleSide,roughness:.92,metalness:0,envMapIntensity:.22});
 mat.onBeforeCompile=shader=>{
  shader.uniforms.gSunDir=grassSunDir;shader.uniforms.gSunCol=grassSunCol;shader.uniforms.uTime=grassClock;
  shader.vertexShader='uniform float uTime;varying float hmH;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   hmH=clamp((position.y-2.0)/2.9,0.,1.);
   transformed.x+=sin(uTime*1.5+instanceMatrix[3].x*.2+instanceMatrix[3].z*.15)*.14*hmH;`);
  shader.fragmentShader='uniform vec3 gSunDir,gSunCol;varying float hmH;\n'+shader.fragmentShader
   .replace('#include <color_fragment>',`#include <color_fragment>
    diffuseColor.rgb*=mix(vec3(.38,.12,.14),vec3(1.18,1.08,.92),smoothstep(.1,.92,hmH));`)
   .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
    vec3 vDir=normalize(vViewPosition),sunV=normalize((viewMatrix*vec4(gSunDir,0.)).xyz);
    float sss=pow(max(1e-4,dot(vDir,-normalize(sunV+normal*.25))),2.3);
    reflectedLight.directDiffuse+=diffuseColor.rgb*gSunCol*vec3(.88,.34,.08)*sss;`);
 };
 mat.customProgramCacheKey=()=>'tsushima-bonsai-maple-sss-v2';
 const hillCedarMat=new T.MeshStandardMaterial({color:'#5a463a',map:barkDiff,normalMap:barkNor,normalScale:new T.Vector2(1.2,1.2),roughness:.92});
 const crowns=new T.InstancedMesh(ch2MapleCrownGeo,mat,spots.length);
 const trunks=new T.InstancedMesh(ch2MapleTrunkGeo,hillCedarMat,spots.length);
 const mapCols=[col('#d83222'),col('#ee5c20'),col('#f2a224'),col('#be2420')];
 spots.forEach(([x,y,z,sc],i)=>{
  const yaw=hash(i*31)*tau,s=sc*1.35;
  put(trunks,i,x,y-.12,z,s,s,s,0,yaw,0);
  put(crowns,i,x,y-.12,z,s,s,s,0,yaw,0);
  crowns.setColorAt(i,mapCols[i%mapCols.length]);
 });
 crowns.castShadow=crowns.receiveShadow=true;trunks.castShadow=true;
 parent.add(trunks,crowns);
}

// Sculpted curved upturned Oriental eave roof helper (creates authentic flared corner pagoda/temple silhouettes!).
function makeCurvedEaveRoof(wBase,wTop,h,dBase,dTop,flare=.42){
 const pos=[],uv=[],idx=[],seg=6;
 const corners=[[1,1],[-1,1],[-1,-1],[1,-1]];
 for(let f=0;f<4;f++){
  const [ax,az]=corners[f],[bx,bz]=corners[(f+1)%4];
  for(let j=0;j<=seg;j++){
   const v=j/seg; // 0 = eaves bottom, 1 = upper neck
   const curve=Math.pow(1-v,1.85);
   const rw=T.MathUtils.lerp(wBase,wTop,v)+flare*curve;
   const rd=T.MathUtils.lerp(dBase,dTop,v)+flare*curve;
   const y=v*h+flare*.38*curve*curve;
   for(let i=0;i<=seg;i++){
    const u=i/seg,edge=Math.abs(u-.5)*2;
    const tipLift=edge*edge*curve*flare*.52;
    const x=T.MathUtils.lerp(ax,bx,u)*rw*.5,z=T.MathUtils.lerp(az,bz,u)*rd*.5;
    pos.push(x,y+tipLift,z);uv.push(u*3,v*2);
    if(j&&i){const base=f*(seg+1)*(seg+1)+j*(seg+1)+i;idx.push(base-(seg+1)-1,base-(seg+1),base,base-(seg+1)-1,base,base-1);}
   }
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 g.setIndex(idx);g.computeVertexNormals();
 return g;
}

// Sculpted hillside boulders & dry terraces.
function buildHillsideRocks(parent,spots,mat=castleCrag.material){
 const inst=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),mat,spots.length);
 spots.forEach(([x,y,z,sx,sy,sz,ry],i)=>put(inst,i,x,y,z,sx,sy,sz,.08*Math.sin(i),ry,.1*Math.cos(i)));
 inst.castShadow=inst.receiveShadow=true;parent.add(inst);
}

function buildDryTerrace(parent,hills,hillYFn,runs){
 const pos=[],uv=[],rgb=[],idx=[];
 for(const [cx,cz,len,rise,ang] of runs){
  const segs=Math.ceil(len*1.2),ca=Math.cos(ang),sa=Math.sin(ang);
  for(let i=0;i<=segs;i++){
   const u=i/segs,along=(u-.5)*len,curve=.85*Math.sin(u*Math.PI);
   const x=cx+ca*along-sa*curve,z=cz+sa*along+ca*curve;
   const y=hillYFn(hills,x,z),cap=rise*(.5+.5*Math.sin(Math.PI*u));
   const base=pos.length/3;
   for(const [off,h,sh] of [[.25,y-.45,.62],[.15,y+cap,.94],[-.35,y+cap+.04,1.12],[-.48,y-.25,.76]]){
    const px=x-sa*off,pz=z+ca*off;
    pos.push(px,h,pz);uv.push(along*.4,h*.4);rgb.push(sh,sh,sh*.96);
   }
   if(i)for(let k=0;k<3;k++)idx.push(base-4+k,base+k,base+1+k,base-4+k,base+1+k,base-3+k);
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.setIndex(idx);g.computeVertexNormals();
 const m=new T.Mesh(g,romanAshlarMat);m.castShadow=m.receiveShadow=true;parent.add(m);
}

function addPennant(parent,x,y,z,len=3.2,h=.85,hex='#b45242'){
 part(parent,cyl,'#715c4e',x,y+1.2,z,.09,2.8,.09);
 const g=new T.PlaneGeometry(len,h,8,2);g.translate(len*.5,0,0);
 const m=new T.Mesh(g,new T.MeshStandardMaterial({color:hex,roughness:.92,side:T.DoubleSide}));
 m.position.set(x,y+2.2,z);parent.add(m);flags.push(m);
}

const beaconGlowMats=[];
let lighthouseRotor=null,lighthouseBeamMat=null,aqueductWaterMat=null,lakeWaterMat=null,aqWaterfallMat=null,lakeSailboat=null,bridgesRadar=null;

// =========================================================================
// CHAPTER 2 ("云岚古道"): GHOST OF TSUSHIMA ORIENTAL HIGHLAND WORLD
// Left: Five-Story Dark-Tiled Pagoda (五重塔) + Stepped Castle Keep (天守阁) on Stone Ishigaki Bastion.
// Right: Vermilion Mountain Torii Gate (朱红鸟居), Cliff Waterfall & Lantern Viewing Pavilion (悬崖驿亭) + Crimson Maple Groves!
// Strictly |x| >= 35 m for 100% road clearance on every bend.
// =========================================================================
{
 const rightHills=[[66,-5,-72,30,15,32],[76,-5,-128,34,21,36],[60,-5,-164,26,14,26]];
 const leftHills=[[-68,-5,-138,34,23,36],[-58,-4,-92,24,13,24],[-82,-5,-172,30,19,28]];
 for(const [x,y,z,rx,ry,rz] of rightHills){const m=new T.Mesh(bluff,rightBluffMat);m.position.set(x,y,z);m.scale.set(rx,ry,rz);m.receiveShadow=true;aqueductEstate.add(m);}
 for(const [x,y,z,rx,ry,rz] of leftHills){const m=new T.Mesh(bluff,castleBluffMat);m.position.set(x,y,z);m.scale.set(rx,ry,rz);m.receiveShadow=true;aqueductEstate.add(m);}
 const hillY=(hills,x,z)=>{
  let best=-4;
  for(const [cx,cy,cz,rx,ry,rz] of hills){
   const q=1-((x-cx)/rx)**2-((z-cz)/rz)**2;
   if(q>0)best=Math.max(best,cy+ry*Math.sqrt(q));
  }
  return best;
 };

 buildDryTerrace(aqueductEstate,rightHills,hillY,[[50,-66,16,1.1,.28],[58,-102,18,1.2,.24]]);
 buildDryTerrace(aqueductEstate,leftHills,hillY,[[-54,-118,17,1.2,-.32],[-68,-112,14,1.1,-.18]]);
 const ch2Rocks=[];
 for(let i=0;i<22;i++){
  const left=i<11,hs=left?leftHills:rightHills,h=hs[i%hs.length],a=hash(i*53+9)*tau,r=.45+.42*hash(i*71);
  const rx=h[0]+Math.cos(a)*h[3]*r,rz=h[2]+Math.sin(a)*h[5]*r;
  if(Math.abs(rx)<36)continue;
  ch2Rocks.push([rx,hillY(hs,rx,rz)-.35,rz,2.2+hash(i*17)*2.6,1.1+hash(i*23)*1.4,2.0+hash(i*31)*2.4,a]);
 }
 buildHillsideRocks(aqueductEstate,ch2Rocks);

 // Warm glowing paper-lantern / shoji window material wired to dusk/night glow!
 const shojiGlowMat=new T.MeshStandardMaterial({color:'#ffe5aa',emissive:'#ff9d36',emissiveIntensity:.35,roughness:.5});
 beaconGlowMats.push([shojiGlowMat,.22,2.4]);

 // --- LEFT: Five-Story Oriental Pagoda (五重塔) + Stepped White-Plaster Castle Keep (天守阁) ---
 const tsushimaRidge=new T.Group(),tx=-64,tz=-136,ty=hillY(leftHills,tx,tz)-.6;
 tsushimaRidge.position.set(tx,ty,tz);tsushimaRidge.rotation.y=.26;aqueductEstate.add(tsushimaRidge);

 // Tapered Ishigaki (石垣) stone fortress foundation supporting both Pagoda and Castle Keep
 const baseWall=new T.Mesh(new T.CylinderGeometry(16.5,20.8,9.5,4),romanAshlarMat);
 baseWall.position.set(-4.5,-2.8,0);baseWall.rotation.y=Math.PI/4;baseWall.scale.set(1.25,1,.88);
 baseWall.castShadow=baseWall.receiveShadow=true;tsushimaRidge.add(baseWall);
 const baseRim=new T.Mesh(box,plasterWhiteMat);baseRim.position.set(-4.5,2.25,0);baseRim.scale.set(27.5,.85,18.8);tsushimaRidge.add(baseRim);

 // 1. Towering Five-Story Pagoda (五重塔) at local (3.5, 2.6, 1.5)
 const pagoda=new T.Group();pagoda.position.set(3.8,2.6,1.5);tsushimaRidge.add(pagoda);
 const pgBase=new T.Mesh(box,romanAshlarMat);pgBase.position.y=1.1;pgBase.scale.set(9.4,2.2,9.4);pagoda.add(pgBase);
 let curY=2.2;
 for(let tier=0;tier<5;tier++){
  const w=7.4-tier*.78,h=4.6-tier*.24,eaveW=w+3.8-tier*.28,eaveH=1.95-tier*.08;
  // Core shoji plaster walls + vermilion corner & center pillars + balcony rail
  const core=new T.Mesh(box,plasterWhiteMat);core.position.y=curY+h*.5;core.scale.set(w*.84,h,w*.84);
  core.castShadow=core.receiveShadow=true;pagoda.add(core);
  for(const sx of [-1,1])for(const sz of [-1,1]){
   const colP=new T.Mesh(cyl,vermilionMat);colP.position.set(sx*w*.44,curY+h*.5,sz*w*.44);colP.scale.set(.24,h+.1,.24);pagoda.add(colP);
  }
  // Glowing warm shoji door/windows facing BOTH front and flanks + bronze wind-bells (futaku) hanging under eave corners!
  const win=new T.Mesh(box,shojiGlowMat);win.position.set(0,curY+h*.46,w*.43);win.scale.set(w*.36,h*.56,.16);pagoda.add(win);
  const winSide=new T.Mesh(box,shojiGlowMat);winSide.position.set(w*.43,curY+h*.46,0);winSide.scale.set(.16,h*.52,w*.34);pagoda.add(winSide);
  // Vermilion balcony rail around each story
  const rail=new T.Mesh(box,vermilionMat);rail.position.y=curY+.55;rail.scale.set(w*1.04,.35,w*1.04);pagoda.add(rail);
  // Sweeping curved upturned dark-clay tiled pagoda eave roof!
  const roofGeo=makeCurvedEaveRoof(eaveW,w*.76,eaveH,eaveW,w*.76,.65-tier*.06);
  const roofM=new T.Mesh(roofGeo,orientalTileMat);roofM.position.y=curY+h-.25;roofM.castShadow=true;pagoda.add(roofM);
  for(const sx of [-1,1])for(const sz of [-1,1]){
   const bell=new T.Mesh(new T.ConeGeometry(.18,.42,6),warmBrassMat);
   bell.position.set(sx*eaveW*.47,curY+h-.38,sz*eaveW*.47);pagoda.add(bell);
  }
  // Pale timber under-eave soffit accent
  const soffit=new T.Mesh(box,vermilionMat);soffit.position.y=curY+h-.32;soffit.scale.set(w*1.06,.24,w*1.06);pagoda.add(soffit);
  curY+=h+eaveH*.68;
 }
 // Tall gilded bronze Sorin (相轮 / 九轮) spire crowning the five-story pagoda!
 const spireBase=new T.Mesh(box,agedCopperMat);spireBase.position.y=curY+.6;spireBase.scale.set(1.8,1.2,1.8);pagoda.add(spireBase);
 const spireRod=new T.Mesh(cyl,warmBrassMat);spireRod.position.y=curY+5.2;spireRod.scale.set(.22,9.2,.22);pagoda.add(spireRod);
 for(let r=0;r<7;r++){
  const ring=new T.Mesh(new T.TorusGeometry(.58-r*.04,.08,6,14),warmBrassMat);
  ring.position.y=curY+2.4+r*.72;ring.rotation.x=Math.PI/2;pagoda.add(ring);
 }
 const jewel=new T.Mesh(round,warmBrassMat);jewel.position.y=curY+9.8;jewel.scale.set(.42,.62,.42);pagoda.add(jewel);

 // 2. Stepped White-Plaster & Dark-Tile Samurai Castle Keep (天守阁) beside the Pagoda at (-11.5, 2.6, -2.5)
 const keep=new T.Group();keep.position.set(-11.2,2.6,-2.4);tsushimaRidge.add(keep);
 const keepBase=new T.Mesh(new T.CylinderGeometry(7.2,9.4,5.4,4),romanAshlarMat);
 keepBase.position.y=2.2;keepBase.rotation.y=Math.PI/4;keepBase.castShadow=keepBase.receiveShadow=true;keep.add(keepBase);
 let ky=4.8;
 for(const [kw,kd,kh,rfH] of [[11.4,9.6,4.2,2.2],[8.8,7.4,3.6,2.0],[6.2,5.4,3.2,2.4]]){
  const kWall=new T.Mesh(box,plasterWhiteMat);kWall.position.y=ky+kh*.5;kWall.scale.set(kw,kh,kd);
  kWall.castShadow=kWall.receiveShadow=true;keep.add(kWall);
  // Dark cedar timber structural belt + glowing lattice windows
  const kBelt=new T.Mesh(box,cedarDarkMat);kBelt.position.y=ky+kh*.22;kBelt.scale.set(kw+.22,.42,kd+.22);keep.add(kBelt);
  for(const wx of [-kw*.26,0,kw*.26]){
   const kwM=new T.Mesh(box,shojiGlowMat);kwM.position.set(wx,ky+kh*.58,kd*.5+.06);kwM.scale.set(kw*.15,kh*.36,.12);keep.add(kwM);
  }
  const kRoofGeo=makeCurvedEaveRoof(kw+3.4,kw*.72,rfH,kd+3.0,kd*.72,.55);
  const kRoof=new T.Mesh(kRoofGeo,orientalTileMat);kRoof.position.y=ky+kh-.18;kRoof.castShadow=true;keep.add(kRoof);
  ky+=kh+rfH*.68;
 }
 // Ridge beam & twin gilded Shachihoko (金鯱) ornaments crowning the castle keep!
 const kRidge=new T.Mesh(box,orientalTileMat);kRidge.position.y=ky+.55;kRidge.scale.set(5.4,.68,.85);keep.add(kRidge);
 for(const sx of [-2.4,2.4]){
  const shachi=new T.Mesh(new T.ConeGeometry(.38,1.35,8),warmBrassMat);shachi.position.set(sx,ky+1.35,0);keep.add(shachi);
 }
 addPennant(keep,-5.2,5.0,4.8,3.2,.88,'#c43828');
 addPennant(keep,5.2,5.0,4.8,3.0,.82,'#c43828');

 // --- RIGHT: Vermilion Mountain Torii Gate (朱红鸟居), Stone Lanterns, Cliff Waterfall & Lantern Viewing Pavilion ---
 const shrineGroup=new T.Group();aqueductEstate.add(shrineGroup);
 // 1. Grand Vermilion Mountain Torii Gate at (46, y, -64) facing the alpine road!
 const torii=new T.Group(),txR=47,tzR=-64,tyR=hillY(rightHills,txR,tzR)-.3;
 torii.position.set(txR,tyR,tzR);torii.rotation.y=-.58;shrineGroup.add(torii);
 for(const sx of [-3.6,3.6]){
  const stoneFt=new T.Mesh(cyl,romanAshlarMat);stoneFt.position.set(sx,.95,0);stoneFt.scale.set(.68,1.9,.68);torii.add(stoneFt);
  const pillar=new T.Mesh(cyl,vermilionMat);pillar.position.set(sx,5.4,0);pillar.scale.set(.46,9.2,.46);pillar.castShadow=true;torii.add(pillar);
  // Warm glowing carved stone lantern (石灯笼) flanking the Torii gate!
  const lPost=new T.Mesh(cyl,romanAshlarMat);lPost.position.set(sx*1.55,1.4,1.2);lPost.scale.set(.32,2.8,.32);torii.add(lPost);
  const lBox=new T.Mesh(box,shojiGlowMat);lBox.position.set(sx*1.55,3.1,1.2);lBox.scale.set(.78,.85,.78);torii.add(lBox);
  const lCap=new T.Mesh(new T.ConeGeometry(.92,.65,4),romanAshlarMat);lCap.position.set(sx*1.55,3.75,1.2);lCap.rotation.y=Math.PI/4;torii.add(lCap);
 }
 const nuki=new T.Mesh(box,vermilionMat);nuki.position.set(0,8.2,0);nuki.scale.set(9.8,.55,.52);torii.add(nuki);
 const kasagi=new T.Mesh(box,vermilionMat);kasagi.position.set(0,9.85,0);kasagi.scale.set(11.6,.68,.88);torii.add(kasagi);
 const kasagiTop=new T.Mesh(box,orientalTileMat);kasagiTop.position.set(0,10.28,0);kasagiTop.scale.set(12.2,.32,1.02);torii.add(kasagiTop);
 const plaque=new T.Mesh(box,darkIronMat);plaque.position.set(0,9.0,0);plaque.scale.set(1.15,1.45,.28);torii.add(plaque);
 const plaqueGold=new T.Mesh(box,warmBrassMat);plaqueGold.position.set(0,9.0,.16);plaqueGold.scale.set(.52,.95,.06);torii.add(plaqueGold);
 // Winding ashlar stone shrine staircase & warm glowing lanterns climbing from the Torii Gate toward the Cliff Pavilion!
 for(let st=0;st<11;st++){
  const u=st/10,sxS=T.MathUtils.lerp(49,56,u),szS=T.MathUtils.lerp(-68,-94,u),syS=hillY(rightHills,sxS,szS)+.15;
  const stepM=new T.Mesh(box,romanAshlarMat);stepM.position.set(sxS,syS,szS);stepM.rotation.y=-.26;stepM.scale.set(4.6,.45,2.2);
  stepM.receiveShadow=true;shrineGroup.add(stepM);
  if(st%3===1){
   const lPost=new T.Mesh(cyl,romanAshlarMat);lPost.position.set(sxS-2.6,syS+1.2,szS);lPost.scale.set(.24,2.2,.24);shrineGroup.add(lPost);
   const lBox=new T.Mesh(box,shojiGlowMat);lBox.position.set(sxS-2.6,syS+2.5,szS);lBox.scale.set(.62,.68,.62);shrineGroup.add(lBox);
   const lCap=new T.Mesh(new T.ConeGeometry(.75,.52,4),romanAshlarMat);lCap.position.set(sxS-2.6,syS+3.02,szS);lCap.rotation.y=Math.PI/4;shrineGroup.add(lCap);
  }
 }

 // 2. Cliffside Vermilion Viewing Pavilion (悬崖飞檐亭) + Dramatic Cascading Mountain Waterfall!
 const pxR=58,pzR=-102,pyR=hillY(rightHills,pxR,pzR)+2.8;
 const pav=new T.Group();pav.position.set(pxR,pyR,pzR);pav.rotation.y=-.42;shrineGroup.add(pav);
 const pavDeck=new T.Mesh(box,romanAshlarMat);pavDeck.position.y=-3.2;pavDeck.scale.set(13.5,8.2,10.5);pavDeck.castShadow=pavDeck.receiveShadow=true;pav.add(pavDeck);
 const pavFloor=new T.Mesh(box,cedarDarkMat);pavFloor.position.y=1.1;pavFloor.scale.set(14.2,.55,11.2);pav.add(pavFloor);
 for(const sx of [-5.8,-2.0,2.0,5.8])for(const sz of [-4.2,4.2]){
  const pCol=new T.Mesh(cyl,vermilionMat);pCol.position.set(sx,3.8,sz);pCol.scale.set(.26,5.2,.26);pCol.castShadow=true;pav.add(pCol);
 }
 // Curved overhanging pavilion roof + warm glowing hanging temple lanterns!
 const pavRoof=new T.Mesh(makeCurvedEaveRoof(17.5,8.2,3.8,14.2,6.2,.82),orientalTileMat);
 pavRoof.position.y=6.2;pavRoof.castShadow=true;pav.add(pavRoof);
 const pavRidge=new T.Mesh(box,warmBrassMat);pavRidge.position.y=10.1;pavRidge.scale.set(8.6,.48,.58);pav.add(pavRidge);
 for(const lx of [-3.8,0,3.8]){
  const lant=new T.Mesh(round,shojiGlowMat);lant.position.set(lx,5.4,4.4);lant.scale.set(.52,.78,.52);pav.add(lant);
 }
 addPennant(pav,-6.6,2.0,4.6,2.8,.75,'#c43828');

 // Dramatic Sunlit Mountain Waterfall spilling past the cliff pavilion into a foaming mossy boulder basin!
 {
  const sx=54.5,sz=-88.0,topY=pyR+1.2,botY=Math.max(4.5,hillY(rightHills,sx-6.5,sz-1.2)-.2);
  const wfPos=[],wfUv=[],wfIdx=[],rows=18,cols=8;
  for(let j=0;j<=rows;j++){
   const v=j/rows,arcX=-1.4-v*4.8-Math.sin(v*Math.PI*.5)*1.1,y=T.MathUtils.lerp(topY,botY,v*v*.65+v*.35);
   const spread=.95+v*1.85;
   for(let i=0;i<=cols;i++){
    const u=i/cols-.5,wave=.14*Math.sin(u*9+v*5)*v;
    wfPos.push(sx+arcX+wave,y,sz+u*spread*2);
    wfUv.push(i/cols,v);
    if(j&&i){const k=j*(cols+1)+i;wfIdx.push(k-cols-2,k-cols-1,k,k-cols-2,k,k-1);}
   }
  }
  const wfGeo=new T.BufferGeometry();
  wfGeo.setAttribute('position',new T.Float32BufferAttribute(wfPos,3));wfGeo.setAttribute('uv',new T.Float32BufferAttribute(wfUv,2));
  wfGeo.setIndex(wfIdx);wfGeo.computeVertexNormals();
  aqWaterfallMat=new T.ShaderMaterial({
   uniforms:{t:grassClock,skyLow:{value:col('#c7e4e8')},sunCol:{value:col('#fff0d2')},night:{value:0},rain:{value:0},estateCov:{value:1}},
   transparent:true,depthWrite:false,side:T.DoubleSide,
   vertexShader:`varying vec2 vUv;varying vec3 vW;void main(){vUv=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
   fragmentShader:`varying vec2 vUv;varying vec3 vW;uniform float t,night,rain,estateCov;uniform vec3 skyLow,sunCol;
   void main(){
    if(estateCov<.999){float ign=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));if(smoothstep(0.,.45,estateCov)<ign)discard;}
    float edge=smoothstep(0.,.22,vUv.x)*smoothstep(1.,.78,vUv.x);
    float s1=sin(vUv.x*22.+sin(vUv.y*9.-t*5.5)*1.4)*.5+.5;
    float s2=sin(vUv.x*37.-vUv.y*16.+t*8.2)*.5+.5;
    float streak=smoothstep(.28,.88,s1*.62+s2*.38);
    float plungeFoam=smoothstep(.68,1.,vUv.y)*(.65+.35*sin(vUv.x*18.+t*6.));
    vec3 aqua=mix(vec3(.24,.62,.68),vec3(.09,.22,.32),night*.8);
    vec3 froth=mix(vec3(.92,.97,.98)*mix(vec3(1.),sunCol,.35),vec3(.42,.54,.68),night*.75);
    vec3 colOut=mix(aqua,froth,clamp(streak*.72+plungeFoam*.65,0.,1.));
    float fogD=length(cameraPosition-vW);float fogF=1.-exp(-(fogD*.004)*(fogD*.004));
    colOut=mix(colOut,skyLow,clamp(fogF,0.,1.));
    float alpha=edge*(.58+streak*.30+plungeFoam*.18)*smoothstep(0.,.06,vUv.y)*smoothstep(1.,.92,vUv.y)*.92*smoothstep(.10,1.,estateCov);
    gl_FragColor=vec4(colOut,alpha);
   }`
  });
  const wfMesh=new T.Mesh(wfGeo,aqWaterfallMat);wfMesh.renderOrder=2;shrineGroup.add(wfMesh);
  aqueductWaterMat=new T.MeshStandardMaterial({color:'#3c909c',roughness:.18,metalness:.14,emissive:'#184a56',emissiveIntensity:.25});
  const poolDisk=new T.Mesh(new T.CircleGeometry(4.4,20),aqueductWaterMat);
  poolDisk.rotation.x=-Math.PI/2;poolDisk.position.set(sx-6.5,botY+.18,sz);shrineGroup.add(poolDisk);
  const foamRing=new T.Mesh(new T.RingGeometry(.9,3.6,20),new T.MeshStandardMaterial({color:'#dceeea',roughness:.82,transparent:true,opacity:.72}));
  foamRing.rotation.x=-Math.PI/2;foamRing.position.set(sx-6.5,botY+.24,sz);shrineGroup.add(foamRing);
  for(let rb=0;rb<7;rb++){
   const ba=rb*tau/7+.4,br=3.8+hash(rb*19)*1.2;
   const bRock=new T.Mesh(new T.IcosahedronGeometry(1,1),castleCrag.material);
   bRock.position.set(sx-6.5+Math.cos(ba)*br,botY+.35,sz+Math.sin(ba)*br);
   bRock.scale.set(1.3+hash(rb*11)*.9,.9+hash(rb*23)*.65,1.2+hash(rb*17)*.8);bRock.rotation.y=ba;shrineGroup.add(bRock);
  }
 }

 // Plant lush windswept Japanese pines + vibrant crimson-gold Tsushima Maple Groves across both slopes!
 const ch2Pines=[],ch2Maples=[];
 for(let i=0;i<34;i++){
  const a=hash(i*53+7)*tau,r=.30+.64*hash(i*61+11),hIdx=i%leftHills.length;
  const [cx,,cz,rx,,rz]=leftHills[hIdx],px=cx+Math.cos(a)*rx*r,pz=cz+Math.sin(a)*rz*r;
  if(px>-36||Math.hypot(px-tx,pz-tz)<21)continue;
  if(i%3===0)ch2Maples.push([px,hillY(leftHills,px,pz)-.25,pz,.85+hash(i*23)*.55]);
  else ch2Pines.push([px,hillY(leftHills,px,pz)-.35,pz,5.8+hash(i*37)*5.8]);
 }
 for(let i=0;i<28;i++){
  const a=hash(i*71+19)*tau,r=.28+.64*hash(i*83+23),hIdx=i%rightHills.length;
  const [cx,,cz,rx,,rz]=rightHills[hIdx],px=cx+Math.cos(a)*rx*r,pz=cz+Math.sin(a)*rz*r;
  if(px<37||Math.hypot(px-pxR,pz-pzR)<13||Math.hypot(px-txR,pz-tzR)<10)continue;
  if(i%2===0)ch2Maples.push([px,hillY(rightHills,px,pz)-.25,pz,.80+hash(i*29)*.55]);
  else ch2Pines.push([px,hillY(rightHills,px,pz)-.35,pz,5.2+hash(i*41)*5.2]);
 }
 buildConiferSet(aqueductEstate,ch2Pines,'#25443a','#3d6148','#748b5c');
 buildMapleGrove(aqueductEstate,ch2Maples);
}

// =========================================================================
// CHAPTER 3 ("布里吉斯湾"): DEATH STRANDING NEAR-FUTURE ICELANDIC EXPEDITION WORLD
// Left: Dark Basalt Cliff + Brutalist Concrete Distribution Center Bastion + 3 Skeletal Chiral Relay Towers + Futuristic Bridges Beacon Tower!
// Right: Concrete Y-Pier Bridges Elevated Highway Viaduct with Cyan Holo-Pylons + Hexagonal Glass Timefall Shelters + Dark Glacial Lake & Survey Vessel!
// Strictly |x| >= 35 m for 100% road clearance on every bend.
// =========================================================================
{
 const cliffHills=[[-68,-5,-142,33,24,34],[-56,-4,-104,22,12,22],[-84,-5,-170,28,18,26]];
 const lakeHills=[[84,-5,-142,34,23,38],[94,-5,-88,28,15,32],[74,-5,-168,26,16,24]];
 // Procedural Icelandic volcanic basalt + damp olive-ochre moss pillow hill shader with real cliff photogrammetry normal!
 const iceCliffNor=cliffNor.clone();iceCliffNor.repeat.set(3.2,3.2);iceCliffNor.needsUpdate=true;
 const icelandMossMat=new T.MeshStandardMaterial({color:'#5d724c',normalMap:iceCliffNor,normalScale:new T.Vector2(.95,.95),roughnessMap:rockRough,roughness:.92,metalness:.04,envMapIntensity:.22});
 icelandMossMat.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 iceP;varying vec3 iceN;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n iceP=(modelMatrix*vec4(position,1.)).xyz-modelMatrix[3].xyz;iceN=normalize(normal);');
  shader.fragmentShader='varying vec3 iceP;varying vec3 iceN;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   float m1=sin(iceP.x*.34+sin(iceP.z*.28)*1.5)*cos(iceP.z*.31-iceP.x*.22);
   float m2=sin(iceP.x*1.15+iceP.y*.9)*cos(iceP.z*1.05-iceP.x*.75);
   float steep=1.-smoothstep(.44,.82,iceN.y);
   vec3 mossCol=mix(vec3(.26,.36,.20),vec3(.44,.48,.24),clamp(.48+.36*m1+.18*m2,0.,1.));
   vec3 basaltCol=vec3(.14,.17,.19)*(.86+.26*m2);
   diffuseColor.rgb=mix(mossCol,basaltCol,clamp(steep*1.15+smoothstep(.32,.85,-m1)*.32,0.,.92));`);
 };
 icelandMossMat.customProgramCacheKey=()=>'iceland-basalt-moss';
 for(const [x,y,z,rx,ry,rz] of cliffHills){const m=new T.Mesh(bluff,icelandMossMat);m.position.set(x,y,z);m.scale.set(rx,ry,rz);m.receiveShadow=true;lighthouseEstate.add(m);}
 for(const [x,y,z,rx,ry,rz] of lakeHills){const m=new T.Mesh(bluff,icelandMossMat);m.position.set(x,y,z);m.scale.set(rx,ry,rz);m.receiveShadow=true;lighthouseEstate.add(m);}
 const hillY=(hills,x,z)=>{
  let best=-4;
  for(const [cx,cy,cz,rx,ry,rz] of hills){
   const q=1-((x-cx)/rx)**2-((z-cz)/rz)**2;
   if(q>0)best=Math.max(best,cy+ry*Math.sqrt(q));
  }
  return best;
 };

 // --- LEFT: Dark Basalt Promontory + Brutalist Bridges Distribution Center + 3 Skeletal Relay Towers + Sci-Fi Beacon ---
 const dsCliff=new T.Group(),lx=-62,lz=-138,ly=hillY(cliffHills,lx,lz)-.8;
 dsCliff.position.set(lx,ly,lz);lighthouseEstate.add(dsCliff);
 // Jagged dark Icelandic basalt cliff outcrops
 const cliffOutcrops=[
  [0,-4.5,1.5,14.5,9.5,13.5,0],[-11.5,-5.8,-5.5,14,9.2,12.5,.6],[8.5,-6.4,4.8,11.5,8.2,10.5,1.3],
  [-4.2,-8.2,9.2,10.5,6.2,7.8,2.1],[9.2,-9.0,-5.0,9.5,6.5,8.2,2.8],[-16.5,-8.5,3.5,10.5,6.0,8.5,.9]
 ];
 for(const [rx,ry,rz,sx,sy,sz,rot] of cliffOutcrops){
  const cr=new T.Mesh(new T.IcosahedronGeometry(1,2),basaltRockMat);
  cr.position.set(rx,ry,rz);cr.scale.set(sx,sy,sz);cr.rotation.y=rot;cr.castShadow=cr.receiveShadow=true;dsCliff.add(cr);
 }

 // 1. Brutalist Poured-Concrete Distribution Center Bunker Bastion perched on the basalt ridge!
 const bunker=new T.Group();bunker.position.set(-12.5,2.2,-6.5);bunker.rotation.y=.38;dsCliff.add(bunker);
 const bCore=new T.Mesh(box,bridgesConcreteMat);bCore.position.y=3.2;bCore.scale.set(16.5,8.2,11.8);bCore.castShadow=bCore.receiveShadow=true;bunker.add(bCore);
 const bWing=new T.Mesh(box,bridgesConcreteMat);bWing.position.set(7.5,2.2,2.5);bWing.scale.set(6.8,6.2,8.4);bWing.castShadow=true;bunker.add(bWing);
 // Slanted concrete armor buttresses + hazard trim + glowing Bridges-cyan access gate strip!
 for(const bx of [-6.8,-2.2,2.2,6.8]){
  const rib=new T.Mesh(box,bridgesConcreteMat);rib.position.set(bx,3.2,6.1);rib.rotation.x=-.14;rib.scale.set(1.25,8.0,1.4);bunker.add(rib);
 }
 const bHazard=new T.Mesh(box,hazardBandMat);bHazard.position.set(0,6.8,6.05);bHazard.scale.set(16.6,.75,.25);bunker.add(bHazard);
 const bGateGlow=new T.Mesh(box,bridgesCyanMat);bGateGlow.position.set(0,2.5,6.02);bGateGlow.scale.set(5.4,1.2,.22);bunker.add(bGateGlow);
 const bStatusStrip=new T.Mesh(box,bridgesCyanMat);bStatusStrip.position.set(-6.2,5.6,6.18);bStatusStrip.scale.set(.45,3.2,.25);bunker.add(bStatusStrip);
 // Live rotating Bridges Chiral Radar Array mounted atop the Distribution Center roof!
 bridgesRadar=new T.Group();bridgesRadar.position.set(1.2,7.6,1.2);bunker.add(bridgesRadar);
 const rBase=new T.Mesh(cyl,darkIronMat);rBase.position.y=1.1;rBase.scale.set(.55,2.2,.55);bridgesRadar.add(rBase);
 const rBar=new T.Mesh(box,bridgesAlloyMat);rBar.position.y=2.35;rBar.scale.set(5.4,.62,.42);bridgesRadar.add(rBar);
 const rGlow=new T.Mesh(box,bridgesCyanMat);rGlow.position.set(0,2.35,.24);rGlow.scale.set(4.8,.16,.08);bridgesRadar.add(rGlow);
 beaconGlowMats.push([bridgesCyanMat,.85,1.15]);
 beaconGlowMats.push([bridgesAmberMat,.75,1.25]);

 // 2. Three Skeletal Steel Chiral Relay & Communications Lattice Towers crowning the cliff!
 function buildRelayTower(parent,rx,ry,rz,h){
  const tw=new T.Group();tw.position.set(rx,ry,rz);parent.add(tw);
  const pad=new T.Mesh(box,bridgesConcreteMat);pad.position.y=.8;pad.scale.set(4.6,2.2,4.6);tw.add(pad);
  // 4 tapered steel corner legs + cross bracing
  const botW=1.7,topW=.48;
  for(const sx of [-1,1])for(const sz of [-1,1]){
   diagonal(tw,[sx*botW,1.6,sz*botW],[sx*topW,h,sz*topW],'#353f44',.18);
  }
  for(let lv=0;lv<4;lv++){
   const t=lv/4,w=T.MathUtils.lerp(botW,topW,t)*2,y=1.8+t*(h-2.4);
   const brace=new T.Mesh(box,darkIronMat);brace.position.y=y;brace.scale.set(w,.18,w);tw.add(brace);
  }
  // Vertical glowing Bridges-cyan chiral transmitter core + parabolic microwave dish + blinking amber summit light
  const coreBar=new T.Mesh(cyl,bridgesCyanMat);coreBar.position.y=h*.55;coreBar.scale.set(.16,h*.75,.16);tw.add(coreBar);
  const dish=new T.Mesh(new T.CylinderGeometry(1.15,.22,.65,12),bridgesAlloyMat);dish.position.set(.95,h*.78,.65);dish.rotation.set(.4,0,-Math.PI/2);tw.add(dish);
  const beacon=new T.Mesh(round,bridgesAmberMat);beacon.position.y=h+.85;beacon.scale.setScalar(.48);tw.add(beacon);
 }
 buildRelayTower(bunker,-5.2,7.2,-1.5,19.5);
 buildRelayTower(bunker,5.5,7.2,-2.2,15.5);
 buildRelayTower(dsCliff,10.5,1.5,-3.2,23.0);

 // 3. Futuristic Brutalist Concrete & Titanium Bridges Coastal Beacon Tower (replaces rustic lighthouse!)
 const plinth=new T.Mesh(new T.CylinderGeometry(4.8,6.4,7.2,8),bridgesConcreteMat);plinth.position.y=3.2;plinth.castShadow=plinth.receiveShadow=true;dsCliff.add(plinth);
 const towerShaft=new T.Mesh(new T.CylinderGeometry(2.65,4.25,22.5,8),bridgesConcreteMat);towerShaft.position.y=17.8;towerShaft.castShadow=towerShaft.receiveShadow=true;dsCliff.add(towerShaft);
 // Titanium armored vertical fins & glowing electric-cyan vertical telemetry ribs on the beacon tower!
 for(let f=0;f<4;f++){
  const a=f*Math.PI/2+Math.PI/4;
  const fin=new T.Mesh(box,bridgesAlloyMat);fin.position.set(Math.cos(a)*3.55,17.2,Math.sin(a)*3.55);fin.rotation.y=-a;fin.scale.set(1.1,21.5,.52);dsCliff.add(fin);
  const glowRib=new T.Mesh(box,bridgesCyanMat);glowRib.position.set(Math.cos(a)*4.08,18.2,Math.sin(a)*4.08);glowRib.rotation.y=-a;glowRib.scale.set(.18,16.5,.24);dsCliff.add(glowRib);
 }
 const hazCollar=new T.Mesh(new T.CylinderGeometry(3.55,3.75,1.35,8),hazardBandMat);hazCollar.position.y=12.4;dsCliff.add(hazCollar);
 // Overhanging armored steel observation deck + glowing cyan-gold Fresnel emitter ring + comms spire
 const deckDisc=new T.Mesh(new T.CylinderGeometry(4.35,3.25,1.25,8),bridgesAlloyMat);deckDisc.position.y=29.6;deckDisc.castShadow=true;dsCliff.add(deckDisc);
 const lhGlowMat=new T.MeshStandardMaterial({color:'#c8ffff',emissive:'#46e8ff',emissiveIntensity:.85,roughness:.18});
 beaconGlowMats.push([lhGlowMat,.65,2.6]);
 const lanternCore=new T.Mesh(new T.CylinderGeometry(2.15,2.15,3.2,12),lhGlowMat);lanternCore.position.y=32.0;dsCliff.add(lanternCore);
 for(let i=0;i<8;i++){
  const a=i*tau/8,mull=new T.Mesh(cyl,darkIronMat);mull.position.set(Math.cos(a)*2.42,32.0,Math.sin(a)*2.42);mull.scale.set(.12,3.4,.12);dsCliff.add(mull);
 }
 const cupola=new T.Mesh(new T.CylinderGeometry(1.4,2.85,1.65,8),darkIronMat);cupola.position.y=34.4;dsCliff.add(cupola);
 const spireRod=new T.Mesh(cyl,bridgesAlloyMat);spireRod.position.y=38.2;spireRod.scale.set(.12,6.2,.12);dsCliff.add(spireRod);
 const spireTip=new T.Mesh(round,bridgesAmberMat);spireTip.position.y=41.4;spireTip.scale.setScalar(.36);dsCliff.add(spireTip);

 // Rotating twin volumetric cyan-silver searchlight beams!
 lighthouseRotor=new T.Group();lighthouseRotor.position.set(0,32.0,0);dsCliff.add(lighthouseRotor);
 for(const side of [-1,1]){
  const lensRim=new T.Mesh(new T.TorusGeometry(1.18,.18,6,16),bridgesAlloyMat);lensRim.position.set(0,0,side*2.05);lighthouseRotor.add(lensRim);
 }
 const lhConeGeo=new T.CylinderGeometry(.55,7.6,56,18,1,true);lhConeGeo.translate(0,-28,0);lhConeGeo.rotateX(Math.PI/2+.04);
 lighthouseBeamMat=new T.ShaderMaterial({
  uniforms:{opacity:{value:.16},tint:{value:col('#a8f4ff')}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
  vertexShader:`varying vec2 vUv;varying vec3 vN,vV;void main(){vUv=uv;vec4 mv=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}`,
  fragmentShader:`varying vec2 vUv;varying vec3 vN,vV;uniform float opacity;uniform vec3 tint;void main(){float t=1.-vUv.y;float f=pow(max(1e-4,abs(dot(normalize(vN),normalize(vV)))),1.6);float a=smoothstep(0.,.12,t)*pow(max(1e-4,1.-t),1.5);gl_FragColor=vec4(tint,f*a*opacity);}`
 });
 for(const dir of [0,Math.PI]){
  const beam=new T.Mesh(lhConeGeo,lighthouseBeamMat);beam.rotation.y=dir;beam.raycast=()=>{};beam.renderOrder=3;lighthouseRotor.add(beam);
 }

 // --- RIGHT: Monumental Bridges Concrete Y-Pier Elevated Highway Viaduct + Hexagonal Timefall Shelters + Glacial Tarn! ---
 // 1. Elevated Bridges Concrete Y-Pier Highway sweeping majestically across the right valley (strictly x >= 44 m!)
 const hwyGroup=new T.Group();lighthouseEstate.add(hwyGroup);
 const hwyPts=[[46,-42],[53,-70],[61,-98],[70,-126],[79,-154],[88,-180]];
 const hwyDeckY=22.5;
 for(let i=0;i<hwyPts.length;i++){
  const [px,pz]=hwyPts[i],gnd=Math.max(-2,hillY(lakeHills,px,pz));
  const pierH=hwyDeckY-gnd+1.5;
  // Brutalist tapered Y-shaped split concrete pier (iconic Death Stranding highway silhouette!)
  const stemH=pierH*.52;
  const stem=new T.Mesh(new T.CylinderGeometry(1.85,2.65,stemH,4),bridgesConcreteMat);
  stem.position.set(px,gnd+stemH*.5-1.2,pz);stem.rotation.y=Math.PI/4;stem.castShadow=stem.receiveShadow=true;hwyGroup.add(stem);
  // Twin angled Y-arms bracing the elevated roadway deck
  for(const side of [-1,1]){
   const arm=diagonal(hwyGroup,[px,gnd+stemH-1.8,pz],[px+side*2.65,hwyDeckY-.8,pz],'#7d8689',1.45);
   arm.material=bridgesConcreteMat;arm.castShadow=true;
  }
  const pierCap=new T.Mesh(box,bridgesConcreteMat);pierCap.position.set(px,hwyDeckY-.7,pz);pierCap.scale.set(7.4,1.3,3.2);hwyGroup.add(pierCap);
  // Tall glowing electric-cyan Bridges holographic guide pylon rising above EVERY pier!
  const pylonBase=new T.Mesh(box,darkIronMat);pylonBase.position.set(px-3.65,hwyDeckY+1.6,pz);pylonBase.scale.set(.58,2.2,.68);hwyGroup.add(pylonBase);
  const holoPost=new T.Mesh(box,bridgesCyanMat);holoPost.position.set(px-3.65,hwyDeckY+4.4,pz);holoPost.scale.set(.26,3.8,.42);hwyGroup.add(holoPost);
  const pierCyanBar=new T.Mesh(box,bridgesCyanMat);pierCyanBar.position.set(px-3.55,hwyDeckY-.7,pz);pierCyanBar.scale.set(.24,.38,1.8);hwyGroup.add(pierCyanBar);
  if(i===hwyPts.length-1)continue;
  const [nx,nz]=hwyPts[i+1],mx=(px+nx)*.5,mz=(pz+nz)*.5;
  const dx=nx-px,dz=nz-pz,span=Math.hypot(dx,dz),ang=Math.atan2(dx,dz);
  const deckSpan=new T.Group();deckSpan.position.set(mx,hwyDeckY,mz);deckSpan.rotation.y=ang;hwyGroup.add(deckSpan);
  // Box-girder concrete highway slab + angled barrier parapets + yellow-black hazard stripe fascia!
  const slab=new T.Mesh(box,bridgesConcreteMat);slab.position.y=.55;slab.scale.set(6.8,1.45,span+1.2);slab.castShadow=slab.receiveShadow=true;deckSpan.add(slab);
  const hTrim=new T.Mesh(box,hazardBandMat);hTrim.position.set(-3.46,.55,0);hTrim.scale.set(.14,.92,span+.8);deckSpan.add(hTrim);
  for(const side of [-3.25,3.25]){
   const rail=new T.Mesh(box,bridgesConcreteMat);rail.position.set(side,1.65,0);rail.scale.set(.48,1.05,span+1.0);deckSpan.add(rail);
   const railTop=new T.Mesh(box,bridgesAlloyMat);railTop.position.set(side,2.32,0);railTop.scale.set(.22,.22,span+1.0);deckSpan.add(railTop);
  }
  // Subtle continuous glowing electric-cyan Bridges guide rail accent along the road-facing parapet!
  const railGlow=new T.Mesh(box,bridgesCyanMat);railGlow.position.set(-3.52,1.72,0);railGlow.scale.set(.08,.14,span-.8);deckSpan.add(railGlow);
 }

 // 2. Modular Hexagonal Steel-and-Glass Timefall Weather Shelters (六边形气象避难亭) nestled by the road & lake!
 function buildTimefallShelter(sx,sz,rot,sc=1){
  const sy=Math.max(2.6,hillY(lakeHills,sx,sz)-.2),sh=new T.Group();
  sh.position.set(sx,sy,sz);sh.rotation.y=rot;sh.scale.setScalar(sc);lighthouseEstate.add(sh);
  const pad=new T.Mesh(new T.CylinderGeometry(5.8,6.6,2.2,6),bridgesConcreteMat);pad.position.y=-.5;pad.castShadow=pad.receiveShadow=true;sh.add(pad);
  const lowerWall=new T.Mesh(new T.CylinderGeometry(5.1,5.2,2.2,6),bridgesAlloyMat);lowerWall.position.y=1.6;lowerWall.castShadow=true;sh.add(lowerWall);
  // Glazed dark-teal hexagonal observation dome + structural titanium ribs + glowing cyan shelter entry strip!
  const domeGlass=new T.Mesh(new T.CylinderGeometry(3.4,5.0,2.4,6),shelterGlassMat);domeGlass.position.y=3.85;sh.add(domeGlass);
  const domeRoof=new T.Mesh(new T.CylinderGeometry(3.55,3.55,.45,6),bridgesAlloyMat);domeRoof.position.y=5.15;sh.add(domeRoof);
  for(let k=0;k<6;k++){
   const a=k*tau/6;
   diagonal(sh,[Math.cos(a)*5.12,2.6,Math.sin(a)*5.12],[Math.cos(a)*3.48,5.1,Math.sin(a)*3.48],'#353f44',.22);
  }
  const entryTrim=new T.Mesh(box,bridgesCyanMat);entryTrim.position.set(0,2.4,4.85);entryTrim.scale.set(2.4,.28,.25);sh.add(entryTrim);
  const hazStep=new T.Mesh(box,hazardBandMat);hazStep.position.set(0,.75,5.15);hazStep.scale.set(2.8,.45,1.2);sh.add(hazStep);
  // Side comms antenna mast with blinking amber aviation light
  const mast=new T.Mesh(cyl,darkIronMat);mast.position.set(-2.4,7.6,-1.6);mast.scale.set(.10,5.2,.10);sh.add(mast);
  const tipL=new T.Mesh(round,bridgesAmberMat);tipL.position.set(-2.4,10.3,-1.6);tipL.scale.setScalar(.28);sh.add(tipL);
 }
 buildTimefallShelter(41,-51,-.35,1.02);
 buildTimefallShelter(82,-124,-.72,1.18);

 // 3. Shimmering Glacial Icelandic Lake + Steel Expedition Pier + Armored Bridges Survey Vessel!
 const lakeGeo=new T.CircleGeometry(28,44);lakeGeo.rotateX(-Math.PI/2);
 lakeWaterMat=new T.ShaderMaterial({
  uniforms:{t:grassClock,skyTop:{value:col('#5daee0')},skyLow:{value:col('#c7e4e8')},sunDir:{value:V(-.77,.72,.51)},sunCol:{value:col('#fff0d2')},night:{value:0},dusk:{value:0},rain:{value:0},estateCov:{value:1}},
  vertexShader:`varying vec2 vUv;varying vec3 vW;void main(){vUv=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`varying vec2 vUv;varying vec3 vW;uniform float t,night,dusk,rain,estateCov;uniform vec3 skyTop,skyLow,sunDir,sunCol;
  void main(){
   if(estateCov<.999){float ign=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));if(smoothstep(0.,.45,estateCov)<ign)discard;}
   vec2 c=(vUv-.5)*2.;float r=length(c);
   float shore=smoothstep(.76,1.,r);
   float w1=sin(vW.x*.55+t*1.45+sin(vW.z*.38))*.5+.5;
   float w2=cos(vW.z*.68-t*1.15+sin(vW.x*.42))*.5+.5;
   float w3=sin((vW.x*.95-vW.z*1.15)+t*2.1)*.5+.5;
   vec3 n=normalize(vec3((w1-.5)*.14+(w3-.5)*.06,1.,(w2-.5)*.14-(w3-.5)*.06));
   vec3 viewV=normalize(cameraPosition-vW);
   float fres=pow(max(1e-4,1.-max(0.,dot(n,viewV))),3.0);
   vec3 deepCol=mix(vec3(.03,.24,.32),vec3(.02,.09,.17),night*.85);
   vec3 shallowCol=mix(vec3(.10,.42,.44),vec3(.05,.16,.24),night*.80);
   vec3 waterCol=mix(deepCol,shallowCol,shore*.85)*(0.86+0.28*(w1*.55+w3*.45));
   vec3 skyRef=mix(skyLow,skyTop,.48)*(1.-.28*rain);
   vec3 colOut=mix(waterCol,skyRef,clamp(.12+fres*.50,0.,.62));
   vec3 halfV=normalize(sunDir+viewV);
   float glint=pow(max(1e-4,dot(n,halfV)),38.)*(1.-rain*.88)*(1.-night*.72);
   colOut+=sunCol*glint*.95;
   float foam=smoothstep(.86,.99,r)*(.55+.45*sin(vW.x*1.2+vW.z*1.1-t*2.1));
   colOut=mix(colOut,mix(vec3(.78,.88,.88),skyLow,.42),foam*.48);
   float fogD=length(cameraPosition-vW);
   float fogF=1.-exp(-(fogD*.004)*(fogD*.004));
   colOut=mix(colOut,skyLow,clamp(fogF,0.,1.));
   if(estateCov<.999)colOut=mix(skyLow,colOut,smoothstep(.10,1.,estateCov));
   gl_FragColor=vec4(colOut,1.);
  }`
 });
 const lakeMesh=new T.Mesh(lakeGeo,lakeWaterMat);lakeMesh.position.set(62,2.55,-98);lakeMesh.scale.set(1.06,1,1.58);lighthouseEstate.add(lakeMesh);
 const basinBase=new T.Mesh(new T.CylinderGeometry(30.4,33.5,4.2,40),icelandMossMat);
 basinBase.position.set(62,.42,-98);basinBase.scale.set(1.06,1,1.58);basinBase.receiveShadow=true;lighthouseEstate.add(basinBase);
 const shoreGeo=new T.RingGeometry(27.2,30.6,44);shoreGeo.rotateX(-Math.PI/2);
 const shoreMesh=new T.Mesh(shoreGeo,basaltRockMat);
 shoreMesh.position.set(62,2.52,-98);shoreMesh.scale.set(1.06,1,1.58);lighthouseEstate.add(shoreMesh);

 // Steel Bridges Expedition Dock + Glowing Cyan Mooring Beacon + Armored Expedition Survey Vessel!
 const jetty=new T.Group();jetty.position.set(36.5,2.55,-88);jetty.rotation.y=.12;lighthouseEstate.add(jetty);
 const dockSlab=new T.Mesh(box,bridgesConcreteMat);dockSlab.position.set(4.2,.56,0);dockSlab.scale.set(9.2,.32,3.0);dockSlab.castShadow=true;jetty.add(dockSlab);
 const dockHaz=new T.Mesh(box,hazardBandMat);dockHaz.position.set(4.2,.56,1.54);dockHaz.scale.set(9.2,.24,.08);jetty.add(dockHaz);
 const dockPost=new T.Mesh(cyl,darkIronMat);dockPost.position.set(8.2,1.9,1.1);dockPost.scale.set(.12,2.8,.12);jetty.add(dockPost);
 const dockGlow=new T.Mesh(box,bridgesCyanMat);dockGlow.position.set(8.2,3.4,1.1);dockGlow.scale.set(.38,.65,.38);jetty.add(dockGlow);
 // Stacked Bridges aluminum expedition cargo crates on the concrete pier
 for(const [bx,bz] of [[2.0,-.75],[2.9,-.65],[2.45,.15]]){
  const cr=new T.Mesh(box,bridgesAlloyMat);cr.position.set(bx,1.1,bz);cr.scale.set(.78,.72,.68);jetty.add(cr);
 }
 // Bobbing Armored Bridges Hydrographic Survey Vessel (`lakeSailboat` animated smoothly in controls.js!)
 lakeSailboat=new T.Group();lakeSailboat.position.set(53.5,2.58,-106);lakeSailboat.rotation.y=.52;lighthouseEstate.add(lakeSailboat);
 const vHull=new T.Mesh(box,darkIronMat);vHull.position.y=.65;vHull.scale.set(2.8,1.15,7.2);vHull.castShadow=true;lakeSailboat.add(vHull);
 const vBow=new T.Mesh(new T.ConeGeometry(1.55,2.8,4),darkIronMat);vBow.position.set(0,.68,-4.9);vBow.rotation.set(-Math.PI/2,Math.PI/4,0);lakeSailboat.add(vBow);
 const vCabin=new T.Mesh(box,bridgesConcreteMat);vCabin.position.set(0,1.75,-.4);vCabin.scale.set(2.15,1.45,3.1);lakeSailboat.add(vCabin);
 const vBridgeGlass=new T.Mesh(box,shelterGlassMat);vBridgeGlass.position.set(0,2.05,-1.96);vBridgeGlass.scale.set(1.85,.62,.14);lakeSailboat.add(vBridgeGlass);
 const vStrip=new T.Mesh(box,bridgesCyanMat);vStrip.position.set(0,1.35,-2.02);vStrip.scale.set(1.95,.18,.12);lakeSailboat.add(vStrip);
 const vRadar=new T.Mesh(cyl,bridgesAlloyMat);vRadar.position.set(0,3.4,-.2);vRadar.scale.set(.10,2.2,.10);lakeSailboat.add(vRadar);
 const vBeacon=new T.Mesh(round,bridgesAmberMat);vBeacon.position.set(0,4.6,-.2);vBeacon.scale.setScalar(.24);lakeSailboat.add(vBeacon);

 // Basalt coastal boulders & sparse Icelandic hardy sub-arctic conifers (strictly |x| >= 36 m)
 const ch3Rocks=[],ch3Pines=[];
 for(let i=0;i<24;i++){
  const a=hash(i*37+5)*tau,r=.32+.56*hash(i*53),h=lakeHills[i%lakeHills.length];
  const rx=h[0]+Math.cos(a)*h[3]*r,rz=h[2]+Math.sin(a)*h[5]*r;
  if(rx<36||Math.hypot((rx-62)/31,(rz+98)/45)<1.02)continue;
  ch3Rocks.push([rx,hillY(lakeHills,rx,rz)-.3,rz,2.2+hash(i*19)*2.6,1.2+hash(i*23)*1.4,2.0+hash(i*29)*2.4,a]);
 }
 buildHillsideRocks(lighthouseEstate,ch3Rocks,basaltRockMat);
 for(let i=0;i<20;i++){
  const a=hash(i*43+13)*tau,r=.32+.62*hash(i*59+17),hIdx=i%cliffHills.length;
  const [cx,,cz,rx,,rz]=cliffHills[hIdx],px=cx+Math.cos(a)*rx*r,pz=cz+Math.sin(a)*rz*r;
  if(px>-36||Math.hypot(px-lx,pz-lz)<18)continue;
  ch3Pines.push([px,hillY(cliffHills,px,pz)-.35,pz,4.8+hash(i*29)*4.4]);
 }
 for(let i=0;i<22;i++){
  const a=hash(i*67+29)*tau,r=.30+.64*hash(i*79+31),hIdx=i%lakeHills.length;
  const [cx,,cz,rx,,rz]=lakeHills[hIdx],px=cx+Math.cos(a)*rx*r,pz=cz+Math.sin(a)*rz*r;
  if(px<36||Math.hypot((px-62)/32,(rz+98)/47)<1.02)continue;
  ch3Pines.push([px,hillY(lakeHills,px,pz)-.35,pz,4.8+hash(i*37)*4.2]);
 }
 buildConiferSet(lighthouseEstate,ch3Pines,'#1f3430','#314a3f','#556d54');
}

// 512x512 crisp woven herringbone wool-tweed texture for cap, riding coat and breeches.
const courierFabric=brushTexture(512,512,(g,w,h)=>{
 g.fillStyle='#f3eedf';g.fillRect(0,0,w,h);
 for(let y=0;y<h;y+=4)for(let x=0;x<w;x+=8){
  const zig=((x>>3)&1)?(y&7):(7-(y&7));
  g.fillStyle=zig<4?'#dad0bc':'#eae2d0';g.fillRect(x,y,8,4);
 }
 for(let i=0;i<w;i+=6){g.fillStyle='rgba(128,112,92,.10)';g.fillRect(i,0,1,h);}
 for(let j=0;j<h;j+=6){g.fillStyle='rgba(110,94,78,.11)';g.fillRect(0,j,w,1);}
 for(let i=0;i<2400;i++){g.fillStyle=i%2?'rgba(92,76,60,.08)':'rgba(255,250,236,.12)';g.fillRect(hash(i*13)*w,hash(i*17)*h,2,2);}
});courierFabric.wrapS=courierFabric.wrapT=T.RepeatWrapping;courierFabric.repeat.set(2.8,1.9);

function cord(parent,color,points,radius,segs=16){
 const curve=new T.CatmullRomCurve3(points.map(p=>V(...p)));
 const mesh=new T.Mesh(new T.TubeGeometry(curve,segs,radius,6,false),material(color));
 mesh.castShadow=true;parent.add(mesh);return mesh;
}
// Section y, radii and fore-aft offset. Circumferential panels give the cap and coat tailored folds.
function sewnVolume(parent,sections,color,panels,crease){
 const steps=64,positions=[],uv=[],indices=[],colors=[];
 for(let j=0;j<sections.length;j++){
  const [y,rx,rz,zc]=sections[j],v=j/(sections.length-1);
  for(let i=0;i<=steps;i++){
   const a=i*tau/steps,fold=Math.pow((1+Math.cos(a*panels))*.5,5),relief=1-crease*fold*Math.sin(v*Math.PI);
   positions.push(rx*Math.sin(a)*relief,y,zc+rz*Math.cos(a)*relief);uv.push(i/steps,v);
   const tint=1-.11*fold*Math.sin(v*Math.PI);colors.push(tint,tint,tint);
   if(j&&i){const k=j*(steps+1)+i;indices.push(k-steps-2,k-steps-1,k,k-steps-2,k,k-1);}
  }
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(indices);geo.computeVertexNormals();
 const mesh=new T.Mesh(geo,new T.MeshPhysicalMaterial({color,map:courierFabric,bumpMap:courierFabric,bumpScale:.0038,roughness:.86,sheen:.38,sheenRoughness:.74,sheenColor:new T.Color('#f7e8cc'),vertexColors:true,side:T.DoubleSide}));
 mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;
}

// Tire rubber tread pattern shared by both spoked wheels.
const tread=brushTexture(240,128,(g,w,h)=>{
 const pixels=g.createImageData(w,h);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const across=Math.min(y/h,1-y/h),shear=Math.max(0,.28-across)*2.1;
  const rib=(x/w*6+shear+(y>h/2?.5:0))%1;
  const groove=across<.285&&rib<(across>.07?.17:.11);
  const shoulder=Math.exp(-((across-.257)**2)/.0013);
  const n=hash(x*391+y*13),value=(groove?54:95)+22*shoulder+8*n;
  const j=4*(y*w+x);pixels.data[j]=value;pixels.data[j+1]=value+2;pixels.data[j+2]=value;pixels.data[j+3]=255;
 }
 g.putImageData(pixels,0,0);
});tread.wrapS=T.RepeatWrapping;tread.repeat.set(5,1);
const tireRubber=new T.MeshStandardMaterial({map:tread,bumpMap:tread,bumpScale:.012,roughness:.88});
for(const wheel of wheels)wheel.children[0].material=tireRubber;

// Shared studio-grade brass, optical glass & leather accent materials
const goggleBrassMat=new T.MeshStandardMaterial({color:'#dab05e',metalness:.84,roughness:.22});
const goggleGlassMat=new T.MeshPhysicalMaterial({color:'#34737e',roughness:.08,metalness:.20,clearcoat:1,clearcoatRoughness:.06,envMapIntensity:1.55});
const goggleStrapMat=new T.MeshStandardMaterial({color:'#563824',roughness:.60,metalness:.06});

// ============================================================================
// 1. STUDIO-GRADE SCULPTED ANIME/BOTW TRAVELER HEAD (1:5.5 HEROINE PROPORTION)
//    True parametric oval cranium, soft cheekbones, V-soft tapered jawline,
//    integrated sculpted nose bridge/tip & seamless 1024x1024 hand-painted face!
// ============================================================================
const headCenter=V(0,1.915,-.090);
function buildSculptedHeadGeo(){
 const NU=64,NV=48,pos=[],uv=[],idx=[];
 for(let j=0;j<=NV;j++){
  const v=j/NV,theta=v*Math.PI,st=Math.sin(theta),ct=Math.cos(theta);
  const jawTaper=T.MathUtils.smoothstep(v,.53,.96);
  for(let i=0;i<=NU;i++){
   const u=i/NU,a=(u-.5)*tau,ca=Math.cos(a),sa=Math.sin(a);
   const front=Math.max(0,ca),back=Math.max(0,-ca);
   const cheekSoft=Math.exp(-((v-.645)**2)/.011)*Math.exp(-((Math.abs(a)-.58)**2)/.17);
   const templePinch=Math.exp(-((v-.44)**2)/.016)*Math.exp(-((Math.abs(a)-.86)**2)/.14);
   const jawTuck=T.MathUtils.smoothstep(v,.64,.95)*(1-.58*front);
   const chinPull=Math.exp(-((v-.84)**2)/.020)*Math.pow(front,2.2)*.021;
   const eyeSock=Math.exp(-((v-.545)**2)/.0042)*(Math.exp(-((a-.38)**2)/.052)+Math.exp(-((a+.38)**2)/.052));
   const noseBridge=Math.exp(-((v-.565)**2)/.0042)*Math.exp(-(a*a)/.013)*.0075;
   const noseTip=Math.exp(-((v-.640)**2)/.0013)*Math.exp(-(a*a)/.0085)*.0165;
   const philtrum=Math.exp(-((v-.686)**2)/.0009)*Math.exp(-(a*a)/.015)*-.0038;
   const lipSwell=Math.exp(-((v-.732)**2)/.0016)*Math.exp(-(a*a)/.052)*.0048;
   const chinDimple=Math.exp(-((v-.786)**2)/.0012)*Math.exp(-(a*a)/.030)*-.0028;
   const rx=(.144*(1-.36*jawTaper)+cheekSoft*.011-templePinch*.006)*st;
   const rzBase=(.147*(1-.26*jawTuck)+.018*back*Math.sin(v*Math.PI))*st;
   const rFront=chinPull*.82-eyeSock*.0045+noseBridge+noseTip+philtrum+lipSwell+chinDimple;
   const x=rx*sa;
   const y=.156*ct-.008*Math.exp(-((v-.90)**2)/.022)*front+.014*jawTuck*back;
   const z=-(rzBase+rFront)*ca;
   pos.push(x,y,z);
   uv.push(u,1-v);
   if(j&&i){const k=j*(NU+1)+i;idx.push(k-NU-2,k-NU-1,k,k-NU-2,k,k-1);}
  }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 geo.setIndex(idx);geo.computeVertexNormals();
 return geo;
}

// 1024x1024 hand-painted BotW / Mika / Ghibli heroine face texture (zero UV seam on front face)
const faceCanvasTex=brushTexture(1024,1024,(g,w,h)=>{
 // Warm luminous porcelain-peach skin base with subtle studio warmth gradient
 const bg=g.createLinearGradient(0,h*.18,0,h*.95);
 bg.addColorStop(0,'#f6d9be');bg.addColorStop(.52,'#f2cdb0');bg.addColorStop(.82,'#eabfa0');bg.addColorStop(1,'#dcab8a');
 g.fillStyle=bg;g.fillRect(0,0,w,h);
 // Forehead & nose bridge luminous highlight + subtle under-jaw warmth
 const fGlow=g.createRadialGradient(w*.5,h*.44,10,w*.5,h*.48,165);
 fGlow.addColorStop(0,'rgba(255,244,230,.40)');fGlow.addColorStop(1,'rgba(255,244,230,0)');
 g.fillStyle=fGlow;g.fillRect(w*.3,h*.28,w*.4,h*.36);
 // Soft watercolor peach-rose cheek blush (blended smoothly into skin)
 for(const s of [-1,1]){
  const bx=w*(.5+s*.076),by=h*.656;
  const bl=g.createRadialGradient(bx,by,5,bx,by,44);
  bl.addColorStop(0,'rgba(236,128,116,.46)');bl.addColorStop(.55,'rgba(236,138,124,.20)');bl.addColorStop(1,'rgba(236,138,124,0)');
  g.fillStyle=bl;g.beginPath();g.ellipse(bx,by,34,42,0,0,tau);g.fill();
 }
 // Delicate warm tint on nose tip + crisp tiny anime shadow just beneath nose
 const nTint=g.createRadialGradient(w*.5,h*.648,2,w*.5,h*.648,18);
 nTint.addColorStop(0,'rgba(230,144,126,.30)');nTint.addColorStop(1,'rgba(230,144,126,0)');
 g.fillStyle=nTint;g.beginPath();g.arc(w*.5,h*.648,18,0,tau);g.fill();
 g.fillStyle='rgba(162,102,82,.38)';
 g.beginPath();g.moveTo(w*.5-5,h*.665);g.quadraticCurveTo(w*.5,h*.674,w*.5+5,h*.665);g.quadraticCurveTo(w*.5,h*.670,w*.5-5,h*.665);g.fill();

 // Expressive BIG soulful BotW / Mika heroine eyes (UV-aspect-compensated scale(0.74, 1.82) for lush anime proportion!)
 for(const s of [-1,1]){
  const ex=w*(.5+s*.054),ey=h*.560;
  g.save();g.translate(ex,ey);g.scale(.74,1.82);
  // 1. Clean bright round-almond sclera clip
  g.beginPath();
  g.moveTo(-s*29,5);
  g.bezierCurveTo(-s*24,-25,s*14,-29,s*30,-3);
  g.bezierCurveTo(s*24,21,-s*10,25,-s*29,5);
  g.closePath();
  g.save();g.clip();
  g.fillStyle='#fdf9f2';g.fillRect(-40,-40,80,80);
  // Soft warm lavender-taupe upper lid drop shadow across top of sclera
  const lidSh=g.createLinearGradient(0,-25,0,4);
  lidSh.addColorStop(0,'rgba(112,78,88,.34)');lidSh.addColorStop(.65,'rgba(128,94,98,.10)');lidSh.addColorStop(1,'rgba(128,94,98,0)');
  g.fillStyle=lidSh;g.fillRect(-40,-28,80,36);
  // 2. Luminous multi-tone warm amber-gold iris (dark rim -> rich chestnut -> glowing sunlit honey lower crescent)
  const ix=-s*2,iy=1,irx=20,iry=22;
  const irisG=g.createLinearGradient(ix,iy-iry,ix,iy+iry);
  irisG.addColorStop(0,'#391f15');irisG.addColorStop(.36,'#703d1f');irisG.addColorStop(.70,'#c47832');irisG.addColorStop(1,'#f6cf70');
  g.fillStyle=irisG;g.beginPath();g.ellipse(ix,iy,irx,iry,0,0,tau);g.fill();
  // Golden-honey inner lower glow crescent
  const glowG=g.createRadialGradient(ix,iy+11,2,ix,iy+9,16);
  glowG.addColorStop(0,'rgba(255,242,178,.92)');glowG.addColorStop(.6,'rgba(246,192,88,.42)');glowG.addColorStop(1,'rgba(246,192,88,0)');
  g.fillStyle=glowG;g.beginPath();g.ellipse(ix,iy+8,15,11,0,0,tau);g.fill();
  // Crisp outer limbal iris ring
  g.strokeStyle='#2c1811';g.lineWidth=3.2;g.beginPath();g.ellipse(ix,iy,irx-.5,iry-.5,0,0,tau);g.stroke();
  // Soft deep pupil
  g.fillStyle='#21120d';g.beginPath();g.ellipse(ix,iy-1,8.5,10.0,0,0,tau);g.fill();
  // Subtle iris light rays
  g.strokeStyle='rgba(255,226,154,.26)';g.lineWidth=1.5;
  for(let k=0;k<8;k++){const ang=k*tau/8;g.beginPath();g.moveTo(ix+Math.cos(ang)*9,iy+Math.sin(ang)*10);g.lineTo(ix+Math.cos(ang)*17,iy+Math.sin(ang)*19);g.stroke();}
  // Dual luminous anime catchlights (crisp big upper sparkle + lower pearl bounce!)
  g.fillStyle='#ffffff';
  g.beginPath();g.ellipse(ix+7,iy-8,7.0,7.4,-.25,0,tau);g.fill();
  g.fillStyle='rgba(255,250,232,.95)';
  g.beginPath();g.arc(ix-7,iy+9,3.5,0,tau);g.fill();
  g.restore();

  // 3. Sweeping velvety dark-espresso upper lash with spirited feminine upturned outer wing!
  g.fillStyle='#2a1711';
  g.beginPath();
  g.moveTo(-s*31,4);
  g.bezierCurveTo(-s*24,-25,s*14,-29,s*35,-12);
  g.bezierCurveTo(s*39,-15,s*37,-4,s*30,-1);
  g.bezierCurveTo(s*12,-20,-s*19,-19,-s*28,6);
  g.closePath();g.fill();
  // Tiny delicate lower outer lash accent
  g.strokeStyle='rgba(72,42,32,.46)';g.lineWidth=2.2;g.lineCap='round';
  g.beginPath();g.moveTo(s*4,19);g.quadraticCurveTo(s*20,18,s*27,9);g.stroke();
  // Crisp delicate double-eyelid crease line floating gracefully above upper lash
  g.strokeStyle='rgba(124,78,60,.58)';g.lineWidth=2.0;
  g.beginPath();g.moveTo(-s*23,-14);g.bezierCurveTo(-s*8,-33,s*14,-33,s*27,-19);g.stroke();
  g.restore();

  // 4. Graceful tapered chestnut arched eyebrows (aspect-compensated for natural expressive arch!)
  g.save();g.translate(w*(.5+s*.053),h*.438);g.scale(.68,1.18);
  g.fillStyle='#543222';
  g.beginPath();
  g.moveTo(-s*24,5);
  g.bezierCurveTo(-s*8,-9,s*14,-10,s*30,-1);
  g.bezierCurveTo(s*15,-2,-s*6,-1,-s*23,10);
  g.closePath();g.fill();
  g.restore();
 }

 // 5. Warm gentle heroine smile + subtle rosy lower-lip tint & chin shadow (aspect-compensated!)
 g.save();g.translate(w*.5,h*.742);g.scale(.78,1.32);
 g.fillStyle='rgba(232,128,116,.38)';
 g.beginPath();g.ellipse(0,6,21,8.5,0,0,tau);g.fill();
 g.strokeStyle='#8e493b';g.lineWidth=3.4;g.lineCap='round';
 g.beginPath();g.moveTo(-22,-2);g.quadraticCurveTo(0,14,22,-2);g.stroke();
 g.fillStyle='rgba(255,238,226,.62)';
 g.beginPath();g.ellipse(0,8,8,2.6,0,0,tau);g.fill();
 g.strokeStyle='rgba(162,102,82,.30)';g.lineWidth=2.2;
 g.beginPath();g.moveTo(-10,18);g.quadraticCurveTo(0,22,10,18);g.stroke();
 g.restore();
});
faceCanvasTex.anisotropy=R.capabilities.getMaxAnisotropy();

// Upgrade courierHead created in ride.js with our sculpted geometry & studio anime face material!
courierHead.geometry.dispose();
courierHead.geometry=buildSculptedHeadGeo();
courierHead.position.copy(headCenter);
courierHead.scale.set(1,1,1);
courierHead.material=new T.MeshPhysicalMaterial({
 map:faceCanvasTex,roughness:.74,metalness:0,sheen:.32,sheenRoughness:.64,sheenColor:new T.Color('#f7b59a')
});

// Seamless animated skin-matched blink eyelids (hidden when open; sweep down naturally during periodic blinks!)
const blinkTex=brushTexture(128,128,(g,w,h)=>{
 g.fillStyle='#f2cdb0';g.fillRect(0,0,w,h);
 g.strokeStyle='#2c1812';g.lineWidth=11;g.lineCap='round';
 g.beginPath();g.moveTo(12,h-26);g.quadraticCurveTo(w/2,h-10,w-12,h-26);g.stroke();
});
const blinkMat=new T.MeshPhysicalMaterial({map:blinkTex,roughness:.74,sheen:.28,sheenColor:new T.Color('#f7b59a'),polygonOffset:true,polygonOffsetFactor:-2});
const blinkLids=[];
for(const s of [-1,1]){
 const lidGeo=new T.SphereGeometry(.146,16,10,(Math.PI/2)+(s>0?.14:-.58),.44,Math.PI*.46,Math.PI*.16);
 const lid=new T.Mesh(lidGeo,blinkMat);
 lid.position.copy(headCenter);lid.rotation.y=Math.PI;lid.visible=false;
 bike.add(lid);blinkLids.push(lid);
}

// ============================================================================
// 2. LAYERED SCULPTED RIBBON HAIR + FLOWING WIND-SWEPT HEROINE PONYTAIL!
// ============================================================================
const hairMat=new T.MeshPhysicalMaterial({
 vertexColors:true,roughness:.52,metalness:.04,sheen:.68,sheenRoughness:.36,sheenColor:new T.Color('#f2c086'),side:T.DoubleSide
});
// Extrudes a smooth tapered ribbon strand with an arched V-crest cross-section for crisp anime hair highlights!
function ribbonLock(parent,pts,wStart,wMid,wEnd,thick,outBias,cRoot='#4e2d1e',cMid='#844e30',cTip='#b97648',segs=18){
 const curve=new T.CatmullRomCurve3(pts.map(p=>V(...p)));
 const pos=[],cols=[],idx=[];
 const colR=col(cRoot),colM=col(cMid),colT=col(cTip),cTmp=new T.Color(),cEdge=new T.Color();
 const biasV=V(...outBias).normalize();
 for(let j=0;j<=segs;j++){
  const u=j/segs,p=curve.getPoint(u),tan=curve.getTangent(u);
  // Smooth width profile: tapers gracefully to a fine delicate anime hair tip!
  const w=u<.38?T.MathUtils.lerp(wStart,wMid,u/.38):T.MathUtils.lerp(wMid,wEnd,Math.pow((u-.38)/.62,1.15));
  const th=thick*(1-.82*u*u);
  const out=biasV.clone().addScaledVector(tan,-biasV.dot(tan));
  if(out.lengthSq()<1e-4)out.set(0,0,1);else out.normalize();
  const right=tan.clone().cross(out).normalize();
  // Cross-section: 5 vertices [-1, -.5, 0, +.5, +1] forming an arched ridge!
  const xs=[-1,-.5,0,.5,1],zs=[0,.72,1,.72,0];
  if(u<.5)cTmp.copy(colR).lerp(colM,u*2);else cTmp.copy(colM).lerp(colT,(u-.5)*2);
  // Subtle anime crown specular band around u = 0.28..0.52
  const sheenBand=Math.exp(-((u-.36)**2)/.022)*.22;
  for(let i=0;i<5;i++){
   const vx=p.x+right.x*xs[i]*w+out.x*zs[i]*th;
   const vy=p.y+right.y*xs[i]*w+out.y*zs[i]*th;
   const vz=p.z+right.z*xs[i]*w+out.z*zs[i]*th;
   pos.push(vx,vy,vz);
   const ridgeShade=.82+.18*zs[i]+sheenBand*zs[i];
   cEdge.copy(cTmp).multiplyScalar(ridgeShade);
   cols.push(Math.min(1,cEdge.r),Math.min(1,cEdge.g),Math.min(1,cEdge.b));
   if(j&&i){const k=j*5+i;idx.push(k-6,k-5,k,k-6,k,k-1);}
  }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 geo.setAttribute('color',new T.Float32BufferAttribute(cols,3));
 geo.setIndex(idx);geo.computeVertexNormals();
 const m=new T.Mesh(geo,hairMat);m.castShadow=true;m.receiveShadow=true;parent.add(m);
 return {mesh:m,basePos:new Float32Array(pos),segs};
}

const headParts=[courierHead,...blinkLids];
const hairGroup=new T.Group();hairGroup.position.copy(headCenter);bike.add(hairGroup);headParts.push(hairGroup);

// 2A. Snug inner sculpted hair volume cap covering back/top/sides of skull seamlessly beneath cap
{
 const NU=48,NV=22,pos=[],cols=[],idx=[];
 const cR=col('#4a2a1c'),cM=col('#7c492d'),cH=col('#b07246'),cTmp=new T.Color();
 for(let j=0;j<=NV;j++){
  const v=j/NV,theta=.04+v*Math.PI*.74,st=Math.sin(theta),ct=Math.cos(theta);
  for(let i=0;i<=NU;i++){
   const u=i/NU,a=-Math.PI*.78+u*Math.PI*1.56; // Covers back + sides + temples, leaves face completely clear!
   const wave=.0045*Math.cos(a*12+v*4);
   const r=.151+.012*Math.sin(v*Math.PI)+wave;
   // Flip convention: a=0 is +Z (back of head) so hair shell wraps seamlessly around back & sides!
   const x=r*st*Math.sin(a),y=.164*ct+.008,z=(r+.012*Math.max(0,Math.cos(a)))*st*Math.cos(a);
   pos.push(x,y,z);
   const hl=.5+.5*Math.cos(a*12+v*4);
   cTmp.copy(cR).lerp(cM,.35+.45*Math.sin(v*Math.PI)).lerp(cH,.22*hl*Math.sin(v*Math.PI));
   cols.push(cTmp.r,cTmp.g,cTmp.b);
   if(j&&i){const k=j*(NU+1)+i;idx.push(k-NU-2,k-NU-1,k,k-NU-2,k,k-1);}
  }
 }
 const hGeo=new T.BufferGeometry();
 hGeo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 hGeo.setAttribute('color',new T.Float32BufferAttribute(cols,3));
 hGeo.setIndex(idx);hGeo.computeVertexNormals();
 const hCap=new T.Mesh(hGeo,hairMat);hCap.castShadow=true;hairGroup.add(hCap);
}

// 2B. Airy feather-thin overlapping anime bangs framing her forehead & bright eyes cleanly!
const bangSpecs=[
 [[0,.122,-.122],[-.026,.082,-.154],[-.058,.034,-.150],[-.082,-.008,-.136]],
 [[-.026,.120,-.118],[-.066,.076,-.142],[-.102,.024,-.132],[-.122,-.024,-.104]],
 [[.016,.122,-.120],[.048,.082,-.152],[.080,.032,-.146],[.102,-.010,-.124]],
 [[.044,.116,-.112],[.084,.072,-.136],[.118,.020,-.122],[.134,-.028,-.092]],
 [[-.006,.126,-.124],[.008,.086,-.155],[.018,.044,-.155],[.010,.014,-.150]],
 [[-.054,.112,-.104],[-.096,.064,-.128],[-.130,.012,-.108],[-.140,-.042,-.074]],
 [[.062,.110,-.100],[.106,.060,-.122],[.134,.010,-.098],[.144,-.042,-.066]],
 [[-.016,.124,-.122],[-.036,.080,-.152],[-.042,.040,-.152],[-.034,.012,-.148]],
 [[.028,.120,-.118],[.056,.076,-.148],[.064,.036,-.146],[.056,.008,-.142]]
];
for(const pts of bangSpecs)ribbonLock(hairGroup,pts,.028,.026,.003,.0055,[pts[1][0],.2,-1],'#4e2d1d','#865031','#be7e50',14);

// 2C. Face-framing silky sideburns & breezy cheek locks curving gracefully past her ears!
const sideLocks=[];
for(const s of [-1,1]){
 const l1=ribbonLock(hairGroup,
  [[s*.118,.075,-.062],[s*.146,.012,-.064],[s*.144,-.062,-.056],[s*.124,-.132,-.038],[s*.104,-.182,-.012]],
  .026,.024,.003,.0065,[s,.05,-.5],'#4d2c1c','#885233','#c48454',16);
 const l2=ribbonLock(hairGroup,
  [[s*.132,.068,-.018],[s*.154,-.002,-.012],[s*.152,-.078,.010],[s*.136,-.142,.040],[s*.118,-.188,.066]],
  .024,.022,.003,.0062,[s,0,.2],'#4a2a1b','#7d4a2d','#b67648',16);
 sideLocks.push(l1,l2);
 // Delicate sculpted anime ear + tiny golden-pearl stud earring!
 const ear=part(hairGroup,motorRound,'#ecc4a5',s*.140,-.006,.008,.020,.038,.024);ear.rotation.y=s*.25;
 const earIn=part(hairGroup,motorRound,'#d49b7c',s*.144,-.008,.010,.011,.022,.014);earIn.rotation.y=s*.25;
 const stud=new T.Mesh(motorRound,goggleBrassMat);stud.position.set(s*.144,-.036,.008);stud.scale.set(.008,.008,.008);hairGroup.add(stud);
}

// 2D. Swept back-of-head locks gathering cleanly into the crimson silk hair-tie bow at occiput!
for(let i=0;i<8;i++){
 const ang=-1.05+i*(2.10/7);
 ribbonLock(hairGroup,
  [[Math.sin(ang)*.145,.075,Math.cos(ang)*.148],
   [Math.sin(ang)*.140,.005,Math.cos(ang)*.156],
   [Math.sin(ang)*.075,-.048,.148+.012*Math.cos(ang)],
   [Math.sin(ang)*.022,-.068,.154]],
  .030,.027,.012,.009,[Math.sin(ang),.1,Math.cos(ang)],'#48291b','#7b482c','#9f613b',12);
}

// 2E. Sculpted crimson silk hair tie + double-loop bow knot at back of head (right below cap brass buckle!)
const ponyAnchor=new T.Group();ponyAnchor.position.set(0,-.065,.156);hairGroup.add(ponyAnchor);
const tieRing=part(ponyAnchor,new T.TorusGeometry(.036,.013,8,18),'#c94430',0,0,0,1,1,1);tieRing.rotation.x=.42;
for(const s of [-1,1]){
 const bowLoop=part(ponyAnchor,motorRound,'#d64c36',s*.046,.010,.020,.044,.026,.018);bowLoop.rotation.set(.22,-s*.36,s*.24);
}
part(ponyAnchor,motorRound,'#b83a28',0,.008,.028,.020,.018,.016);

// 2F. HERO SIGNATURE: Cohesive Lush Layered BotW/Mika Chestnut Ponytail (Plush Core Cascade + 12 Silky Layered S-Curve Ribbons!)
const ponyLocks=[];
const ponyData=[
 // 3 wide cohesive inner core cascade sheets (ZERO hollow gaps between strands!)
 {pts:[[0,0,0],[0,-.042,.118],[.008,-.138,.235],[.016,-.262,.332],[.010,-.392,.405],[.004,-.488,.448]],wS:.046,wM:.072,th:.022,c:['#4e2c1c','#885132','#c48252']},
 {pts:[[-.016,-.004,.005],[-.042,-.048,.115],[-.068,-.148,.225],[-.078,-.268,.318],[-.065,-.382,.382]],wS:.040,wM:.058,th:.018,c:['#4b2a1b','#834e30','#be7c4d']},
 {pts:[[.016,-.004,.005],[.042,-.048,.115],[.068,-.148,.225],[.078,-.268,.318],[.065,-.382,.382]],wS:.040,wM:.058,th:.018,c:['#4b2a1b','#834e30','#be7c4d']},
 // 3 sunlit upper silky S-curve crest ribbons (catches the golden anime angel-halo sheen!)
 {pts:[[0,.020,.008],[.006,.014,.132],[.002,-.064,.265],[-.014,-.172,.382],[-.008,-.295,.468]],wS:.036,wM:.048,th:.014,c:['#5b3622','#9a5e39','#d69662']},
 {pts:[[-.018,.016,.008],[-.048,.002,.128],[-.072,-.082,.252],[-.086,-.195,.362],[-.070,-.310,.428]],wS:.030,wM:.040,th:.012,c:['#573320','#945936','#d1905c']},
 {pts:[[.018,.016,.008],[.048,.002,.128],[.072,-.082,.252],[.086,-.195,.362],[.070,-.310,.428]],wS:.030,wM:.040,th:.012,c:['#573320','#945936','#d1905c']},
 // 4 side overlapping body layers wrapping the ponytail silhouette smoothly
 {pts:[[-.024,-.006,.006],[-.068,-.052,.118],[-.102,-.152,.220],[-.108,-.268,.305],[-.092,-.368,.355]],wS:.028,wM:.036,th:.011,c:['#502e1d','#885233','#c48352']},
 {pts:[[.024,-.006,.006],[.068,-.052,.118],[.102,-.152,.220],[.108,-.268,.305],[.092,-.368,.355]],wS:.028,wM:.036,th:.011,c:['#502e1d','#885233','#c48352']},
 {pts:[[-.014,-.018,.004],[-.036,-.095,.098],[-.048,-.205,.182],[-.048,-.312,.242]],wS:.028,wM:.036,th:.011,c:['#432518','#724228','#a3643c']},
 {pts:[[.014,-.018,.004],[.036,-.095,.098],[.048,-.205,.182],[.048,-.312,.242]],wS:.028,wM:.036,th:.011,c:['#432518','#724228','#a3643c']},
 // 4 delicate breezy outer flyaway strands dancing freely in the alpine wind!
 {pts:[[-.022,.014,.010],[-.082,-.008,.134],[-.132,-.092,.252],[-.152,-.202,.358]],wS:.018,wM:.022,th:.008,c:['#5a3521','#985c38','#d89964']},
 {pts:[[.022,.014,.010],[.082,-.008,.134],[.132,-.092,.252],[.152,-.202,.358]],wS:.018,wM:.022,th:.008,c:['#5a3521','#985c38','#d89964']},
 {pts:[[-.008,.024,.012],[-.028,.020,.145],[-.048,-.046,.288],[-.052,-.142,.425]],wS:.016,wM:.020,th:.007,c:['#5f3924','#a2643d','#e0a26c']},
 {pts:[[.008,.024,.012],[.032,.018,.145],[.054,-.048,.288],[.060,-.146,.425]],wS:.016,wM:.020,th:.007,c:['#5f3924','#a2643d','#e0a26c']}
];
for(let i=0;i<ponyData.length;i++){
 const d=ponyData[i];
 const lock=ribbonLock(ponyAnchor,d.pts,d.wS,d.wM,.003,d.th,[d.pts[2][0]*1.8,.72,1],d.c[0],d.c[1],d.c[2],20);
 ponyLocks.push({...lock,phase:i*.62,amp:.016+(i>=10?.022:0)});
}
// Twin flowing crimson hair-tie silk ribbon tails dancing alongside the ponytail!
const ribbonMat=new T.MeshPhysicalMaterial({color:'#d14632',roughness:.62,sheen:.75,sheenColor:new T.Color('#ff9d78'),side:T.DoubleSide});
const hairRibbons=[];
for(const s of [-1,1]){
 const rGeo=new T.PlaneGeometry(1,1,16,2);
 const rm=new T.Mesh(rGeo,ribbonMat);rm.frustumCulled=false;rm.castShadow=true;ponyAnchor.add(rm);
 hairRibbons.push({mesh:rm,geo:rGeo,side:s,len:s<0?.34:.27});
}

// ============================================================================
// 3. SLEEK JAUNTY TAILORED AVIATOR CAP + BRASS GOGGLES (PROPORTIONED TO 1:5.5!)
// ============================================================================
const capGroup=new T.Group();
capGroup.position.set(0,2.008,-.084);
capGroup.rotation.set(.15,.025,-.045); // Tilted jauntily slightly back so bangs & bright eyes gleam!
bike.add(capGroup);headParts.push(capGroup);
// Sculpted curved dark-leather visor bill
part(capGroup,motorRound,'#593d28',0,-.006,-.112,.175,.016,.168);
// Sleek tailored 8-panel golden-ochre newsboy/aviator crown
sewnVolume(capGroup,[
 [-.022,.152,.152,.004],[.012,.166,.162,.006],[.046,.206,.194,.010],
 [.086,.216,.206,.008],[.124,.202,.192,.002],[.158,.162,.158,-.006],
 [.182,.106,.106,-.014],[.194,.045,.046,-.018],[.196,.004,.004,-.019]
],'#d69c46',8,.075);
// Tailored brown leather hatband + crown brass button + temple brass rivets
sewnVolume(capGroup,[[-.014,.158,.154,-.002],[-.006,.168,.163,-.002],[.012,.170,.165,0],[.022,.162,.158,.001]],'#60422c',8,.010);
part(capGroup,motorRound,'#d4a654',0,.199,-.019,.024,.014,.023);
for(const side of [-1,1])part(capGroup,motorRound,'#d4aa5a',side*.162,.008,.012,.010,.014,.014);
for(let i=0;i<8;i++){
 const a=i*tau/8;
 const seam=[[.022,.176],[.088,.217],[.144,.180],[.180,.116],[.196,.050]].map(([y,r])=>[r*Math.sin(a),y,-.006+r*.94*Math.cos(a)]);
 cord(capGroup,'#ab7c3e',seam,.0034,12);
}
// Leather goggle strap hugging OUTSIDE the tailored cap crown + gleaming rear brass buckle!
const strapPts=[];
for(let i=0;i<=32;i++){
 const a=i*tau/32;
 strapPts.push(V(Math.sin(a)*.216,.064+.010*Math.cos(a),.006+Math.cos(a)*.204));
}
const gStrap=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(strapPts,true),40,.012,6,true),goggleStrapMat);
gStrap.castShadow=true;capGroup.add(gStrap);
const rearBuckle=new T.Mesh(box,goggleBrassMat);rearBuckle.position.set(0,.074,.214);rearBuckle.scale.set(.056,.032,.014);capGroup.add(rearBuckle);
const rearKeeper=new T.Mesh(box,goggleStrapMat);rearKeeper.position.set(.050,.072,.208);rearKeeper.rotation.y=.22;rearKeeper.scale.set(.018,.034,.018);capGroup.add(rearKeeper);
// Proportioned twin brass aviator goggle cups & sky-reflecting clearcoat lenses
for(const side of [-1,1]){
 const cup=new T.Group();cup.position.set(side*.066,.058,-.196);cup.rotation.set(-.14,-side*.25,0);capGroup.add(cup);
 cup.add(new T.Mesh(new T.TorusGeometry(.041,.009,8,20),goggleBrassMat));
 const housing=new T.Mesh(new T.CylinderGeometry(.041,.044,.024,16),goggleStrapMat);housing.rotation.x=Math.PI/2;housing.position.z=.012;cup.add(housing);
 const lens=new T.Mesh(new T.SphereGeometry(.038,14,10,0,tau,0,Math.PI*.48),goggleGlassMat);lens.rotation.x=-Math.PI/2;lens.position.z=-.002;cup.add(lens);
}
const noseBridge=new T.Mesh(cyl,goggleBrassMat);noseBridge.position.set(0,.060,-.206);noseBridge.rotation.z=Math.PI/2;noseBridge.scale.set(.007,.054,.007);capGroup.add(noseBridge);

// Slender graceful neck connecting cleanly from sculpted jaw into linen collar!
const neckMesh=part(bike,new T.CylinderGeometry(.054,.066,.165,18),'#ecc2a1',0,1.765,-.078,1,1,1);
headParts.push(neckMesh);

// Assemble ridingHead pivot cleanly at base of neck
const ridingHead=new T.Group();ridingHead.position.set(0,1.775,-.076);bike.add(ridingHead);
for(const child of headParts){child.position.sub(ridingHead.position);ridingHead.add(child);}

// ============================================================================
// 4. 1:5.5 TAILORED BELTED TRAVELER COAT, SMOOTH LINEN COLLAR & ARTICULATED HANDS
// ============================================================================
// Slender athletic feminine riding coat with flared saddle peplum & cinched waist!
sewnVolume(bike,[
 [1.065,.236,.198,.116],[1.115,.226,.182,.106],[1.185,.192,.152,.092],
 [1.275,.162,.132,.072],[1.365,.186,.152,.050],[1.475,.214,.168,.024],
 [1.585,.230,.156,-.002],[1.655,.216,.138,-.028],[1.705,.152,.112,-.054],[1.735,.096,.092,-.072]
],'#7e563c',8,.032);
// Smooth tailored folded cream linen collar (clean rolled loft — ZERO jagged saw-teeth!)
sewnVolume(bike,[
 [1.662,.166,.126,-.042],[1.695,.162,.122,-.052],[1.730,.128,.104,-.066],[1.756,.092,.088,-.074]
],'#ede0c4',12,.015);
// Smooth sculpted V-neck cream placket + curved tailored lapels + gleaming brass double-breasted buttons!
const vShape=new T.Shape();vShape.moveTo(-.052,.075);vShape.lineTo(.052,.075);vShape.lineTo(0,-.055);vShape.closePath();
const shirtV=new T.Mesh(new T.ExtrudeGeometry(vShape,{depth:.014,bevelEnabled:true,bevelThickness:.004,bevelSize:.004,bevelSegments:2}),new T.MeshPhysicalMaterial({color:'#efe3c8',roughness:.84,sheen:.3}));
shirtV.position.set(0,1.592,-.154);shirtV.rotation.x=-.19;bike.add(shirtV);
const lapelMat=new T.MeshPhysicalMaterial({color:'#6a452f',map:courierFabric,roughness:.84,sheen:.32,sheenColor:new T.Color('#f4dfc0')});
for(const k of [-1,1]){
 const lShape=new T.Shape();lShape.moveTo(0,.072);lShape.lineTo(k*.056,.042);lShape.lineTo(k*.028,-.068);lShape.lineTo(0,-.052);lShape.closePath();
 const lapel=new T.Mesh(new T.ExtrudeGeometry(lShape,{depth:.010,bevelEnabled:true,bevelThickness:.004,bevelSize:.003,bevelSegments:2}),lapelMat);
 lapel.position.set(k*.006,1.588,-.158);lapel.rotation.set(-.18,k*.20,0);bike.add(lapel);
 for(let b=0;b<3;b++){
  const btn=new T.Mesh(cyl,goggleBrassMat);
  btn.position.set(k*.046,1.515-b*.082,-.158+b*.018);btn.rotation.x=Math.PI/2-.20;btn.scale.set(.013,.010,.013);bike.add(btn);
 }
 // Seamless coat-matched tailored shoulder blend (same herringbone tweed & tone — zero ball-joint seam!)
 const shMat=new T.MeshPhysicalMaterial({color:'#7e563c',map:courierFabric,bumpMap:courierFabric,bumpScale:.0018,roughness:.88,sheen:.28,sheenColor:new T.Color('#f4e2c2')});
 const shCap=new T.Mesh(motorRound,shMat);shCap.position.set(k*.200,1.615,-.018);shCap.scale.set(.070,.064,.074);bike.add(shCap);
}
// Subtle tailored left-chest pocket with tiny peeking express letter
const pocket=new T.Mesh(box,lapelMat);pocket.position.set(.104,1.498,-.136);pocket.rotation.set(-.10,.46,0);pocket.scale.set(.056,.050,.010);bike.add(pocket);
const pocketEnv=part(bike,box,'#f4e6c6',.106,1.524,-.132,.042,.024,.006);pocketEnv.rotation.set(-.10,.46,.12);
// Cozy folded crimson wool neck wrap (tucked cleanly around neck base)
sewnVolume(bike,[
 [1.712,.114,.106,-.072],[1.742,.134,.122,-.072],[1.778,.124,.116,-.074],[1.802,.098,.098,-.076]
],'#c84c33',10,.032);
// Sculpted front-left scarf knot
part(bike,motorRound,'#ba422b',-.068,1.742,-.145,.042,.036,.032);

function foldedLimb(points,radii,color){
 const centerline=new T.CatmullRomCurve3(points.map(v=>V(...v))),xyz=[],index=[],colors=[],uv=[];
 for(let j=0;j<=24;j++){
  const t=j/24,axis=centerline.getTangent(t),right=V(1,0,0);right.addScaledVector(axis,-axis.x).normalize();
  const up=axis.clone().cross(right),center=centerline.getPoint(t),at=t*(radii.length-1);
  const radius=T.MathUtils.lerp(radii[Math.floor(at)],radii[Math.min(Math.floor(at)+1,radii.length-1)],at%1);
  for(let i=0;i<=16;i++){
   const a=i*tau/16,elbow=Math.exp(-((t-.48)**2)/.015);
   const fold=.015*Math.sin(a*4+t*6)+.012*Math.sin(a*3-t*9)+elbow*.038*Math.cos(t*48+a*1.2);
   const v=center.clone().addScaledVector(right,Math.cos(a)*radius*(1+fold)).addScaledVector(up,Math.sin(a)*radius*(1+fold));
   xyz.push(v.x,v.y,v.z);uv.push(i/16,t*2);const tint=.96+.04*Math.cos(a*3-t*7);colors.push(tint,tint,tint);
   if(j&&i){const k=j*17+i;index.push(k-18,k-17,k,k-18,k,k-1);}
  }
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(index);geo.computeVertexNormals();
 const m=new T.Mesh(geo,new T.MeshPhysicalMaterial({color,vertexColors:true,map:courierFabric,bumpMap:courierFabric,bumpScale:.0016,roughness:.88,sheen:.28,sheenColor:new T.Color('#f4e2c2'),side:T.DoubleSide}));
 m.castShadow=true;m.receiveShadow=true;bike.add(m);
}
for(const k of [-1,1]){
 // Slender athletic arms reaching gracefully from poised shoulders to the handlebar grips!
 foldedLimb([[k*.198,1.622,-.018],[k*.278,1.522,-.048],[k*.352,1.352,-.115],[k*.392,1.252,-.235],[k*.398,1.236,-.395],[k*.392,1.216,-.542]],
            [.072,.064,.054,.052,.044,.038],'#7e563c');
 // Tailored shoulder epaulette tab + gleaming brass shoulder button
 const ep=part(bike,box,'#5c3e2a',k*.204,1.672,-.018,.092,.014,.048);ep.rotation.z=-k*.24;
 const epBtn=new T.Mesh(cyl,goggleBrassMat);epBtn.position.set(k*.168,1.682,-.018);epBtn.scale.set(.013,.010,.013);bike.add(epBtn);
 // Sleek leather gauntlet cuff with warm tan piping, brass wrist snap & articulated gloved hand with stitched knuckles!
 const cuff=part(bike,new T.CylinderGeometry(.054,.046,.095,12),'#543b2a',k*.394,1.224,-.508,1,1,1);cuff.rotation.x=Math.PI/2-.06;
 const cuffTrim=part(bike,new T.TorusGeometry(.054,.006,6,16),'#b8895a',k*.394,1.227,-.462,1,1,1);cuffTrim.rotation.x=.06;
 const cuffSnap=new T.Mesh(cyl,goggleBrassMat);cuffSnap.position.set(k*.442,1.228,-.508);cuffSnap.rotation.z=Math.PI/2;cuffSnap.scale.set(.009,.008,.009);bike.add(cuffSnap);
 // Sculpted palm + raised stitched knuckle ridge resting on grip
 const palm=part(bike,motorRound,'#4a3425',k*.392,1.216,-.582,.042,.030,.052);palm.rotation.x=.16;
 const knuckle=part(bike,box,'#624632',k*.392,1.236,-.604,.072,.010,.016);knuckle.rotation.x=.14;
 // Opposable thumb curling inward over the handlebar grip!
 cord(bike,'#4e3727',[[k*.362,1.215,-.566],[k*.342,1.226,-.598],[k*.350,1.202,-.626]],.013,8);
 // 4 individual curled gloved fingers wrapping tightly around the grip + chrome brake/clutch hand lever!
 for(let f=0;f<4;f++){
  const fx=k*(.364+f*.019);
  cord(bike,'#483223',[[fx,1.224,-.598],[fx,1.234,-.632],[fx,1.202,-.644],[fx,1.182,-.622]],.0105,8);
 }
 // Vintage chrome brake/clutch lever mounted ahead of the handlebar grip
 cord(bike,'#dcdbd0',[[k*.315,1.198,-.654],[k*.365,1.196,-.672],[k*.428,1.192,-.662]],.008,8);
 // Graceful slender riding breeches (charcoal-olive tailored taper from hip to tall riding boot)
 foldedLimb([[k*.125,1.062,.168],[k*.212,.975,.042],[k*.272,.856,-.155],[k*.282,.790,-.148],[k*.270,.672,-.048],[k*.262,.592,.004]],
            [.104,.092,.076,.066,.056,.048],'#4e564a');
 // Tall calf-high tailored espresso leather riding boot + ankle strap + brass buckle + heeled lug sole!
 part(bike,new T.CylinderGeometry(.062,.068,.215,14),'#523c2c',k*.266,.655,-.024,1,1,1).rotation.x=-.26;
 const bootTop=part(bike,new T.TorusGeometry(.064,.011,6,18),'#644935',k*.276,.754,-.062,1,1,1);bootTop.rotation.x=Math.PI/2-.26;
 const ankleStrap=part(bike,new T.TorusGeometry(.066,.010,6,18),'#3f2c1e',k*.264,.598,-.018,1,1,1);ankleStrap.rotation.x=Math.PI/2-.20;
 const bootBuckle=new T.Mesh(box,goggleBrassMat);bootBuckle.position.set(k*.328,.598,-.018);bootBuckle.scale.set(.012,.024,.026);bike.add(bootBuckle);
 const boot=part(bike,motorRound,'#483527',k*.268,.544,-.054,.074,.064,.145);boot.rotation.x=-.12;
 const sole=part(bike,box,'#26221d',k*.268,.502,-.052,.118,.026,.255);sole.rotation.x=-.10;
}

// Cinched saddle-leather waist belt + gleaming brass buckle + hip map/dispatch tube + compact field altimeter radio pouch!
const waistBelt=part(bike,new T.TorusGeometry(.168,.022,8,28),'#523724',0,1.268,.072,1.06,.86,1);waistBelt.rotation.x=Math.PI/2+.10;
const beltBuckle=new T.Mesh(box,goggleBrassMat);beltBuckle.position.set(.138,1.262,.182);beltBuckle.rotation.y=.65;beltBuckle.scale.set(.042,.044,.016);bike.add(beltBuckle);
const mapTube=part(bike,new T.CylinderGeometry(.032,.032,.25,12),'#785235',.205,1.208,.152,1,1,1);mapTube.rotation.set(.35,.22,-.58);
for(const end of [-.125,.125]){const cap=new T.Mesh(new T.CylinderGeometry(.036,.036,.024,12),goggleBrassMat);cap.position.set(.205+end*.50,1.208+end*.76,.152+end*.32);cap.rotation.set(.35,.22,-.58);bike.add(cap);}
const radioPouch=part(bike,box,'#484f4c',-.185,1.242,.135,.058,.082,.042);radioPouch.rotation.y=-.55;
const radioAnt=new T.Mesh(cyl,new T.MeshStandardMaterial({color:'#c6c8c0',metalness:.85,roughness:.22}));radioAnt.position.set(-.195,1.318,.128);radioAnt.scale.set(.004,.095,.004);bike.add(radioAnt);

// Cross-body pebbled leather postal hip-satchel tucked cleanly on outer left hip (clears the back exo-pack silhouette!)
satchel.position.set(-.228,1.195,.248);satchel.rotation.set(-.05,-.38,-.14);satchel.scale.set(.74,.68,.78);
for(const k of [-1,1])cord(satchel,'#d2a778',[[k*.24,.106,.145],[k*.21,.013,.147],[k*.12,-.031,.15],[k*.050,-.055,.151]],.005);
const letter=part(satchel,box,'#f2e1bc',.103,.189,.053,.23,.14,.010);letter.rotation.z=.18;
part(satchel,cyl,'#b93e2e',.106,.182,.061,.022,.008,.022).rotation.x=Math.PI/2;
const airmail=part(satchel,new T.CylinderGeometry(.026,.026,.22,10),'#d4e4e8',-.105,.186,.042,1,1,1);airmail.rotation.set(.12,.08,.42);
part(satchel,new T.TorusGeometry(.027,.005,6,14),'#c24532',-.105,.186,.042,1,1,1).rotation.set(.12,.08,.42);

// Crisp 512x384 winged postal emblem embossed on satchel flap
const postalMark=brushTexture(512,384,(g,w,h)=>{
 g.scale(w/192,h/144);
 g.strokeStyle='#f3d392';g.lineWidth=7.5;g.lineCap='round';g.lineJoin='round';
 g.beginPath();g.moveTo(62,56);g.lineTo(130,56);g.lineTo(126,97);g.lineTo(65,97);g.closePath();g.stroke();
 g.beginPath();g.moveTo(64,59);g.lineTo(96,82);g.lineTo(128,59);g.stroke();
 for(const sign of [-1,1])for(let i=0;i<3;i++){g.beginPath();g.moveTo(96+sign*(41+i*2),61+i*9);g.lineTo(96+sign*(69-i*5),56+i*10);g.stroke();}
});
const flapBadge=new T.Mesh(new T.PlaneGeometry(.30,.215),new T.MeshStandardMaterial({map:postalMark,transparent:true,depthWrite:false,roughness:.71,polygonOffset:true,polygonOffsetFactor:-1}));
flapBadge.position.set(0,.074,.157);satchel.add(flapBadge);
// Tiny swinging brass postal charm bell dangling from the right corner of the satchel!
const satchelBellPivot=new T.Group();satchelBellPivot.position.set(.21,-.12,.145);satchel.add(satchelBellPivot);
const bellDome=new T.Mesh(new T.SphereGeometry(.024,12,10),goggleBrassMat);bellDome.position.y=-.028;satchelBellPivot.add(bellDome);
const bellRing=new T.Mesh(new T.TorusGeometry(.010,.003,6,12),goggleBrassMat);bellRing.position.y=-.005;satchelBellPivot.add(bellRing);

const hideGrain=brushTexture(192,192,(g,w,h)=>{
 g.fillStyle='#efe4ce';g.fillRect(0,0,w,h);
 for(let i=0;i<3600;i++){
  const x=hash(i*17+43)*w,y=hash(i*23+19)*h;
  g.fillStyle=i%4?'rgba(94,74,58,.14)':'rgba(255,251,224,.38)';
  g.fillRect(x,y,1+hash(i*3)*3,1.2);
 }
});
hideGrain.wrapS=hideGrain.wrapT=T.RepeatWrapping;hideGrain.repeat.set(2.2,2.2);
for(const swatch of ['#9c6847','#b27c55','#855435','#a46c40']){
 const leather=material(swatch);leather.map=hideGrain;leather.bumpMap=hideGrain;leather.bumpScale=.003;leather.roughness=.70;leather.needsUpdate=true;
}

// ============================================================================
// 5. DEATH STRANDING × ALPINE COURIER MOTORCYCLE MASTERWORK
//    Drilled steel brake rotors, red-orange twin-piston calipers, inverted fork boots,
//    finned oil-cooler radiator, smoked windscreen, auxiliary trail pods, titanium cargo cage,
//    5-segment glowing spine telemetry bar & Odradek-inspired brass postal compass!
// ============================================================================
const titaniumMat=new T.MeshStandardMaterial({color:'#6e7573',metalness:.80,roughness:.30});
const gunmetalMat=new T.MeshStandardMaterial({color:'#363c3e',metalness:.72,roughness:.36});
const caliperMat=new T.MeshStandardMaterial({color:'#c94426',metalness:.58,roughness:.28});
const auxFogMat=new T.MeshStandardMaterial({color:'#ffcf78',emissive:'#ffaa38',emissiveIntensity:.35,roughness:.18,metalness:.12});
const dsStrapMat=new T.MeshStandardMaterial({color:'#d89b32',roughness:.72,metalness:.06});
const motoWetMats=[titaniumMat,gunmetalMat,caliperMat];

// Industrial corner-armored stencil decal for reinforced expedition panniers
const stencilTex=brushTexture(192,64,(g,w,h)=>{
 g.fillStyle='#2a3032';g.fillRect(0,0,w,h);
 g.fillStyle='#e4ab3e';g.fillRect(0,0,26,h);
 for(let y=-16;y<h+16;y+=16){g.fillStyle='#2a3032';g.beginPath();g.moveTo(0,y);g.lineTo(26,y+10);g.lineTo(26,y+18);g.lineTo(0,y+8);g.closePath();g.fill();}
 g.fillStyle='#f0e5cc';g.font='bold 24px Consolas,monospace';g.textAlign='left';g.textBaseline='middle';
 g.fillText('MAIL-07',36,h*.42);
 g.fillStyle='#8fd6ce';g.font='bold 14px Consolas,monospace';g.fillText('ALPINE EXPRESS',36,h*.76);
});
const stencilMat=new T.MeshStandardMaterial({map:stencilTex,roughness:.44,metalness:.18});
motoWetMats.push(stencilMat);

// WIDE HARD-SHELL DEATH STRANDING × EXPEDITION ALUMINUM PANNIERS (broad, muscular rear silhouette!)
const hardShellMat=new T.MeshPhysicalMaterial({color:'#3b4549',metalness:.54,roughness:.36,clearcoat:.55,clearcoatRoughness:.22});
const carbonTrimMat=new T.MeshStandardMaterial({color:'#1d2224',metalness:.36,roughness:.48});
const hazardReflectTex=brushTexture(128,32,(g,w,h)=>{
 g.fillStyle='#1f2426';g.fillRect(0,0,w,h);
 g.fillStyle='#f0b428';
 for(let x=-32;x<w+32;x+=24){g.beginPath();g.moveTo(x,h);g.lineTo(x+12,h);g.lineTo(x+24,0);g.lineTo(x+12,0);g.closePath();g.fill();}
});
const hazardReflectMat=new T.MeshStandardMaterial({map:hazardReflectTex,roughness:.38,metalness:.22});
const rearReflectRedMat=new T.MeshPhysicalMaterial({color:'#c82418',emissive:'#ff2a14',emissiveIntensity:.55,roughness:.12,clearcoat:1});
const goldSpringMat=new T.MeshStandardMaterial({color:'#e5b53a',metalness:.76,roughness:.24});
const exoPackMat=new T.MeshPhysicalMaterial({color:'#3e4c44',map:courierFabric,roughness:.76,metalness:.08,sheen:.35,sheenColor:new T.Color('#86a496')});
motoWetMats.push(hardShellMat,carbonTrimMat,goldSpringMat);

// RIDER BACK SILHOUETTE UPGRADE: Death Stranding Titanium Exo-Frame Back Harness + Tactical Expedition Pack + Utility Tube!
{
 const backPack=new T.Group();backPack.position.set(0,1.445,.175);backPack.rotation.x=-.14;bike.add(backPack);
 // Articulated titanium twin-spine exo-frame rails framing the rider's back cleanly
 for(const s of [-1,1]){
  const spineRail=cord(backPack,'#7b8482',[[s*.115,-.19,-.01],[s*.135,.01,.045],[s*.128,.21,.015],[s*.095,.25,-.075]],.013,12);
  spineRail.material=titaniumMat;
  // Molded shoulder exo-clamps & ochre quick-release harness buckles
  const shClamp=new T.Mesh(box,gunmetalMat);shClamp.position.set(s*.135,.225,-.025);shClamp.rotation.set(-.25,0,-s*.18);shClamp.scale.set(.056,.024,.095);backPack.add(shClamp);
  const shBkl=new T.Mesh(box,dsStrapMat);shBkl.position.set(s*.128,.165,.048);shBkl.scale.set(.032,.042,.018);backPack.add(shBkl);
 }
 // Horizontal CNC cross-braces locking the exo-frame together
 for(const cy of [-.14,.04,.18]){
  bar(backPack,'#6e7573',[-.13,cy,.038],[.13,cy,.038],.011).material=titaniumMat;
 }
 // Sculpted multi-layer tactical courier hard-pack mounted on the exo-frame (adds crisp V-taper volume!)
 const mainCase=new T.Mesh(box,exoPackMat);mainCase.position.set(0,.025,.075);mainCase.scale.set(.265,.305,.115);backPack.add(mainCase);
 const topLid=new T.Mesh(box,hardShellMat);topLid.position.set(0,.165,.082);topLid.rotation.x=-.12;topLid.scale.set(.282,.072,.128);backPack.add(topLid);
 const lowerShell=new T.Mesh(box,carbonTrimMat);lowerShell.position.set(0,-.115,.080);lowerShell.scale.set(.276,.078,.122);backPack.add(lowerShell);
 // Diagonal hazard reflector stripe + Bridges cyan telemetry micro-strip + brass latch buckles on back pack!
 const packHaz=new T.Mesh(new T.PlaneGeometry(.24,.032),hazardReflectMat);packHaz.position.set(0,.165,.148);backPack.add(packHaz);
 const packLed=new T.Mesh(box,new T.MeshStandardMaterial({color:'#053842',emissive:'#00dcff',emissiveIntensity:1.15,roughness:.18}));
 packLed.position.set(.085,.082,.136);packLed.scale.set(.062,.014,.010);backPack.add(packLed);
 for(const sx of [-.085,.085]){
  const strap=new T.Mesh(box,dsStrapMat);strap.position.set(sx,.025,.135);strap.scale.set(.022,.28,.012);backPack.add(strap);
  const latch=new T.Mesh(box,goggleBrassMat);latch.position.set(sx,-.052,.142);latch.scale.set(.032,.036,.016);backPack.add(latch);
 }
 // Side-mounted anodized titanium dispatch canister + whip telemetry antenna on right pack flank
 const canister=new T.Mesh(new T.CylinderGeometry(.032,.032,.22,14),titaniumMat);canister.position.set(.168,.015,.072);canister.rotation.z=-.08;backPack.add(canister);
 const canCap=new T.Mesh(new T.CylinderGeometry(.036,.036,.025,14),goggleBrassMat);canCap.position.set(.176,.122,.072);canCap.rotation.z=-.08;backPack.add(canCap);
 const whipAnt=new T.Mesh(cyl,titaniumMat);whipAnt.position.set(.152,.32,.055);whipAnt.rotation.set(-.18,0,-.12);whipAnt.scale.set(.0045,.28,.0045);backPack.add(whipAnt);
 const antTip=new T.Mesh(motorRound,new T.MeshStandardMaterial({color:'#ffaa30',emissive:'#ff8818',emissiveIntensity:1.1}));antTip.position.set(.174,.452,.030);antTip.scale.set(.011,.011,.011);backPack.add(antTip);
}

for(const k of [-1,1]){
 // Broad, muscular chamfered aluminum-alloy expedition side cases with integrated leather heritage inlay & rear reflectors!
 const pannier=new T.Group();pannier.position.set(k*.342,.795,.855);pannier.rotation.set(-.05,0,-k*.035);bike.add(pannier);
 const boxBody=new T.Mesh(box,hardShellMat);boxBody.scale.set(.215,.365,.545);pannier.add(boxBody);
 const lidCap=new T.Mesh(box,titaniumMat);lidCap.position.set(0,.192,0);lidCap.scale.set(.228,.048,.562);pannier.add(lidCap);
 const lowerSkid=new T.Mesh(box,carbonTrimMat);lowerSkid.position.set(0,-.185,0);lowerSkid.scale.set(.224,.042,.556);pannier.add(lowerSkid);
 // Warm saddle-leather courier heritage side panel inlaid on outer face
 const leatherPanel=part(pannier,box,'#8a5636',k*.106,.005,0,.014,.255,.435);
 for(const tz of [-.14,.14]){
  const strapH=new T.Mesh(box,dsStrapMat);strapH.position.set(k*.114,.01,tz);strapH.scale.set(.010,.30,.028);pannier.add(strapH);
  const bklH=new T.Mesh(box,goggleBrassMat);bklH.position.set(k*.118,.08,tz);bklH.scale.set(.014,.042,.042);pannier.add(bklH);
 }
 // 8 reinforced carbon-alloy corner bumpers around every edge
 for(const cy of [-.175,.175])for(const cz of [-.26,.26]){
  const cb=new T.Mesh(box,carbonTrimMat);cb.position.set(0,cy,cz);cb.scale.set(.238,.056,.056);pannier.add(cb);
 }
 // HIGH-IMPACT REAR FACE DETAILS (directly facing chase camera!): hazard chevron band + crimson reflector bar + brushed alloy latch + MAIL-07 stencil!
 const rearHaz=new T.Mesh(new T.PlaneGeometry(.175,.046),hazardReflectMat);rearHaz.position.set(0,.118,.275);pannier.add(rearHaz);
 const rearRefl=new T.Mesh(box,rearReflectRedMat);rearRefl.position.set(0,-.112,.275);rearRefl.scale.set(.152,.034,.010);pannier.add(rearRefl);
 const rearLatch=new T.Mesh(box,titaniumMat);rearLatch.position.set(0,.018,.277);rearLatch.scale.set(.075,.085,.018);pannier.add(rearLatch);
 const rearTag=new T.Mesh(new T.PlaneGeometry(.17,.058),stencilMat);rearTag.position.set(0,-.048,.276);pannier.add(rearTag);
 // Top alloy tie-down loops on pannier lids
 for(const lz of [-.15,.15]){
  const lp=new T.Mesh(new T.TorusGeometry(.022,.005,6,12),titaniumMat);lp.position.set(0,.222,lz);lp.rotation.y=Math.PI/2;pannier.add(lp);
 }
}
// Tubular brushed-titanium Death Stranding rear expedition cargo cage & protective pannier crash bars!
for(const side of [-1,1]){
 const cageRail=cord(bike,'#6e7573',[[side*.165,.668,.391],[side*.215,.825,.635],[side*.235,1.015,.845],[side*.215,1.025,.422]],.021);
 cageRail.material=titaniumMat;
 // Outer heavy-duty titanium crash hoop wrapping the wide hard pannier
 const hoop=cord(bike,'#6e7573',[[side*.445,.595,.555],[side*.468,.615,1.095],[side*.458,.965,1.125],[side*.435,.985,.585]],.016);
 hoop.material=titaniumMat;
 // Diagonal lower rear tie strut connecting crash hoop cleanly underneath pannier to tail subframe (leaves MAIL-07 & reflector 100% unobstructed!)
 bar(bike,'#6e7573',[side*.455,.615,1.085],[side*.195,.645,1.24],.014).material=titaniumMat;
}
// Wide machined rear spoiler/cargo bridge connecting left & right hoops behind the bedroll!
bar(bike,'#6e7573',[-.34,1.015,.945],[.34,1.015,.945],.020).material=titaniumMat;
bar(bike,'#6e7573',[-.26,1.115,.925],[.26,1.115,.925],.016).material=titaniumMat;

// DEATH STRANDING DIEGETIC REAR SPINE TELEMETRY BAR (wide high-visibility 5-segment Bridges cyan/gold/crimson bar!)
const dsSpineHousing=new T.Mesh(box,carbonTrimMat);dsSpineHousing.position.set(0,1.132,.955);dsSpineHousing.rotation.x=-.24;dsSpineHousing.scale.set(.345,.052,.050);bike.add(dsSpineHousing);
for(const cx of [-.125,.125]){const mnt=new T.Mesh(box,titaniumMat);mnt.position.set(cx,1.116,.932);mnt.scale.set(.028,.028,.038);bike.add(mnt);}
const dsCells=[];
for(let i=0;i<5;i++){
 const cMat=new T.MeshStandardMaterial({color:'#05363f',emissive:'#00dcff',emissiveIntensity:1.15,roughness:.14,metalness:.10});
 const cell=new T.Mesh(box,cMat);
 cell.position.set(-.124+i*.062,1.138,.980);cell.rotation.x=-.24;cell.scale.set(.046,.024,.012);
 bike.add(cell);dsCells.push(cMat);
}

// HERO SIGNATURE: Odradek-Inspired Articulated Folding Brass Alpine Wind-Sensor & Postal Compass!
// Projected further out & slightly higher on the outer-left rear frame so its silhouette stands out unmistakably in chase view!
const odradekArm=new T.Group();odradekArm.position.set(-.295,1.065,.865);bike.add(odradekArm);
const oJoint1=new T.Mesh(cyl,gunmetalMat);oJoint1.scale.set(.026,.046,.026);odradekArm.add(oJoint1);
const oStrut1=bar(odradekArm,'#363c3e',[0,.01,0],[-.165,.215,-.018],.014);oStrut1.material=gunmetalMat;
const oElbow=new T.Mesh(motorRound,goggleBrassMat);oElbow.position.set(-.165,.215,-.018);oElbow.scale.set(.021,.021,.021);odradekArm.add(oElbow);
const oStrut2=bar(odradekArm,'#6e7573',[-.165,.215,-.018],[-.235,.385,-.042],.011);oStrut2.material=titaniumMat;
const odradekHead=new T.Group();odradekHead.position.set(-.235,.395,-.042);odradekArm.add(odradekHead);
// Central glowing Bridges cyan->amber compass beacon core
const odradekCoreMat=new T.MeshStandardMaterial({color:'#063c44',emissive:'#00dcff',emissiveIntensity:1.05,roughness:.15});
const oCore=new T.Mesh(new T.CylinderGeometry(.027,.027,.022,14),odradekCoreMat);oCore.rotation.x=Math.PI/2;odradekHead.add(oCore);
const oRing=new T.Mesh(new T.TorusGeometry(.036,.007,8,18),goggleBrassMat);odradekHead.add(oRing);
// 4 articulated miniature brass Odradek scanner petals opening gently when approaching a postal seal!
const odradekPetals=[];
for(let p=0;p<4;p++){
 const a=p*Math.PI/2+Math.PI/4;
 const pPivot=new T.Group();pPivot.rotation.z=a;odradekHead.add(pPivot);
 const blade=new T.Mesh(box,goggleBrassMat);blade.position.set(0,.064,0);blade.scale.set(.016,.058,.007);pPivot.add(blade);
 const tipGlow=new T.Mesh(box,odradekCoreMat);tipGlow.position.set(0,.092,0);tipGlow.scale.set(.009,.014,.008);pPivot.add(tipGlow);
 odradekPetals.push(pPivot);
}
// Miniature 3-cup brass anemometer spinning on top of the Odradek compass!
const anemometer=new T.Group();anemometer.position.set(0,.052,0);odradekHead.add(anemometer);
const aStem=new T.Mesh(cyl,goggleBrassMat);aStem.scale.set(.004,.045,.004);anemometer.add(aStem);
for(let v=0;v<3;v++){
 const a=v*tau/3;
 const arm=new T.Mesh(cyl,goggleBrassMat);arm.position.set(Math.cos(a)*.022,.022,Math.sin(a)*.022);arm.rotation.set(0,-a,Math.PI/2);arm.scale.set(.003,.042,.003);anemometer.add(arm);
 const cup=new T.Mesh(motorRound,goggleBrassMat);cup.position.set(Math.cos(a)*.044,.022,Math.sin(a)*.044);cup.scale.set(.010,.010,.010);anemometer.add(cup);
}

cord(bike,'#47483c',[[.35,1.186,-.634],[.155,1.134,-.792],[.109,.948,-.866],[.131,.751,-.797],[.145,.481,-.873]],.011);

// Woven alpine striped wool bedroll secured with ochre expedition ratchet straps & alloy tension buckles!
const blanketTex=brushTexture(256,128,(g,w,h)=>{
 g.fillStyle='#c9b07e';g.fillRect(0,0,w,h);
 for(const [x,bw,hex] of [[24,18,'#9d4836'],[48,8,'#3a6362'],[186,8,'#3a6362'],[200,18,'#9d4836'],[118,20,'#e6d5ad']]){g.fillStyle=hex;g.fillRect(x,0,bw,h);}
 for(let y=0;y<h;y+=3){g.fillStyle='rgba(75,58,42,.10)';g.fillRect(0,y,w,1);}
});
const rollPack=part(bike,new T.CylinderGeometry(.113,.113,.55,32),'#ffffff',0,1.066,.750,1,1,1);rollPack.rotation.z=Math.PI/2;
rollPack.material=new T.MeshPhysicalMaterial({map:blanketTex,bumpMap:blanketTex,bumpScale:.0035,roughness:.90,sheen:.42,sheenColor:new T.Color('#f5e5c2')});
for(const x of [-.176,.176]){
 const tie=new T.Mesh(new T.TorusGeometry(.116,.014,6,24),dsStrapMat);tie.position.set(x,1.066,.750);tie.rotation.y=Math.PI/2;bike.add(tie);
 const bkl=new T.Mesh(box,titaniumMat);bkl.position.set(x,1.170,.802);bkl.rotation.x=-.45;bkl.scale.set(.038,.028,.016);bike.add(bkl);
}
// Criss-crossing ochre expedition tension webbing over the bedroll
for(const k of [-1,1]){
 const web=cord(bike,'#d89b32',[[k*.175,1.162,.690],[0,1.184,.765],[-k*.175,1.158,.835]],.0085,10);
 web.material=dsStrapMat;
}
for(const k of [-1,1]){
 const spiral=[];
 for(let i=0;i<=24;i++){const a=i*.37,r=.018+i*.0035;spiral.push([k*.278,1.066+r*Math.sin(a),.750+r*Math.cos(a)]);}
 cord(bike,'#8c7658',spiral,.004);
}
function enamelFender(z,start,end,rimSpan=.132){
 const pos=[],indices=[];
 for(let i=0;i<=28;i++){
  const a=start+(end-start)*i/28;
  for(let j=0;j<=8;j++){
   const v=(j-4)/4,r=.462+.036*(1-v*v);
   pos.push(v*rimSpan,C.radius+r*Math.sin(a),z+r*Math.cos(a));
   if(i&&j){const p=i*9+j;indices.push(p-10,p-9,p,p-10,p,p-1);}
  }
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(indices);geo.computeVertexNormals();
 const fMat=new T.MeshPhysicalMaterial({color:'#386f6b',roughness:.26,metalness:.30,clearcoat:.88,clearcoatRoughness:.14,envMapIntensity:1.22,side:T.DoubleSide});
 motoWetMats.push(fMat);
 const m=new T.Mesh(geo,fMat);m.castShadow=true;bike.add(m);
}
enamelFender(.88,-.18,Math.PI*.95,.168);enamelFender(-.87,.38,Math.PI*.85,.124);
for(const side of [-1,1])cord(bike,'#94998b',[[side*.156,.442,.878],[side*.168,.604,1.155],[side*.148,.664,1.305]],.016);

// HIGH-IMPACT DEATH STRANDING × ADV DUAL-WING LED TAILLIGHT CLUSTER + CARBON AERO SPOILER COWL!
const tailCowl=new T.Mesh(box,carbonTrimMat);tailCowl.position.set(0,.732,1.325);tailCowl.rotation.x=-.18;tailCowl.scale.set(.385,.076,.115);bike.add(tailCowl);
const tailBezel=new T.Mesh(box,titaniumMat);tailBezel.position.set(0,.752,1.335);tailBezel.rotation.x=-.18;tailBezel.scale.set(.405,.024,.095);bike.add(tailBezel);
const tailLedMat=new T.MeshStandardMaterial({color:'#7a0b06',emissive:'#ff2c14',emissiveIntensity:1.15,roughness:.14,metalness:.10});
// Central high-mount core brake bar (keeps variable name `tail` for full compatibility!)
const tail=new T.Mesh(box,tailLedMat);tail.position.set(0,.726,1.384);tail.rotation.x=-.18;tail.scale.set(.145,.034,.020);bike.add(tail);
// Twin fierce upswept boomerang LED taillight wings flanking the center bar!
for(const k of [-1,1]){
 const wing=new T.Mesh(box,tailLedMat);wing.position.set(k*.128,.736,1.380);wing.rotation.set(-.18,-k*.16,k*.24);wing.scale.set(.125,.024,.018);bike.add(wing);
 const wingSub=new T.Mesh(box,tailLedMat);wingSub.position.set(k*.115,.706,1.376);wingSub.rotation.set(-.18,-k*.16,k*.10);wingSub.scale.set(.092,.014,.014);bike.add(wingSub);
 // Sleek LED blade amber turn indicators integrated into outer spoiler tips
 const bladeTurn=new T.Mesh(box,new T.MeshStandardMaterial({color:'#e89634',emissive:'#ff9218',emissiveIntensity:.65,roughness:.20}));
 bladeTurn.position.set(k*.208,.744,1.362);bladeTurn.rotation.set(-.14,-k*.25,k*.22);bladeTurn.scale.set(.055,.018,.018);bike.add(bladeTurn);
}
// Crisp white LED license plate micro-illuminator under the tail cowl
const plateLed=new T.Mesh(box,new T.MeshBasicMaterial({color:'#fff6dc'}));plateLed.position.set(0,.688,1.362);plateLed.scale.set(.095,.010,.012);bike.add(plateLed);
const plateTex=brushTexture(256,128,(g,w,h)=>{
 g.fillStyle='#ede0be';g.fillRect(0,0,w,h);
 g.strokeStyle='#2f5958';g.lineWidth=8;g.strokeRect(8,8,w-16,h-16);
 g.strokeStyle='#c99d56';g.lineWidth=3;g.strokeRect(15,15,w-30,h-30);
 g.fillStyle='#294c4c';g.font='bold 52px Georgia,"SimSun",serif';g.textAlign='center';g.textBaseline='middle';
 g.fillText('风邮·07',w/2,h/2+3);
});
const plate=new T.Mesh(box,new T.MeshPhysicalMaterial({map:plateTex,roughness:.36,metalness:.14,clearcoat:.65,clearcoatRoughness:.22}));
plate.position.set(0,.575,1.392);plate.scale.set(.232,.114,.015);plate.rotation.x=-.20;bike.add(plate);
for(const x of [-.095,.095]){const stud=new T.Mesh(motorRound,goggleBrassMat);stud.position.set(x,.618,1.394);stud.scale.set(.009,.009,.008);bike.add(stud);}
// Lower rubber mudflap guard cleanly positioned behind license plate with zero fender intersection
const mudFlap=new T.Mesh(box,carbonTrimMat);mudFlap.position.set(0,.440,1.374);mudFlap.rotation.x=-.20;mudFlap.scale.set(.188,.115,.012);bike.add(mudFlap);
// Sculpted chrome bezel & ruby cat's-eye fender reflector right below the license plate!
const reflRim=new T.Mesh(new T.TorusGeometry(.024,.005,8,16),new T.MeshStandardMaterial({color:'#dcdbd0',metalness:.88,roughness:.16}));
reflRim.position.set(0,.492,1.384);reflRim.rotation.x=-.20;bike.add(reflRim);
const reflEye=new T.Mesh(motorRound,new T.MeshPhysicalMaterial({color:'#b8281c',emissive:'#c01e12',emissiveIntensity:.55,roughness:.12,clearcoat:1}));
reflEye.position.set(0,.492,1.388);reflEye.scale.set(.021,.021,.010);bike.add(reflEye);
// Vintage domed brass handlebar bell perched beside the left grip!
const hbBell=new T.Mesh(new T.SphereGeometry(.026,14,10,0,tau,0,Math.PI*.56),goggleBrassMat);
hbBell.position.set(-.278,1.224,-.636);bike.add(hbBell);
const hbBellBase=new T.Mesh(cyl,goggleBrassMat);hbBellBase.position.set(-.278,1.212,-.636);hbBellBase.scale.set(.024,.014,.024);bike.add(hbBellBase);

// DRILLED VENTILATED STEEL BRAKE ROTORS + ANODIZED RED-ORANGE TWIN-PISTON CALIPERS (Front & Rear wheels!)
const rotorTex=brushTexture(256,256,(g,w,h)=>{
 g.clearRect(0,0,w,h);
 // Outer machined steel braking surface
 g.fillStyle='#c4c8c6';g.beginPath();g.arc(128,128,122,0,tau);g.fill();
 // Radial brushed steel sheen
 for(let i=0;i<36;i++){const a=i*tau/36;g.strokeStyle='rgba(255,255,255,.22)';g.lineWidth=2;g.beginPath();g.moveTo(128+Math.cos(a)*74,128+Math.sin(a)*74);g.lineTo(128+Math.cos(a)*120,128+Math.sin(a)*120);g.stroke();}
 // Dark anodized inner spider carrier + brass floating bobbins
 g.fillStyle='#3d4244';g.beginPath();g.arc(128,128,74,0,tau);g.fill();
 g.globalCompositeOperation='destination-out';
 g.beginPath();g.arc(128,128,44,0,tau);g.fill();
 // Cross-drilled ventilation holes around rotor face!
 for(let i=0;i<18;i++){
  const a=i*tau/18;
  for(const [r,da] of [[88,0],[101,.08],[113,.16]]){
   g.beginPath();g.arc(128+Math.cos(a+da)*r,128+Math.sin(a+da)*r,4.2,0,tau);g.fill();
  }
 }
 g.globalCompositeOperation='source-over';
 for(let i=0;i<8;i++){const a=i*tau/8;g.fillStyle='#d4ab5a';g.beginPath();g.arc(128+Math.cos(a)*73,128+Math.sin(a)*73,5.5,0,tau);g.fill();}
});
const rotorMat=new T.MeshStandardMaterial({map:rotorTex,transparent:true,alphaTest:.4,metalness:.86,roughness:.24,side:T.DoubleSide});
for(let wi=0;wi<2;wi++){
 const rRad=wi===0?.192:.162;
 const disc=new T.Mesh(new T.PlaneGeometry(rRad*2,rRad*2),rotorMat);
 disc.position.set(.076,0,0);disc.rotation.y=Math.PI/2;wheels[wi].add(disc);
 // Sculpted vermilion anodized twin-piston brake caliper gripping the rotor (unsprung on axle/fork!)
 const wz=wi===0?-.87:.88;
 const cal=new T.Mesh(box,caliperMat);
 cal.position.set(.088,C.radius+(wi===0?.05:.11),wz+(wi===0?.145:-.095));
 cal.rotation.x=wi===0?-.45:.55;cal.scale.set(.048,.092,.068);
 bike.add(cal);forkSliders.push(cal);
}

// INVERTED FORK GAITER BOOTS (100% COAXIAL WITH STANCHION!), MACHINED TRIPLE CLAMPS, HYDRAULIC DAMPER, OIL-COOLER RADIATOR & SMOKED WINDSCREEN!
const forkAngle=Math.atan2(.123,.352);
for(const k of [-1,1]){
 // 7 snug coaxial matte-black pleated rubber fork gaiter rings wrapping the exposed fork stanchion cleanly!
 for(let b=0;b<7;b++){
  const u=.12+b*.085,y=.718+u*.352,z=-.767+u*.123;
  const bootRing=new T.Mesh(new T.TorusGeometry(.032,.011,8,16),material('#232626'));
  bootRing.position.set(k*.132,y,z);bootRing.rotation.x=Math.PI/2+forkAngle;bike.add(bootRing);forkSliders.push(bootRing);
 }
 // Twin Death-Stranding-style auxiliary trail fog pods flanking the upper forks!
 const podH=new T.Mesh(new T.CylinderGeometry(.042,.038,.082,14),gunmetalMat);
 podH.position.set(k*.175,.985,-.775);podH.rotation.x=Math.PI/2;bike.add(podH);
 const podLens=new T.Mesh(new T.CircleGeometry(.034,14),auxFogMat);
 podLens.position.set(k*.175,.985,-.817);podLens.rotation.y=Math.PI;bike.add(podLens);
 const podRing=new T.Mesh(new T.TorusGeometry(.038,.006,6,16),goggleBrassMat);
 podRing.position.set(k*.175,.985,-.816);bike.add(podRing);
}
// Machined aluminum upper & lower triple clamps + compact hydraulic steering damper
for(const [cy,cz] of [[1.155,-.618],[.965,-.685]]){
 const clampB=new T.Mesh(box,titaniumMat);clampB.position.set(0,cy,cz);clampB.rotation.x=-.35;clampB.scale.set(.31,.028,.075);bike.add(clampB);
}
const damper=new T.Mesh(cyl,goggleBrassMat);damper.position.set(0,1.115,-.648);damper.rotation.z=Math.PI/2;damper.scale.set(.014,.21,.014);bike.add(damper);

// Exposed front finned aluminum oil-cooler radiator with stone guard mesh & braided steel oil hoses!
const radCore=new T.Mesh(box,gunmetalMat);radCore.position.set(0,.785,-.595);radCore.rotation.x=-.24;radCore.scale.set(.24,.16,.042);bike.add(radCore);
const radFrame=new T.Mesh(box,titaniumMat);radFrame.position.set(0,.785,-.600);radFrame.rotation.x=-.24;radFrame.scale.set(.265,.185,.028);bike.add(radFrame);
for(let f=-3;f<=3;f++){
 const fin=new T.Mesh(box,titaniumMat);fin.position.set(0,.785+f*.021,-.617-f*.005);fin.rotation.x=-.24;fin.scale.set(.23,.007,.012);bike.add(fin);
}
for(const k of [-1,1]){
 const hose=cord(bike,'#a2a8a4',[[k*.125,.75,-.58],[k*.155,.70,-.44],[k*.145,.64,-.22]],.010,10);
 hose.material=titaniumMat;
}

// Smoked translucent aerodynamic mini windscreen / cowl fairing arching cleanly above the headlamp with machined gunmetal edge trim!
{
 const wsPts=[],wsIdx=[];
 for(let j=0;j<=8;j++){
  const v=j/8,y=1.18+v*.24,z=-.865+v*.175;
  for(let i=0;i<=12;i++){
   const u=(i/12-.5)*2,ang=u*.92,r=.172-.036*v;
   wsPts.push(Math.sin(ang)*r,y,z-(Math.cos(ang)-1)*r*.65);
   if(j&&i){const p=j*13+i;wsIdx.push(p-14,p-13,p,p-14,p,p-1);}
  }
 }
 const wsGeo=new T.BufferGeometry();wsGeo.setAttribute('position',new T.Float32BufferAttribute(wsPts,3));wsGeo.setIndex(wsIdx);wsGeo.computeVertexNormals();
 const wsMat=new T.MeshPhysicalMaterial({color:'#152428',roughness:.07,metalness:.18,transparent:true,opacity:.68,clearcoat:1,clearcoatRoughness:.04,envMapIntensity:1.6,side:T.DoubleSide});
 motoWetMats.push(wsMat);
 const wsMesh=new T.Mesh(wsGeo,wsMat);bike.add(wsMesh);
 // Crisp perimeter trim edge along top & sides of the smoked windscreen
 const rimTop=[];for(let i=0;i<=12;i++){const u=(i/12-.5)*2,ang=u*.92,r=.136;rimTop.push([Math.sin(ang)*r,1.42,-.690-(Math.cos(ang)-1)*r*.65]);}
 cord(bike,'#2b3436',rimTop,.007,14).material=gunmetalMat;
 for(const k of [-1,1])bar(bike,'#6e7573',[k*.125,1.165,-.665],[k*.135,1.265,-.795],.010).material=titaniumMat;
}

const chromeMat=new T.MeshStandardMaterial({color:'#dcdbd0',metalness:.88,roughness:.16});
motoWetMats.push(chromeMat);
const amberTurnMat=new T.MeshStandardMaterial({color:'#e89634',emissive:'#d4751c',emissiveIntensity:.35,roughness:.25,metalness:.15});
for(const k of [-1,1]){
 const stalk=new T.Mesh(cyl,chromeMat);stalk.position.set(k*.34,1.30,-.64);stalk.rotation.z=-k*.28;stalk.scale.set(.009,.19,.009);bike.add(stalk);
 const mirHead=new T.Mesh(new T.CylinderGeometry(.062,.056,.024,18),chromeMat);mirHead.position.set(k*.375,1.385,-.635);mirHead.rotation.set(Math.PI/2-.08,k*.15,0);bike.add(mirHead);
 const mirGlass=new T.Mesh(new T.CircleGeometry(.054,18),goggleGlassMat);mirGlass.position.set(k*.374,1.385,-.621);mirGlass.rotation.y=k*.15;bike.add(mirGlass);
 const kPad=part(bike,motorRound,'#262b2d',k*.222,.915,-.315,.036,.085,.175);kPad.rotation.set(-.12,k*.08,0);
}
const dialTex=brushTexture(128,128,(g,w,h)=>{
 g.fillStyle='#f4ead0';g.beginPath();g.arc(64,64,58,0,tau);g.fill();
 g.strokeStyle='#354242';g.lineWidth=4;g.beginPath();g.arc(64,64,50,0,tau);g.stroke();
 for(let i=0;i<10;i++){const a=-2.3+i*.51;g.beginPath();g.moveTo(64+Math.cos(a)*36,64+Math.sin(a)*36);g.lineTo(64+Math.cos(a)*46,64+Math.sin(a)*46);g.stroke();}
 g.fillStyle='#c99a4a';g.beginPath();g.arc(64,64,6,0,tau);g.fill();
});
const speedoBezel=new T.Mesh(new T.CylinderGeometry(.056,.060,.048,18),goggleBrassMat);speedoBezel.position.set(0,1.225,-.665);speedoBezel.rotation.x=-.42;bike.add(speedoBezel);
const speedoFace=new T.Mesh(new T.CircleGeometry(.049,18),new T.MeshStandardMaterial({map:dialTex,emissive:'#ffcf82',emissiveMap:dialTex,emissiveIntensity:.25,roughness:.3}));
speedoFace.position.set(0,1.248,-.654);speedoFace.rotation.x=-Math.PI/2-.42;bike.add(speedoFace);
// Live speed-reactive crimson analog speedometer needle pivoting right over the brass dial!
const speedoNeedlePivot=new T.Group();speedoNeedlePivot.position.set(0,1.251,-.653);speedoNeedlePivot.rotation.x=-.42;bike.add(speedoNeedlePivot);
const speedoNeedle=part(speedoNeedlePivot,box,'#c83c26',0,.002,-.018,.006,.004,.038);
const lampRing=new T.Mesh(new T.TorusGeometry(.124,.015,8,24),chromeMat);lampRing.position.set(0,1.08,-.888);bike.add(lampRing);
// Vintage chrome headlamp visor eyebrow + strapped leather fork tool roll below the headlamp!
const lampHood=new T.Mesh(new T.CylinderGeometry(.126,.126,.065,20,1,true,-Math.PI*.42,Math.PI*.84),chromeMat);
lampHood.position.set(0,1.08,-.915);lampHood.rotation.set(Math.PI/2,0,0);bike.add(lampHood);
const toolRoll=part(bike,new T.CylinderGeometry(.054,.054,.27,18),'#6b442b',0,.905,-.785,1,1,1);toolRoll.rotation.z=Math.PI/2;
for(const tx of [-.082,.082]){
 const tStrap=part(bike,new T.TorusGeometry(.056,.009,6,18),'#4b2f1c',tx,.905,-.785,1,1,1);tStrap.rotation.y=Math.PI/2;
 const tBkl=new T.Mesh(box,goggleBrassMat);tBkl.position.set(tx,.925,-.842);tBkl.scale.set(.022,.022,.010);bike.add(tBkl);
}
for(const wheel of wheels)for(const s of [-1,1]){
 const hubCap=new T.Mesh(new T.CylinderGeometry(.032,.036,.022,12),goggleBrassMat);
 hubCap.position.set(s*.078,0,0);hubCap.rotation.z=Math.PI/2;wheel.add(hubCap);
}
const fuelCap=new T.Mesh(new T.CylinderGeometry(.044,.048,.024,14),goggleBrassMat);fuelCap.position.set(0,1.148,-.44);fuelCap.rotation.x=-.14;bike.add(fuelCap);
for(let r=0;r<5;r++){const rib=part(bike,motorRound,'#554236',0,1.088,.08+r*.095,.185,.022,.042);rib.rotation.x=-.04;}
const crank=part(bike,cyl,'#ada896',.224,.624,-.037,.123,.045,.123);crank.rotation.z=Math.PI/2;
for(let j=0;j<6;j++){const a=j*tau/6;part(bike,motorRound,'#5c6159',.249,.624+.102*Math.sin(a),-.037+.102*Math.cos(a),.008,.012,.012);}
// SYMMETRIC DUAL HIGH-MOUNT UPSWEPT TITANIUM SPORT EXHAUSTS WITH CARBON END-CAPS & HEAT-BLUED BURN TIPS!
const exhaustPipeMat=new T.MeshStandardMaterial({color:'#a6a89c',roughness:.24,metalness:.80});
const heatTipMat=new T.MeshPhysicalMaterial({color:'#3f649c',metalness:.92,roughness:.18,clearcoat:.90,clearcoatRoughness:.10});
motoWetMats.push(exhaustPipeMat,heatTipMat);
for(const s of [-1,1]){
 const header=cord(bike,'#9a856d',[[s*.125,.755,-.195],[s*.180,.735,-.325],[s*.225,.555,-.365],[s*.245,.405,-.185],[s*.265,.405,.185],[s*.285,.445,.565]],.038,18);
 header.material=exhaustPipeMat;
 // Upswept muscular brushed-titanium sport muffler canister flanking each side of the wide rear wheel!
 const can=new T.Mesh(new T.CylinderGeometry(.064,.056,.58,18),exhaustPipeMat);
 can.position.set(s*.292,.545,.865);can.rotation.set(Math.PI/2-.24,s*.04,0);bike.add(can);
 // Carbon-fiber angled slash-cut end cap + glowing heat-blued titanium burn ring + dark inner bore!
 const capEnd=new T.Mesh(new T.CylinderGeometry(.058,.065,.075,18),carbonTrimMat);
 capEnd.position.set(s*.298,.618,1.148);capEnd.rotation.set(Math.PI/2-.24,s*.04,0);bike.add(capEnd);
 const burnRing=new T.Mesh(new T.CylinderGeometry(.050,.056,.058,18,1,true),heatTipMat);
 burnRing.position.set(s*.300,.632,1.182);burnRing.rotation.set(Math.PI/2-.24,s*.04,0);bike.add(burnRing);
 const bore=new T.Mesh(new T.CylinderGeometry(.044,.044,.025,16),material('#16191a'));
 bore.position.set(s*.301,.636,1.196);bore.rotation.set(Math.PI/2-.24,s*.04,0);bike.add(bore);
 // Dual titanium clamp straps & perforated carbon heat-shield
 for(const tz of [.70,.98]){
  const band=new T.Mesh(new T.CylinderGeometry(.067,.067,.024,18),titaniumMat);
  band.position.set(s*.292,.545+(tz-.865)*.24,tz);band.rotation.set(Math.PI/2-.24,s*.04,0);bike.add(band);
 }
 bar(bike,'#6e7573',[s*.292,.56,.88],[s*.225,.69,.82],.018).material=titaniumMat;
}
bar(bike,'#aba38f',[.108,.632,-.14],[.111,.793,-.157],.012);
bar(bike,'#ada58d',[.143,.635,-.091],[.149,.793,-.105],.013);
for(const brassTone of ['#b89861','#c99d5f','#d3b77e']){Object.assign(material(brassTone),{metalness:.72,roughness:.32});}

const leatherTex=brushTexture(128,128,(g,w,h)=>{
 g.fillStyle='#eee7dc';g.fillRect(0,0,w,h);
 for(let i=0;i<1800;i++){
  const x=hash(i*19+3)*w,y=hash(i*29+7)*h,r=.7+hash(i*11)*1.4;
  g.fillStyle=i%3?'rgba(95,62,38,.14)':'rgba(255,244,225,.16)';
  g.beginPath();g.arc(x,y,r,0,tau);g.fill();
 }
 for(let i=0;i<40;i++){const y=hash(i*41)*h;g.fillStyle='rgba(78,48,28,.07)';g.fillRect(0,y,w,1.2);}
});leatherTex.wrapS=leatherTex.wrapT=T.RepeatWrapping;leatherTex.repeat.set(2.5,2.5);
for(const lCol of ['#9c6847','#b27c55','#855435','#a46c40']){
 Object.assign(material(lCol),{map:leatherTex,bumpMap:leatherTex,bumpScale:.0055,roughness:.58,metalness:.05});material(lCol).needsUpdate=true;
}

// Death Stranding Odradek Holographic Cyan Terrain-Scan Pulse Ring (sweeps smoothly across the road on stamp or close seal lock!)
const odradekPulseU={prog:{value:2.0},tint:{value:col('#28e6ff')}};
const odradekPulseMat=new T.ShaderMaterial({
 uniforms:odradekPulseU,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
 vertexShader:`varying vec2 vP;void main(){vP=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec2 vP;uniform float prog;uniform vec3 tint;
 void main(){
  float r=length(vP);
  float wave=smoothstep(.80,.95,r)*smoothstep(1.0,.96,r);
  float inner=smoothstep(.62,.78,r)*smoothstep(.84,.76,r)*.35;
  float grid=.65+.35*sin(atan(vP.y,vP.x)*24.);
  float fade=smoothstep(0.,.10,prog)*pow(max(1e-4,1.-clamp(prog,0.,1.)),1.6);
  float a=(wave+inner)*grid*fade*.65;
  if(a<.004)discard;
  gl_FragColor=vec4(tint,a);
 }`
});
const odradekPulseMesh=new T.Mesh(new T.RingGeometry(.60,1.0,48),odradekPulseMat);
odradekPulseMesh.rotation.x=-Math.PI/2;odradekPulseMesh.position.y=.085;odradekPulseMesh.visible=false;odradekPulseMesh.renderOrder=4;
scene.add(odradekPulseMesh);
let odradekPulseTime=-10,odradekLastSeal=-1;
function triggerOdradekPulse(gold){
 odradekPulseTime=state.time;
 odradekPulseU.tint.value.set(gold?'#ffbc42':'#22e4ff');
}
const shellPaint=brushTexture(256,128,(g,w,h)=>{
 g.fillStyle='#f1eee6';g.fillRect(0,0,w,h);
 for(let i=0;i<650;i++){const x=hash(i*23+5)*w,y=hash(i*37+19)*h;g.fillStyle=i%5?'rgba(111,125,116,.12)':'rgba(186,147,96,.55)';g.fillRect(x,y,.65+1.5*hash(i),.85);}
});
petrolTank.material=new T.MeshPhysicalMaterial({color:bikePaint,map:shellPaint,roughness:.26,metalness:.26,clearcoat:.86,clearcoatRoughness:.15,envMapIntensity:1.18});
motoWetMats.push(petrolTank.material);
for(const k of [-1,1]){
 const sideBadge=part(bike,motorRound,'#d3b77e',k*.230,.939,-.378,.009,.043,.127);
 sideBadge.rotation.x=-.14;
 cord(bike,'#c29356',[[k*.123,.992,-.724],[k*.209,1.002,-.548],[k*.233,.994,-.363],[k*.201,.969,-.160]],.005);
}
const chainLoop=[];
for(let i=0;i<=12;i++){const a=i*Math.PI/12;chainLoop.push([-.136,.445+.114*Math.cos(a),.88+.114*Math.sin(a)]);}
for(let i=0;i<=12;i++){const a=Math.PI+i*Math.PI/12;chainLoop.push([-.136,.540+.067*Math.cos(a),.019+.067*Math.sin(a)]);}
const chainPath=new T.CurvePath();
for(let i=0;i<chainLoop.length;i++)chainPath.add(new T.LineCurve3(V(...chainLoop[i]),V(...chainLoop[(i+1)%chainLoop.length])));
const chain=new T.Mesh(new T.TubeGeometry(chainPath,96,.012,6,true),material('#6f6c59'));bike.add(chain);forkSliders.push(chain);
const sprocket=part(wheels[1],new T.TorusGeometry(.110,.012,6,30),'#a29d89',-.136,.015,0,1,1,1);sprocket.rotation.y=Math.PI/2;

// ============================================================================
// 6. FLOWING DUAL-TAIL CRIMSON SCARF, EMERALD TRAVELER CAPE & SUSPENSION CHASSIS
// ============================================================================
const scarfDye=brushTexture(192,96,(g,w,h)=>{
 g.fillStyle='#d6563b';g.fillRect(0,0,w,h);g.fillStyle='#a8442e';g.fillRect(0,3,w,2);g.fillRect(0,h-5,w,2);
 for(let x=152;x<192;x+=7){g.fillStyle='rgba(247,175,111,.36)';g.fillRect(x,0,1.4,h);}
 for(let y=0;y<h;y+=3){g.fillStyle='rgba(108,55,45,.08)';g.fillRect(0,y,w,1);}
});
const scarfMat=new T.MeshPhysicalMaterial({map:scarfDye,roughness:.88,sheen:.74,sheenRoughness:.68,sheenColor:new T.Color('#ffa278'),side:T.DoubleSide});
const scarfGeo=new T.PlaneGeometry(1,1,24,6),scarfMesh=new T.Mesh(scarfGeo,scarfMat);
scarfMesh.frustumCulled=false;scarfMesh.castShadow=true;bike.add(scarfMesh);
const scarfBase=scarfGeo.attributes.uv,scarfPos=scarfGeo.attributes.position;
// Secondary playful shorter scarlet scarf tail layering the silhouette!
const scarfGeo2=new T.PlaneGeometry(1,1,16,4),scarfMesh2=new T.Mesh(scarfGeo2,scarfMat);
scarfMesh2.frustumCulled=false;scarfMesh2.castShadow=true;bike.add(scarfMesh2);
const scarfBase2=scarfGeo2.attributes.uv,scarfPos2=scarfGeo2.attributes.position;

// Wheels and axle carriers follow the road; sprung chassis carries rider & bodywork.
const chassis=new T.Group();
for(const part of [...bike.children])if(!wheels.includes(part)&&!forkSliders.includes(part))chassis.add(part);
bike.add(chassis);
const shocks=[];
for(const side of [-1,1]){
 const lower=V(side*.222,.478,.825),upper=V(side*.225,.955,.395),axis=upper.clone().sub(lower),length=axis.length();
 const coil=[];
 for(let i=0;i<=88;i++){
  const u=i/88,a=u*tau*7.5,r=.052*Math.min(1,u*30,(1-u)*30);
  coil.push(V(r*Math.cos(a),.095+u*(length-.16),r*Math.sin(a)));
 }
 const springUnit=new T.Group();springUnit.position.copy(lower);bike.add(springUnit);
 const curve=new T.CatmullRomCurve3(coil);
 // High-contrast Ohlins-gold anodized coil springs + piggyback gas reservoir visible cleanly from behind!
 springUnit.add(new T.Mesh(new T.TubeGeometry(curve,108,.013,6,false),goldSpringMat));
 part(springUnit,cyl,'#3a4042',0,.093,0,.034,.185,.034);
 part(springUnit,cyl,'#b8bab0',0,length*.55,0,.020,length*.83,.020);
 const resCan=new T.Mesh(cyl,gunmetalMat);resCan.position.set(side*.045,length-.14,.028);resCan.scale.set(.024,.15,.024);springUnit.add(resCan);
 for(const y of [.092,length-.061])part(springUnit,cyl,'#565c5a',0,y,0,.054,.029,.054);
 shocks.push({springUnit,lower,upper,length});
}
bike.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=true;}});

// Graceful flowing emerald-teal traveler cape sculpted for the 1:5.5 silhouette!
const capeSections=[[1.32,.175,.146,.058],[1.46,.216,.166,.024],[1.58,.234,.156,-.004],[1.64,.222,.144,-.022],[1.68,.182,.126,-.042],[1.72,.132,.106,-.062]];
function capeSurface(u,drop,wind,time,travel,roll,out){
 const a=(u-.5)*2.68,tip=drop*drop;
 const slit=.042*Math.exp(-((u-.50)**2)/.003);
 const y=1.698-drop*(.295+.072*Math.cos(a)-slit);
 let k=1;while(k<capeSections.length-1&&capeSections[k][0]<y)k++;
 const lo=capeSections[k-1],hi=capeSections[k],t=clamp((y-lo[0])/(hi[0]-lo[0]),0,1);
 const fold=.016+.014*Math.cos(9*a+drop*.8);
 const gust=.016*Math.sin(a*3.2-time*3.8-travel*.075)*wind;
 const billow=tip*(.048+.085*wind);
 const rx=T.MathUtils.lerp(lo[1],hi[1],t)+.016+tip*fold+billow*.35;
 const rz=T.MathUtils.lerp(lo[2],hi[2],t)+.022+tip*(fold+.024+gust)+billow;
 return out.set(rx*Math.sin(a),y+tip*(gust*.8+roll*.018*Math.sin(a)+wind*.045),T.MathUtils.lerp(lo[3],hi[3],t)+rz*Math.cos(a));
}
const capeGeom=new T.PlaneGeometry(1,1,38,8),capeRest=capeGeom.attributes.uv,capePos=capeGeom.attributes.position;
const capeColors=[];
for(let i=0;i<capeRest.count;i++){
 const v=capeRest.getY(i),u=capeRest.getX(i),fold=.5+.5*Math.cos(u*tau*4.5);
 const color=col('#2f5956').lerp(col('#6b948b'),.55*fold+.16*v);
 if(v<.05)color.set('#2c4d49');
 capeColors.push(color.r,color.g,color.b);
}
capeGeom.setAttribute('color',new T.Float32BufferAttribute(capeColors,3));
const capeWeave=brushTexture(512,192,(ctx,w,h)=>{
 ctx.fillStyle='#f3eee3';ctx.fillRect(0,0,w,h);
 for(let y=0;y<h;y+=3){ctx.fillStyle=y%2?'#e7e2d5':'#f8f3e6';ctx.fillRect(0,y,w,1);}
 ctx.fillStyle='#c4ad76';ctx.fillRect(0,h-39,w,3);ctx.fillRect(0,h-16,w,3);
 ctx.strokeStyle='#d6c18e';ctx.lineWidth=2;
 for(let x=-16;x<w;x+=32){
  ctx.beginPath();ctx.moveTo(x,h-26);ctx.lineTo(x+10,h-34);ctx.lineTo(x+20,h-26);ctx.lineTo(x+10,h-19);ctx.closePath();ctx.stroke();
 }
});
const cape=new T.Mesh(capeGeom,new T.MeshPhysicalMaterial({map:capeWeave,vertexColors:true,roughness:.88,sheen:.35,sheenColor:new T.Color('#a4d4c6'),side:T.DoubleSide}));
cape.frustumCulled=false;cape.castShadow=cape.receiveShadow=true;chassis.add(cape);

// Leather satchel strap draping over the outer shoulder panel & flowing cape
const slingGeo=new T.PlaneGeometry(1,1,3,14),slingUV=slingGeo.attributes.uv,slingPos=slingGeo.attributes.position,slingTints=[];
for(let i=0;i<slingUV.count;i++){
 const side=slingUV.getX(i),dye=col(side<.1||side>.9?'#cca775':'#724b30');slingTints.push(dye.r,dye.g,dye.b);
}
slingGeo.setAttribute('color',new T.Float32BufferAttribute(slingTints,3));
const sling=new T.Mesh(slingGeo,new T.MeshStandardMaterial({vertexColors:true,roughness:.66,side:T.DoubleSide}));
sling.frustumCulled=false;sling.receiveShadow=true;chassis.add(sling);

const clothPoint=vec(),suspensionAxis=vec(),upright=V(0,1,0);
function courierMotion(time,speed,roll){
 const travel=state.distance,wind=clamp((speed-10)/34,0,1),rainLoad=1-weather.rain*.24;
 const pitchDyn=state.pitchBike||0,brakeAmt=state.brake||0,vergeRumble=clamp((Math.abs(state.lane)-2.45)/.47,0,1);
 const rumble=vergeRumble*.016*Math.sin(travel*4.8);
 const front=.011*Math.sin(travel*.54)+.004*Math.sin(travel*1.31)+rumble;
 const aft=.011*Math.sin((travel-1.75)*.54)+.004*Math.sin((travel-1.75)*1.31)-rumble*.6;
 chassis.position.y=(front+aft)*.5-Math.abs(pitchDyn)*.18;
 chassis.rotation.x=Math.atan2(front-aft,1.75)+pitchDyn;
 for(const {springUnit,lower,upper,length} of shocks){
  suspensionAxis.copy(upper).applyEuler(chassis.rotation).add(chassis.position).sub(lower);
  springUnit.scale.y=suspensionAxis.length()/length;
  springUnit.quaternion.setFromUnitVectors(upright,suspensionAxis.normalize());
 }
 const bendAhead=Math.atan(slope(travel+14))-Math.atan(slope(travel));
 // Poised expressive head look-ahead into bends & gentle lean into the wind
 ridingHead.rotation.set(-.04-wind*.075-chassis.rotation.x*.50,-roll*.60-bendAhead*.65,-roll*.26);

 // Natural periodic blinking (smooth 0.15s lid sweep every 3.9s; zero clutter when eyes are open!)
 const blinkPhase=mod(time,3.90),blinkAmt=blinkPhase>3.75?Math.sin((blinkPhase-3.75)/.15*Math.PI):0;
 for(const lid of blinkLids){
  lid.visible=blinkAmt>.08;
  if(lid.visible)lid.rotation.x=-.14+blinkAmt*.18;
 }

 // Lively alpine wind physics on the heroine's chestnut ponytail + twin crimson hair ribbons!
 ponyAnchor.rotation.set((.12+.34*wind)*rainLoad+.05*Math.sin(time*5.4),-roll*.62+.09*Math.sin(time*3.8),-roll*.32);
 for(const pl of ponyLocks){
  const posAttr=pl.mesh.geometry.attributes.position,base=pl.basePos,N=pl.segs;
  for(let j=0;j<=N;j++){
   const u=j/N,w=u*u;
   const waveX=w*((.024+.042*wind)*Math.sin(time*6.2-u*4.2+pl.phase)-roll*.14);
   const waveY=w*((.020+.055*wind)*Math.cos(time*5.1-u*3.6+pl.phase)+wind*.085*rainLoad);
   for(let i=0;i<5;i++){
    const idx=(j*5+i)*3;
    posAttr.array[idx]=base[idx]+waveX;
    posAttr.array[idx+1]=base[idx+1]+waveY;
    posAttr.array[idx+2]=base[idx+2]+w*wind*.065*rainLoad;
   }
  }
  posAttr.needsUpdate=true;
 }
 // Twin crimson hair ribbons dancing lightly alongside the ponytail
 for(const hr of hairRibbons){
  const rPos=hr.geo.attributes.position,rUV=hr.geo.attributes.uv;
  for(let i=0;i<rPos.count;i++){
   const u=rUV.getX(i),v=rUV.getY(i)-.5,w=u*u,s=hr.side;
   const flap=Math.sin(u*8.5-time*6.8+s*1.4);
   const rx=s*(.032+u*.105)+w*(.048*flap-roll*.18)+v*.022;
   const ry=.004-u*(.16-.10*wind)+w*(.042*Math.cos(u*7.2-time*5.9+s));
   const rz=.018+u*(hr.len*(.78+.38*wind))+v*.010*flap;
   rPos.setXYZ(i,rx,ry,rz);
  }
  rPos.needsUpdate=true;hr.geo.computeVertexNormals();
 }
 // Subtle breeze flutter on the face-framing sideburn tips
 for(let idxS=0;idxS<sideLocks.length;idxS++){
  const sl=sideLocks[idxS],posAttr=sl.mesh.geometry.attributes.position,base=sl.basePos,N=sl.segs;
  const sideSign=idxS<2?-1:1;
  for(let j=0;j<=N;j++){
   const u=j/N,w=u*u*u;
   const wz=w*(.018+.052*wind)*rainLoad+.008*w*Math.sin(time*5.8+idxS*1.7);
   const wx=w*(sideSign*.008*wind-roll*.025);
   for(let i=0;i<5;i++){
    const p=(j*5+i)*3;
    posAttr.array[p]=base[p]+wx;
    posAttr.array[p+1]=base[p+1];
    posAttr.array[p+2]=base[p+2]+wz;
   }
  }
  posAttr.needsUpdate=true;
 }

 // Flowing traveler cape & satchel sling
 for(let i=0;i<capeRest.count;i++){
  capeSurface(capeRest.getX(i),1-capeRest.getY(i),wind,time,travel,roll,clothPoint);
  capePos.setXYZ(i,clothPoint.x,clothPoint.y,clothPoint.z);
 }
 capePos.needsUpdate=true;capeGeom.computeVertexNormals();
 for(let i=0;i<slingUV.count;i++){
  const drop=1-slingUV.getY(i),u=.80-.52*drop+(slingUV.getX(i)-.5)*.058;
  capeSurface(u,drop,wind,time,travel,roll,clothPoint);
  slingPos.setXYZ(i,clothPoint.x+.006*Math.sin((u-.5)*2.68),clothPoint.y+.002,clothPoint.z+.008);
 }
 slingPos.needsUpdate=true;slingGeo.computeVertexNormals();

 // Expressive cornering head-look toward apex + high-speed aerodynamic tuck & turbo scarf whip!
 const turboWhip=state.turboTimer>0?1.45:1.0;
 courierHead.rotation.y=clamp(-roll*.38,-.24,.24);
 courierHead.rotation.x=clamp(clamp((speed-32)/36,0,1)*.11+(state.turboTimer>0?.06:0),0,.18);
 // Primary long dramatic streaming crimson wool scarf tail (broader, richer wind ribbon in chase silhouette!)
 for(let i=0;i<scarfPos.count;i++){
  const u=scarfBase.getX(i),v=scarfBase.getY(i)-.5,weight=u*u*(3-2*u);
  const gust=Math.sin(u*7.2-time*(3.05*turboWhip)-travel*.042);
  const ripple=Math.sin(u*12.5-time*(3.95*turboWhip)-travel*.074);
  const twist=weight*(.44+.22*wind*turboWhip)*gust*rainLoad;
  const width=(.138+.052*Math.sin(Math.min(1,u*3.2)*Math.PI*.5)-.042*u)*(1-.16*u**5);
  const capeClear=.168*Math.sin(Math.min(1,u*2.4)*Math.PI*.5);
  const x=-.088-u*(.48-.08*wind)+weight*(.115*gust*turboWhip-.42*roll)+v*width*twist;
  const y=1.735-u*(.155-.095*wind)+weight*(.110*gust*turboWhip+.036*ripple)*rainLoad+v*width*(1-.38*Math.abs(twist))+.016*gust*(1-4*v*v)*u;
  const z=.085+capeClear+u*(.76+.36*wind*turboWhip)+v*width*.68*ripple*weight-(1-Math.min(1,Math.abs(v)*2))*.065*u**7;
  scarfPos.setXYZ(i,x,y,z);
 }
 scarfPos.needsUpdate=true;scarfGeo.computeVertexNormals();
 // Secondary shorter lively scarlet scarf tail
 for(let i=0;i<scarfPos2.count;i++){
  const u=scarfBase2.getX(i),v=scarfBase2.getY(i)-.5,weight=u*u;
  const gust=Math.sin(u*6.8-time*3.5-travel*.048+1.6);
  const width=(.104-.024*u)*(1-.15*u**4);
  const x=-.094-u*(.31-.05*wind)+weight*(.078*gust-.30*roll)+v*width*.34*gust;
  const y=1.720-u*(.20-.08*wind)+weight*(.075*gust)*rainLoad+v*width*.88;
  const z=.092+.115*Math.sin(Math.min(1,u*2.4)*Math.PI*.5)+u*(.44+.22*wind)+v*width*.44*gust;
  scarfPos2.setXYZ(i,x,y,z);
 }
 scarfPos2.needsUpdate=true;scarfGeo2.computeVertexNormals();

 tailLedMat.emissiveIntensity=.85+weather.dusk*.75+weather.night*2.2+weather.rain*1.35+(state.brake||0)*3.2;
 // Sweep live analog brass speedometer needle & gently swing the satchel charm bell with speed & banking!
 speedoNeedlePivot.rotation.y=2.15-clamp((speed-6)/44,0,1)*4.15;
 satchelBellPivot.rotation.set(.12*wind+.08*Math.sin(time*7.2),0,-roll*1.15+.14*Math.sin(time*5.8));

 // Animate Death Stranding 5-segment rear spine telemetry bar (vivid Bridges electric-cyan cruise -> sequential cyan/amber overdrive -> crimson brake!)
 const sprintN=clamp((speed-28)/18,0,1),brkN=state.brake||0;
 for(let i=0;i<dsCells.length;i++){
  const cellMat=dsCells[i],litLevel=clamp((speed-10)/34*5-i,0,1);
  const pulse=.88+.18*Math.sin(time*(4.5+sprintN*7)-i*.9);
  if(brkN>.2){
   cellMat.color.set('#4a0804');cellMat.emissive.setRGB(1.0,.14,.04);cellMat.emissiveIntensity=(.65+brkN*.85)*pulse;
  }else if(sprintN>.35){
   const goldCell=i>=3?1:0; // Outer overdrive cells glow Bridges amber-gold while core cells pulse electric cyan!
   cellMat.color.set(goldCell?'#4d2a04':'#043a44');
   cellMat.emissive.setRGB(goldCell?1.0:.02,goldCell?.62:.84,goldCell?.04:1.0);
   cellMat.emissiveIntensity=(.78+sprintN*.48)*pulse;
  }else{
   cellMat.color.set('#043640');cellMat.emissive.setRGB(.02,.82,1.0);
   cellMat.emissiveIntensity=(.15+litLevel*.78+weather.night*.25)*pulse;
  }
 }
 // Auxiliary trail fog pods glow warmly at dusk, rain & moonlit night!
 auxFogMat.emissiveIntensity=.18+weather.dusk*.95+weather.rain*1.35+weather.night*1.95;

 // Odradek-inspired folding brass Alpine Wind-Sensor & Postal Compass!
 // Deterministic time-driven anemometer spin (zero jump on pause/dt=0!) + live seal compass lock!
 anemometer.rotation.y=time*(3.2+speed*.16);
 const distToSeal=Math.max(0,(state.next||95)-state.distance);
 const sealProx=1.-T.MathUtils.smoothstep(distToSeal,4,48);
 const targetLane=(typeof sealLane==='function'?sealLane():0)-state.lane;
 const aimYaw=clamp(Math.atan2(targetLane,Math.max(6,distToSeal)),-.85,.85);
 odradekHead.rotation.set(-.12+.22*sealProx,-aimYaw,0);
 odradekArm.rotation.z=-roll*.18+.03*Math.sin(time*3.2);
 const petalFlare=.12+sealProx*.45+.06*Math.sin(time*8*sealProx+time*2);
 for(const pPivot of odradekPetals)pPivot.children[0].position.y=.048+petalFlare*.024;
 // Rich saturated Bridges cyan cruising -> luminous amber-gold beacon near a postal seal (never blows out to white!)
 odradekCoreMat.color.set(sealProx>.45?'#4c2804':'#053842');
 odradekCoreMat.emissive.setRGB(.04+sealProx*.96,.82-sealProx*.20,1.0-sealProx*.94);
 odradekCoreMat.emissiveIntensity=.68+sealProx*.55+weather.night*.28;
 // Auto-emit a subtle cyan Odradek terrain-scan ring once as we close within 24 m of each upcoming postal seal during active riding!
 if(state.running&&distToSeal<24&&distToSeal>4&&odradekLastSeal!==state.next){odradekLastSeal=state.next;triggerOdradekPulse(false);}
 const pAge=time-odradekPulseTime;
 if(pAge>=0&&pAge<1.35){
  const p=pAge/1.35,rad=1.2+p*17.5;
  odradekPulseMesh.visible=true;odradekPulseMesh.position.set(bike.position.x,.085,0);odradekPulseMesh.scale.set(rad,rad,1);
  odradekPulseU.prog.value=p;
 }else odradekPulseMesh.visible=false;
}

// Weather and atmosphere. All lighting samples read one interpolated clock.
const phases=[
["白天",0x3889d6,0xbcd8e9,0xffedcf,2.65,.00105,.72,0],
["黄昏",0x877f9b,0xe3bfa8,0xffa668,2.65,.00145,.15,0],
["暴风雨",0x425565,0x839794,0xbacbd2,.18,.0054,.34,1],
["月夜",0x152943,0x526480,0x7d94c8,.50,.0030,.22,0]
].map(([name,sky,horizon,light,power,fog,elev,rain])=>({name,sky:col(sky),horizon:col(horizon),light:col(light),power,fog,elev,rain}));
const courierFill=new T.DirectionalLight(0xffe3bc,.65);scene.add(courierFill,courierFill.target);
const weather={sky:col(0),horizon:col(0),light:col(0),dir:vec(),rain:0,wet:0,night:0,dusk:0,glow:0,manual:false},mix=T.MathUtils.lerp;
const ch2HorizonCol=col('#ecad7d'),ch2LightCol=col('#ff9c54'),ch3SkyCol=col('#344754'),ch3HorizonCol=col('#72888d'),ch3LightCol=col('#9eb8c4');
const beaconGold=col("#ffcf78"),moonFill=col("#8ca6d0"),dayFill=col("#deeae1"),coolDusk=new T.Color(.358,.578,1.0),warmWindow=col("#ffaf52"),warmLantern=col("#ffbd66");
// Collect cloned landmark lamp/window materials (created by horizon fade) so they illuminate in dusk/rain/night.
const landmarkGlowMats=[];
for(const model of [shelter,trailBridge]){
 model.traverse(m=>{
  if(!m.isMesh||!m.material||!m.material.color)return;
  const hex=m.material.color.getHexString();
  if(hex==='658384')landmarkGlowMats.push([m.material,warmWindow,.0,2.25]);
  else if(hex==='d5ac6b')landmarkGlowMats.push([m.material,warmLantern,.34,2.85]);
  else if(hex==='eed399')landmarkGlowMats.push([m.material,warmLantern,.46,2.95]);
 });
}
const sunAxisX=vec(),sunAxisY=vec(),sunUp=V(0,1,0),snappedTarget=vec();
const ends=[90,130,180,240];let lastPhase=-1,lastWeatherLabel='';
function snapSunShadow(tx,ty,tz){
 sunAxisX.crossVectors(sunUp,weather.dir);
 if(sunAxisX.lengthSq()<1e-5)sunAxisX.set(1,0,0); else sunAxisX.normalize();
 sunAxisY.crossVectors(weather.dir,sunAxisX).normalize();
 const texelX=68/sun.shadow.mapSize.x,texelY=74/sun.shadow.mapSize.y;
 snappedTarget.set(tx,ty,tz);
 const px=Math.round(snappedTarget.dot(sunAxisX)/texelX)*texelX;
 const py=Math.round(snappedTarget.dot(sunAxisY)/texelY)*texelY;
 const pz=snappedTarget.dot(weather.dir);
 sun.target.position.copy(sunAxisX).multiplyScalar(px).addScaledVector(sunAxisY,py).addScaledVector(weather.dir,pz);
 sun.position.copy(weather.dir).multiplyScalar(82).add(sun.target.position);
}
const estateWindowMats=[];
function atmosphere(t){const s=mod(t,C.weather);let i=s<90?0:s<130?1:s<180?2:3,j=(i+1)%4,k=T.MathUtils.smoothstep(s,ends[i]-8,ends[i]);
const a=phases[i],b=phases[j];environmentMix.value=k;environmentA.value=weatherEnvironments[i].texture;environmentB.value=weatherEnvironments[j].texture;weather.sky.lerpColors(a.sky,b.sky,k);weather.horizon.lerpColors(a.horizon,b.horizon,k);weather.light.lerpColors(a.light,b.light,k);weather.rain=mix(a.rain,b.rain,k);weather.wet=Math.max(weather.rain,i===2?1:i===3?Math.exp(-(s-180)/26)*(1.-T.MathUtils.smoothstep(s,226,240)):0);weather.night=mix(+(i===3),+(j===3),k);
let lowSun=(i===1?1-k:0)+(j===1?k:0),elev=mix(a.elev,b.elev,k),sunPow=mix(a.power,b.power,k),fogDens=mix(a.fog,b.fog,k);
// Regional Climate & Lighting Coupling (when not manually overridden by player T-key / weather button):
// Ch1 Windmill Valley = Crisp Ghibli Daylight cycle | Ch2 Cloud-Mist Pass = Tsushima Golden Autumn Dusk | Ch3 Bridges Bay = Death Stranding Icelandic Overcast Timefall Mist!
const chW=mountainU.mChapter.value,w2=weather.manual?0:chW.y,w3=weather.manual?0:chW.z;
if(w2>.001){
 weather.sky.lerp(phases[1].sky,w2*.92);
 weather.horizon.lerp(ch2HorizonCol,w2*.92);
 weather.light.lerp(ch2LightCol,w2*.95);
 lowSun=mix(lowSun,.86,w2);
 weather.rain=mix(weather.rain,0,w2);
 weather.wet=mix(weather.wet,0,w2);
 weather.night=mix(weather.night,0,w2);
 elev=mix(elev,.20,w2);sunPow=mix(sunPow,2.78,w2);fogDens=mix(fogDens,.00135,w2);
 environmentA.value=weatherEnvironments[i].texture;environmentB.value=weatherEnvironments[1].texture;environmentMix.value=Math.max(k,w2);
}
if(w3>.001){
 weather.sky.lerp(ch3SkyCol,w3*.96);
 weather.horizon.lerp(ch3HorizonCol,w3*.96);
 weather.light.lerp(ch3LightCol,w3*.96);
 lowSun=mix(lowSun,0,w3);
 weather.night=mix(weather.night,.14,w3);
 weather.rain=mix(weather.rain,.56,w3);
 weather.wet=Math.max(weather.wet,w3*.92);
 elev=mix(elev,.34,w3);sunPow=mix(sunPow,.48,w3);fogDens=mix(fogDens,.0042,w3);
 environmentA.value=weatherEnvironments[i].texture;environmentB.value=weatherEnvironments[2].texture;environmentMix.value=Math.max(k,w3);
}
buildingRain.value=weather.wet;weather.dusk=lowSun;
weather.dir.set(-.77+.29*lowSun,elev,.51-1.36*lowSun).normalize();snapSunShadow(bike.position.x,0,-22);sun.color.copy(weather.light);sun.intensity=sunPow;headlamp.color.setHex(w3>.45?0xd8f0ff:0xffdfa8);headlamp.intensity=29*weather.night+7.5*weather.rain+3.5*lowSun+w3*6.5;hemi.color.copy(weather.sky).lerp(dayFill,(1-weather.night)*.49).lerp(moonFill,weather.night*.78).lerp(coolDusk,lowSun*.52);hemi.intensity=.84+.10*weather.rain-weather.night*.43;
sun.shadow.intensity=.78-.60*weather.rain-.14*weather.night;
courierFill.color.setHex(0xffe3bc).lerp(warmLantern,lowSun*.55).lerp(moonFill,weather.night*.75+w3*.35);
courierFill.intensity=.32+.10*lowSun-.20*weather.rain-.22*weather.night;
stemMaterial.color.set('#836d52').multiplyScalar(1.-.23*weather.wet);stemMaterial.roughness=.99-.23*weather.wet;
for(const pair of treePaint){pair[1].material.roughness=.97-.18*weather.wet;}
grassSunDir.value.copy(weather.dir);grassSunCol.value.copy(weather.light).multiplyScalar(1.-.78*weather.rain-.84*weather.night);
// Sync live atmosphere uniforms to all 3D Alpine mountain ranges!
mountainU.mSunDir.value.copy(weather.dir);mountainU.mSunCol.value.copy(weather.light);
mountainU.mSkyCol.value.copy(weather.sky);mountainU.mHorizon.value.copy(weather.horizon);
mountainU.mDusk.value=weather.dusk;mountainU.mNight.value=weather.night;mountainU.mRain.value=weather.rain;
cape.material.roughness=.9-.15*weather.wet;cape.material.color.setScalar(1.-.15*weather.wet);
// Death Stranding Timefall-style dynamic rainwater gloss & specular sheen across motorcycle alloy, paint & cargo!
for(const m of motoWetMats){
 if(m.userData.baseR===undefined)m.userData.baseR=m.roughness;
 m.roughness=Math.max(.06,m.userData.baseR*(1.-.52*weather.wet));
 if(m.clearcoat!==undefined)m.clearcoatRoughness=Math.max(.04,.16*(1.-.68*weather.wet));
}

courierFill.position.set(bike.position.x+8,7,14);courierFill.target.position.copy(bike.position);
const glow=clamp((.62-weather.dir.y)*2.4+weather.night+weather.rain*.45+w3*.35,0,1);weather.glow=glow;
material("#457077").emissive.copy(warmWindow);material("#457077").emissiveIntensity=glow*2.0;
for(const wm of estateWindowMats){wm.emissive.copy(warmWindow);wm.emissiveIntensity=glow*2.0;}
for(const [mat,tint,baseI,boostI] of landmarkGlowMats){mat.emissive.copy(tint);mat.emissiveIntensity=baseI+glow*boostI;}
for(const [mat,baseI,boostI] of beaconGlowMats){mat.emissiveIntensity=baseI+glow*boostI;}
beaconMat.color.copy(beaconGold).multiplyScalar(.16+2.1*glow);signLights.material.emissive.copy(beaconGold);signLights.material.emissiveIntensity=.2+glow*2.4;lamps.visible=glow>.03;scene.fog.color.copy(weather.horizon);scene.fog.density=fogDens;
const phaseLabel=weather.manual?a.name:(w2>.5?"金秋暮色":w3>.5?"时间雨雾":a.name);
if(phaseLabel!==lastWeatherLabel){el("weatherLabel").textContent=phaseLabel;lastWeatherLabel=phaseLabel;lastPhase=i;}}
const U=value=>({value}), quadVert='varying vec2 uv0;void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}';
const [noonClouds,sunsetClouds]=await Promise.all(['./assets/noon-sky.webp','./assets/sunset-sky.webp'].map(async bytes=>{
 const tex=await loadImgTex(bytes);
 tex.colorSpace=T.SRGBColorSpace;tex.wrapS=T.MirroredRepeatWrapping;return tex;
}));
const skyUniforms={skyNoon:U(noonClouds),skyAmber:U(sunsetClouds),windClock:grassClock,rainCover:U(0),topC:U(weather.sky),lowC:U(weather.horizon),sunC:U(weather.light),lightDir:U(weather.dir),night:U(0),dusk:U(0),chMix:mountainU.mChapter};
if(lakeWaterMat){Object.assign(lakeWaterMat.uniforms,{skyTop:skyUniforms.topC,skyLow:skyUniforms.lowC,sunDir:skyUniforms.lightDir,sunCol:skyUniforms.sunC,night:skyUniforms.night,dusk:skyUniforms.dusk,rain:skyUniforms.rainCover});}
if(aqWaterfallMat){Object.assign(aqWaterfallMat.uniforms,{skyLow:skyUniforms.lowC,sunCol:skyUniforms.sunC,night:skyUniforms.night,rain:skyUniforms.rainCover});}
const sky=new T.Mesh(new T.SphereGeometry(860,32,16),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:skyUniforms,vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec3 d;uniform vec3 topC,lowC,sunC,lightDir,chMix;uniform float night,dusk,windClock,rainCover;uniform sampler2D skyNoon,skyAmber;
float ch(vec2 p){p=fract(p*.1031);p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float cn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(ch(i),ch(i+vec2(1.,0.)),f.x),mix(ch(i+vec2(0.,1.)),ch(i+vec2(1.,1.)),f.x),f.y);}
// Crisp high-contrast fBm centered cleanly at 0.50 so deep sky windows open dramatically between sculpted cloud towers!
float cBillow(vec2 p){
 float v=0.,a=.52;
 mat2 rot=mat2(.80,.60,-.60,.80);
 for(int i=0;i<5;i++){
  v+=a*cn(p);
  p=rot*p*2.09+vec2(13.7,7.3);a*=.49;
 }
 return v;
}
float cloudBank(vec2 uv,float storm){
 // Distinct sculpted Miyazaki cumulus banks & sunset cloud streaks with 60%+ crystal-clear sky opening cleanly!
 float bank=cBillow(vec2(uv.x*.52+2.1,uv.y*.22+.3));
 float bandA=smoothstep(.02,.18,uv.y)*(1.-smoothstep(.25+.68*smoothstep(.35,.72,bank),.48+.85*smoothstep(.35,.72,bank),uv.y));
 vec2 warp=vec2(cBillow(uv*1.1+vec2(4.2,1.9))-.5,cBillow(uv*1.1+vec2(9.1,5.4))-.5)*.55;
 float lobes=cBillow(uv*vec2(1.75,2.25)+warp);
 float edgeDetail=cBillow(uv*5.2-warp*.7)*.14;
 float val=(lobes+edgeDetail)*bandA+storm*.34*smoothstep(.0,.12,uv.y);
 float thresh=mix(.54,.24,storm);
 // Razor-sharp sculpted Studio Ghibli cloud edges!
 return smoothstep(thresh,thresh+.042+.10*storm,val);
}
void main(){
 vec3 n=normalize(d);float h=max(n.y,0.);
 vec3 c=mix(lowC,topC,smoothstep(-.04,.46,h));
 float dotS=dot(n,lightDir);
 float facing=dot(n.xz,lightDir.xz)/max(.001,length(n.xz)*length(lightDir.xz));
 float away=(1.-smoothstep(-.62,.88,facing));
 vec3 duskLow=mix(vec3(1.04,.64,.40),vec3(.42,.48,.78),away*.75);
 vec3 duskHigh=mix(vec3(.42,.38,.66),vec3(.20,.26,.50),away*.65);
 c=mix(c,mix(duskLow,duskHigh,smoothstep(-.02,.52,h)),dusk);
 // Rich sunset Mie glow around the low sun
 c+=sunC*(.34*pow(max(1e-4,max(dotS,0.)),5.0)*dusk+.10*pow(max(1e-4,max(dotS,0.)),4.)*(1.-night))*(1.-rainCover*.85);

 // Crisp infinite-resolution high-altitude cirrus wisps across upper sky dome
 vec2 cirUv=n.xz/max(.14,n.y+.24);
 float cirA=sin(cirUv.x*4.2+cirUv.y*2.6+windClock*.04+1.4*sin(cirUv.y*2.1-cirUv.x*.8))*.5+.5;
 float cirB=sin(cirUv.x*9.5-cirUv.y*5.1+1.2*cos(cirUv.x*3.4))*.5+.5;
 float cirrus=pow(max(1e-4,cirA*cirB),2.8)*smoothstep(.10,.36,h)*(1.-smoothstep(.62,.92,h))*(1.-rainCover*.85)*(1.-night*.86);
 c=mix(c,mix(vec3(.97,.99,1.),vec3(1.12,.76,.48),dusk*.88),cirrus*.36);

 // Poetic moon disc, lunar halo, Alpine Milky Way & twinkling stars (rendered behind night clouds!)
 c+=sunC*(.28*pow(max(1e-4,max(dotS,0.)),28.)+1.45*smoothstep(.9988,.9992,dotS))*(1.-rainCover)*(1.-night*.55);
 c+=vec3(.78,.88,1.)*(.22*pow(max(1e-4,max(dotS,0.)),16.)+1.15*smoothstep(.9980,.9989,dotS))*night*(1.-rainCover*.85);
 float mwPlane=n.x*.56-n.y*.74+n.z*.32+.12;
 float mwBand=exp(-mwPlane*mwPlane*16.)*smoothstep(.04,.38,h);
 float mwCloud=.55+.45*sin(n.x*9.2+n.z*7.4+1.4*cos(n.y*11.5-n.x*5.2));
 float mwRift=1.-.45*exp(-pow(mwPlane*2.6+.06*sin(n.x*14.),2.)*14.);
 c+=vec3(.24,.35,.58)*mwBand*mwCloud*mwRift*night*(1.-rainCover*.9)*.46;
 vec2 p=vec2(atan(n.x,n.z)*138.,n.y*260.);float star=fract(sin(dot(floor(p),vec2(14.31,72.9)))*42317.);float twinkle=.75+.25*sin(windClock*(1.8+fract(star*97.)*2.4)+star*50.);
 c+=night*twinkle*step(.982,star)*(1.-smoothstep(.05,.24,length(fract(p)-.5)))*smoothstep(.02,.35,h);

 // Sculpted High-Definition Studio Ghibli Cumulus Sky: preserves full painterly 3D cloud volume & sunset drama while enhancing 4K micro-billow relief!
 float bearing=atan(n.x,-n.z),elevation=asin(clamp(n.y,-1.,1.));
 float arc=1.-smoothstep(1.42,2.28,abs(bearing));
 float heightMask=smoothstep(-.04,.055,elevation)*(1.-smoothstep(.81,1.24,elevation));
 if(arc*heightMask*(1.-night*.92)>.005){
  vec2 pano=vec2(.38+bearing/2.28+.020*sin(windClock*.018),clamp(.035+elevation/1.03,0.,1.));
  vec2 microUv=vec2(bearing*7.8+windClock*.022,elevation*11.8);
  vec2 warp=vec2(cBillow(microUv)-.5,cBillow(microUv+vec2(7.3,4.1))-.5)*.016;
  vec3 midSky=texture2D(skyNoon,pano+warp).rgb,lateSky=texture2D(skyAmber,pano+warp).rgb;
  // Crisp micro-sculpted cloud puff self-shadowing (zero hard paper-cutout edges, zero soft bitmap mush!)
  float b0=cBillow(microUv*2.4),bSun=cBillow(microUv*2.4+vec2(-.08,.12));
  float cloudMask=smoothstep(.24,.76,dot(midSky,vec3(.32,.52,.16)));
  float puffRelief=(b0-bSun)*1.35*cloudMask+(b0-.5)*.14*cloudMask;
  midSky=clamp(midSky+vec3(puffRelief*.92,puffRelief*.90,puffRelief*.82),0.,1.22);
  lateSky=clamp(lateSky+vec3(puffRelief*1.15,puffRelief*.72,puffRelief*.40),0.,1.30);
  // Crisp deep azure sky restoration in clear openings between cloud towers
  float skyClear=clamp((midSky.b-midSky.r)*2.1,0.,1.);
  midSky=mix(midSky,mix(lowC,topC,smoothstep(.02,.52,h))*1.06,skyClear*.42);
  vec3 stormSky=mix(vec3(.13,.17,.20),vec3(.46,.51,.54),smoothstep(.08,.90,dot(midSky,vec3(.25,.62,.13))+(b0-.5)*.18));
  vec3 artwork=mix(mix(midSky,lateSky,dusk),stormSky,rainCover);
  c=mix(c,artwork,arc*heightMask*(1.-night*.92)*.97);
 }
 // Layer subtle dreamy silver-rimmed night mist softly across the starry Milky Way sky at night!
 if(night>.02&&elevation>-.02&&elevation<1.05){
  vec2 cUv=vec2(bearing*2.05+windClock*.008,max(0.,elevation)*2.55);
  float d0=smoothstep(.44,.76,cBillow(cUv*1.65));
  vec3 nightCloud=vec3(.18,.28,.46);
  c=mix(c,nightCloud,d0*smoothstep(.02,.18,elevation)*(1.-smoothstep(.45,.82,elevation))*night*.22);
 }
 // Chapter 2 (Ghost of Tsushima): warm crimson-amber low horizon sunset sash intensifying dramatic golden-hour contrast!
 if(chMix.y>.02&&dusk>.15){
  float sash=exp(-pow(max(0.,elevation-.06)*5.5,2.))*smoothstep(.85,-.35,abs(bearing));
  c+=vec3(.36,.13,.04)*sash*chMix.y*dusk*(1.-rainCover*.85);
 }
 // Chapter 3 (Death Stranding Iceland): iconic Inverted Rainbow arcing above the low cloud ceiling + ethereal Subarctic Aurora curtain!
 if(chMix.z>.02&&abs(bearing)<1.35&&elevation>.04){
  // 1. Inverted Rainbow (upside-down smile arc centered high above the distant peaks!)
  vec2 rbDelta=vec2((bearing+.12)*1.08,elevation-.58);
  float rbDist=length(rbDelta);
  float rbBand=(rbDist-.28)/.055; // 0..1 across spectral width
  if(rbDelta.y<0. && rbBand>0. && rbBand<1.){
   float rbArch=smoothstep(0.,.18,rbBand)*smoothstep(1.,.82,rbBand)*smoothstep(.02,.16,-rbDelta.y)*smoothstep(.58,.12,abs(bearing+.12));
   vec3 spec=0.5+0.5*cos(6.28318*(rbBand*.82+vec3(0.0,0.33,0.67)));
   float rbVis=rbArch*chMix.z*(.30+.22*rainCover)*(1.-night*.72);
   c=mix(c,c+spec*.48,clamp(rbVis,0.,.42));
  }
  // 2. Delicate Subarctic Emerald-Cyan Aurora Curtain shimmering gently in the upper Icelandic sky!
  float aurY=smoothstep(.14,.32,elevation)*(1.-smoothstep(.48,.78,elevation));
  float waveA=sin(bearing*4.6+windClock*.14+sin(bearing*2.1-windClock*.09)*1.6);
  float waveB=sin(bearing*9.2-windClock*.22+elevation*7.5);
  float curtain=pow(max(1e-4,.5+.5*waveA),2.6)*(.62+.38*waveB)*aurY;
  vec3 aurCol=mix(vec3(.10,.96,.74),vec3(.42,.50,1.0),smoothstep(.20,.56,elevation));
  c+=aurCol*curtain*chMix.z*(.22+.62*night)*(1.-rainCover*.32);
 }
 gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`}));
sky.renderOrder=-10;scene.add(sky);
// Prefilter the same visible skies for physically based diffuse and glossy reflection.
const pmrem=new T.PMREMGenerator(R),skyStage=new T.Scene(),skyProbe=sky.clone();
skyProbe.material=sky.material.clone();skyProbe.material.uniforms=skyUniforms;
skyProbe.material.fragmentShader=skyProbe.material.fragmentShader.replace('gl_FragColor=vec4(c,1.);','c=mix(vec3(.035,.052,.024)*(1.-.93*night)*(1.-.30*rainCover),c,smoothstep(-.12,.08,n.y));gl_FragColor=vec4(c,1.);');
skyProbe.position.set(0,0,0);skyStage.add(skyProbe);
const weatherEnvironments=phases.map((phase,index)=>{
 weather.sky.copy(phase.sky);weather.horizon.copy(phase.horizon);weather.light.copy(phase.light);
 weather.dir.set(index===1?-.48:-.77,phase.elev,index===1?-.85:.51).normalize();
 skyUniforms.rainCover.value=phase.rain;skyUniforms.night.value=+(index===3);skyUniforms.dusk.value=+(index===1);
 return pmrem.fromScene(skyStage,.035,.1,1000);
});
pmrem.dispose();skyProbe.material.dispose();
const environmentA=U(weatherEnvironments[0].texture),environmentB=U(weatherEnvironments[1].texture),environmentMix=U(0);
scene.environment=weatherEnvironments[0].texture;scene.environmentIntensity=.38;
T.ShaderChunk.envmap_physical_pars_fragment=T.ShaderChunk.envmap_physical_pars_fragment
 .replace('#ifdef USE_ENVMAP',`#ifdef USE_ENVMAP
 uniform sampler2D weatherEnvironmentA,weatherEnvironmentB;uniform float weatherEnvironmentMix;
 vec4 skyReflection(vec3 direction,float roughness){
  return mix(textureCubeUV(weatherEnvironmentA,direction,roughness),textureCubeUV(weatherEnvironmentB,direction,roughness),weatherEnvironmentMix);
 }`)
 .replace(/textureCubeUV\( envMap, /g,'skyReflection( ');
const envMaterials=new Set(),bikeMaterials=new Set();
const rimSunDir=U(weather.dir),rimSunCol=U(weather.light),rimPhase=U(new T.Vector3(0,0,0));
bike.traverse(mesh=>{if(mesh.isMesh&&mesh.material)bikeMaterials.add(mesh.material);});
scene.traverse(mesh=>{
 if(!mesh.isMesh||!mesh.material.isMeshStandardMaterial||envMaterials.has(mesh.material))return;
 const mat=mesh.material,prepare=mat.onBeforeCompile,key=mat.customProgramCacheKey(),isHero=bikeMaterials.has(mat);envMaterials.add(mat);
 mat.onBeforeCompile=shader=>{
  prepare.call(mat,shader);
  shader.uniforms.weatherEnvironmentA=environmentA;shader.uniforms.weatherEnvironmentB=environmentB;shader.uniforms.weatherEnvironmentMix=environmentMix;
  if(isHero){
   shader.uniforms.rimSunDir=rimSunDir;shader.uniforms.rimSunCol=rimSunCol;shader.uniforms.rimPhase=rimPhase;
   shader.fragmentShader='uniform vec3 rimSunDir,rimSunCol,rimPhase;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   {
    vec3 nV=normalize(normal),vV=normalize(vViewPosition);
    vec3 sV=normalize((viewMatrix*vec4(rimSunDir,0.)).xyz);
    vec3 uV=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);
    float fres=pow(max(1e-4,1.-max(0.,dot(nV,vV))),3.0);
    float sunCatch=smoothstep(-.30,.75,dot(nV,sV)+.38)*smoothstep(-.35,.65,dot(nV,uV)+.22);
    float duskAmt=rimPhase.x,nightAmt=rimPhase.y,rainAmt=rimPhase.z;
    vec3 rimTint=mix(mix(vec3(1.,.94,.80),vec3(1.,.68,.36),duskAmt),vec3(.56,.76,1.),nightAmt);
    rimTint=mix(rimTint,vec3(.78,.86,.90),rainAmt*.75);
    float rimPow=mix(.24,.46,duskAmt)+nightAmt*.14-rainAmt*.08;
    outgoingLight+=rimTint*rimSunCol*fres*sunCatch*rimPow*(.55+.45*diffuseColor.rgb);
   }
   #include <opaque_fragment>`);
  }
 };
 mat.customProgramCacheKey=()=>key+(isHero?'-weather-env-hero-rim':'-weather-environment');mat.needsUpdate=true;
});
headlamp.castShadow=true;headlamp.shadow.mapSize.set(1024,1024);headlamp.shadow.normalBias=.018;headlamp.shadow.bias=-.0002;
const small=matchMedia("(pointer:coarse)").matches||Math.min(innerWidth,innerHeight)<520;
if(small)headlamp.shadow.mapSize.set(512,512);
const particles=new T.InstancedBufferGeometry();particles.copy(new T.PlaneGeometry(1,1));
const count=small?C.smallCount:C.nearCount,data=new Float32Array(count*4);for(let i=0;i<data.length;i++)data[i]=hash(i+8001);
particles.setAttribute("seeds",new T.InstancedBufferAttribute(data,4));particles.instanceCount=count;
const dustU={time:U(0),travel:U(0),oldTravel:U(0),oldTime:U(0),cycle:U(0),oldCycle:U(0),phase66:U(0),phase39:U(0),old66:U(0),old39:U(0),h1:U(0),h2:U(0),oldH1:U(0),oldH2:U(0),prior:U(new T.Matrix4()),sunC:U(weather.light),dir:U(weather.dir),dryAir:U(1),night:skyUniforms.night,dusk:skyUniforms.dusk};
const dust=new T.InstancedMesh(particles,new T.ShaderMaterial({uniforms:dustU,transparent:true,depthWrite:false,side:T.DoubleSide,vertexShader:`attribute vec4 seeds; uniform float time,travel,oldTime,oldTravel,cycle,oldCycle,phase66,phase39,old66,old39,h1,h2,oldH1,oldH2,night,dusk;uniform mat4 prior;varying float opacity,vFirefly,vTwinkle;varying vec2 st;
vec3 pointAt(float t,float d,float c,float a,float b,float e,float f){float p=34.*seeds.x+d+sin(t*1.3+seeds.y*6.28)*.32;float z=mod(p,34.)-24.;float lane=12.3*sin(a-z/66.)+6.2*sin(b-z/39.);float x=lane+20.*(fract(seeds.y+c+floor(p/34.)*.618034)-.5)+.26*sin(t+seeds.z*99.);float edge=abs(x-lane);float h=clamp((edge-3.5)/5.,0.,1.)*(.24+.14*sin(e-z*.065+x)+max(0.,edge-7.)*(.2+.13*sin(f-z*.035+x*.09)));return vec3(x,h+.14+3.8*seeds.z*seeds.z,z);}
void main(){vec3 p=pointAt(time,travel,cycle,phase66,phase39,h1,h2);vec4 eye=viewMatrix*vec4(p,1.);vec4 cur=projectionMatrix*eye;vec4 old=prior*vec4(pointAt(oldTime,oldTravel,oldCycle,old66,old39,oldH1,oldH2),1.);
vec2 motion=clamp(cur.xy/max(.1,cur.w)-old.xy/max(.1,old.w),vec2(-.04),vec2(.04));
vFirefly=step(.72,seeds.w)*night;
vTwinkle=.55+.45*sin(time*(2.4+seeds.x*3.6)+seeds.y*31.4);
float size=(.011+.024*pow(max(1e-4,seeds.w),5.5))*(1.+vFirefly*1.45+dusk*.25);
eye.xy+=position.xy*size*vec2(1.,mix(1.65,1.,vFirefly));gl_Position=projectionMatrix*eye;gl_Position.xy+=motion*cur.w*position.y*(.45*(1.-vFirefly*.7));
opacity=smoothstep(-24.,-20.,p.z)*(1.-smoothstep(7.,10.,p.z))*smoothstep(.6,2.2,-eye.z)*(1.-smoothstep(26.,38.,-eye.z));st=uv;}
`,fragmentShader:`varying float opacity,vFirefly,vTwinkle;varying vec2 st;uniform vec3 sunC,dir;uniform float dryAir,night,dusk;void main(){float dist=distance(st,vec2(.5));float a=1.-smoothstep(.16,.5,dist);float core=1.-smoothstep(.0,.22,dist);
vec3 dayPollen=mix(vec3(.65,.72,.58),sunC*vec3(1.12,1.06,.90),.75+.2*dir.y)+vec3(.35,.22,.05)*dusk*core;
vec3 fireflyCol=vec3(1.15,1.04,.46)*(.75+1.15*core)*vTwinkle;
vec3 colOut=mix(dayPollen,fireflyCol,vFirefly);
float alpha=opacity*a*dryAir*mix(.82*(1.-night*.72),1.25*vTwinkle,vFirefly);
gl_FragColor=vec4(colOut,clamp(alpha,0.,1.));
#include <colorspace_fragment>
}`}),count);
dust.count=count;dust.frustumCulled=false;scene.add(dust);
// Fine world-space rain and impacts share each drop's seed and surface query.
// Roof masks use the same transforms as the streamed architecture.
const rainU={t:U(0),amount:U(0),travel:U(0),speed:U(26),bridgeInv:U(new T.Matrix4()),bridgeWorld:U(new T.Matrix4()),roofInv:U(new T.Matrix4()),roofWorld:U(new T.Matrix4()),horizon:U(weather.horizon)};
const rainField=`
attribute vec4 seeds;uniform float t,amount,travel,speed;
uniform mat4 bridgeInv,bridgeWorld,roofInv,roofWorld;
float pathX(float s){return 12.3*sin(s/66.)+6.2*sin(s/39.);}
float rainHash(int n){uint a=uint(n);a=(a^(a>>16u))*0x45d9f3bu;a=(a^(a>>16u))*0x45d9f3bu;return float(a^(a>>16u))/4294967296.;}
float soilNoise(vec2 p){
 ivec2 cell=ivec2(floor(p));vec2 f=fract(p);f=f*f*(3.-2.*f);int n=cell.x*1151+cell.y*6841;
 return mix(mix(rainHash(n),rainHash(n+1151),f.x),mix(rainHash(n+6841),rainHash(n+7992),f.x),f.y);
}
float soilBrush(vec2 p){return soilNoise(p)*.52+soilNoise(p*2.07+vec2(71.,0.))*.29+soilNoise(p*4.13+vec2(0.,41.))*.13+soilNoise(p*8.31)*.06;}
vec3 rainFoot(){
 float z=mod(seeds.z*64.+travel,64.)-48.,s=travel-z;
 float x=pathX(s)+(seeds.x-.5)*46.;
 float edge=abs(x-pathX(s));
 float rise=min(max(0.,edge-7.),14.5),drop=smoothstep(26.,56.,edge);
 float y=clamp((edge-3.5)/5.,0.,1.)*(.24+.12*sin(s*.065+x)+rise*(.18+.09*sin(s*.035+x*.09)))*(1.-.82*drop)-2.4*drop;
 vec3 p=vec3(x,y+.04,z),b=(bridgeInv*vec4(p,1.)).xyz;
 if(abs(b.x)<18.05&&b.z>-.4&&b.z<2.65)y=max(y,(bridgeWorld*vec4(b.x,7.40,b.z,1.)).y);
 if(abs(b.x+9.5)<2.98&&abs(b.z-1.11)<2.07)y=max(y,(bridgeWorld*vec4(b.x,10.96-abs(b.z-1.11)*.40,b.z,1.)).y);
 float bankT=(abs(b.x)-15.7)/31.;
 if(bankT>=0.&&bankT<=1.){
  float bankV=(b.z-1.15-sin(bankT*3.)*sign(b.x)*2.)/(8.+3.*bankT);
  if(abs(bankV)<1.){
   float crown=1.-smoothstep(.14,1.,abs(bankV));
   float height=-2.+(9.4-8.3*smoothstep(0.,1.,bankT))*crown+(soilBrush(b.xz*.25)-.5)*1.4*(1.-crown);
   y=max(y,(bridgeWorld*vec4(b.x,height+.06,b.z,1.)).y);
  }
 }
 vec3 q=(roofInv*vec4(p,1.)).xyz;
 if(abs(q.x)<3.04&&abs(q.z+.71)<1.48)y=max(y,(roofWorld*vec4(q.x,4.82-abs(q.z+.71)*.860,q.z,1.)).y);
 if(abs(q.x)<3.19&&q.z>-.02&&q.z<3.04)y=max(y,(roofWorld*vec4(q.x,3.37-(q.z-1.47)*.245,q.z,1.)).y);
 if(abs(q.x-1.88)<.39&&abs(q.z+.85)<.36)y=max(y,(roofWorld*vec4(q.x,5.51,q.z,1.)).y);
 return vec3(x,y+.045,z);
}
float rainLife(){return fract(t*(.58+seeds.y*.20)+seeds.w);}
float fieldFade(vec3 p){return smoothstep(-48.,-39.,p.z)*(1.-smoothstep(10.,16.,p.z));}
`;
const rainG=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1)),rainCount=small?1600:3400;
const rainSeeds=Float32Array.from({length:rainCount*4},(_,i)=>hash(i*43+9701));
rainG.setAttribute('seeds',new T.InstancedBufferAttribute(rainSeeds,4));rainG.instanceCount=rainCount;
const rain=new T.Mesh(rainG,new T.ShaderMaterial({uniforms:rainU,transparent:true,depthWrite:false,side:T.DoubleSide,
 vertexShader:rainField+`
 varying vec2 st;varying float strength;
 void main(){
  st=uv;vec3 foot=rainFoot();float life=rainLife();
  vec3 p=foot+vec3(0.,(1.-life)*18.,0.);
  vec4 eye=viewMatrix*vec4(p,1.);
  vec3 velocity=mat3(viewMatrix)*vec3(1.1+.5*sin(t*.34),-11.-seeds.y*4.,speed+.7);
  vec2 direction=normalize(velocity.xy+vec2(.0001)),across=vec2(-direction.y,direction.x);
  float exposure=.016+seeds.w*.012;
  float lengthM=min(.49,length(velocity.xy)*exposure);
  float widthM=.008+seeds.w*.009;
  eye.xy+=across*position.x*widthM+direction*position.y*lengthM;
  gl_Position=projectionMatrix*eye;
  strength=amount*fieldFade(foot)*smoothstep(.45,2.8,-eye.z)*(1.-smoothstep(32.,62.,-eye.z))*(.28+.17*seeds.y);
  strength*=smoothstep(.0,.035,life)*(1.-smoothstep(.974,1.,life));
 }`,
 fragmentShader:`varying vec2 st;varying float strength;uniform vec3 horizon;
 void main(){
  float edge=max(fwidth(st.x),.04);
  float crossSection=1.-smoothstep(.07,.48+edge,abs(st.x-.5));
  float taper=pow(max(0.,sin(st.y*3.141593)),.65);
  gl_FragColor=vec4(mix(horizon,vec3(.70,.78,.81),.53),strength*crossSection*taper);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`}));
rain.frustumCulled=false;scene.add(rain);
const rainSplashes=new T.Mesh(rainG,new T.ShaderMaterial({uniforms:rainU,transparent:true,depthWrite:false,side:T.DoubleSide,
 vertexShader:rainField+`
 varying vec2 st;varying float strength,age;
 void main(){
  st=uv;vec3 p=rainFoot();age=rainLife()/.14;
  float radius=.035+.21*clamp(age,0.,1.)*(.65+.35*seeds.y);
  p.xz+=position.xy*radius*2.;p.y+=.009;
  vec4 eye=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*eye;
  float road=1.-smoothstep(3.2,4.6,abs(p.x-pathX(travel-p.z)));
  strength=amount*step(age,1.)*fieldFade(p)*(.11+.20*road)*(1.-smoothstep(17.,29.,-eye.z));
 }`,
 fragmentShader:`varying vec2 st;varying float strength,age;
 void main(){
  vec2 p=(st-.5)*2.;float r=length(p),aa=max(fwidth(r),.035);
  float ring=1.-smoothstep(.038,.038+aa,abs(r-.76));
  float arcs=.60+.40*sin(atan(p.y,p.x)*5.+age*1.4);
  float drop=exp(-35.*dot(p,p))*(1.-smoothstep(.0,.30,age));
  gl_FragColor=vec4(.54,.66,.70,(ring*arcs+drop)*strength*pow(max(0.,1.-age),1.8));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`}));
rainSplashes.frustumCulled=false;scene.add(rainSplashes);
// Short, low wheel spray follows the actual motorcycle heading.
rainU.rider=U(bike.position);rainU.heading=U(0);
const sprayGeo=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1));
sprayGeo.setAttribute('seeds',new T.InstancedBufferAttribute(rainSeeds.slice(0,128*4),4));sprayGeo.instanceCount=128;
const wheelSpray=new T.Mesh(sprayGeo,new T.ShaderMaterial({uniforms:rainU,transparent:true,depthWrite:false,
 vertexShader:`attribute vec4 seeds;uniform float t,amount,speed,heading;uniform vec3 rider;varying vec2 st;varying float a;
 void main(){
  float life=fract(t*(2.6+seeds.y)+seeds.w),power=clamp((speed-10.)/34.,0.,1.);
  float x=(seeds.x-.5)*(.18+.56*life),z=.94+life*(.45+.95*power);
  vec3 p=rider+vec3(x*cos(heading)+z*sin(heading),.11+.84*power*life*(1.-life),z*cos(heading)-x*sin(heading));
  vec4 eye=viewMatrix*vec4(p,1.);float size=.014+.027*life;
  eye.xy+=position.xy*size*vec2(1.,1.5);gl_Position=projectionMatrix*eye;
  st=uv;a=amount*power*.17*pow(1.-life,1.8);
 }`,
 fragmentShader:`varying vec2 st;varying float a;void main(){
  float r=length((st-.5)*2.);gl_FragColor=vec4(.40,.49,.51,a*(1.-smoothstep(.15,1.,r)));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`}));
wheelSpray.frustumCulled=false;scene.add(wheelSpray);
// Subtle warm sunlit dry-gravel dust puffs kicked up behind the rear tire (hides smoothly in rain).
const dryDustU={t:rainU.t,speed:rainU.speed,heading:rainU.heading,rider:rainU.rider,dry:U(1),sunCol:U(weather.light),night:U(0)};
const dryGeo=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1));
dryGeo.setAttribute('seeds',new T.InstancedBufferAttribute(rainSeeds.slice(0,48*4),4));dryGeo.instanceCount=48;
const drySpray=new T.Mesh(dryGeo,new T.ShaderMaterial({uniforms:dryDustU,transparent:true,depthWrite:false,
 vertexShader:`attribute vec4 seeds;uniform float t,speed,heading,dry;uniform vec3 rider;varying vec2 st;varying float a;
 void main(){
  float life=fract(t*(1.45+seeds.y*.85)+seeds.w),power=clamp((speed-11.)/34.,0.,1.);
  float spread=(seeds.x-.5)*(.20+1.15*life),back=1.02+life*(.85+1.85*power);
  vec3 p=rider+vec3(spread*cos(heading)+back*sin(heading),.12+life*(.42+.35*seeds.z),back*cos(heading)-spread*sin(heading));
  vec4 eye=viewMatrix*vec4(p,1.);float size=.16+.52*life;
  eye.xy+=position.xy*size;gl_Position=projectionMatrix*eye;
  st=uv;a=dry*power*.16*smoothstep(0.,.14,life)*pow(max(1e-4,1.-life),1.7);
 }`,
 fragmentShader:`varying vec2 st;varying float a;uniform vec3 sunCol;uniform float night;
 void main(){
  float r=length((st-.5)*2.);float soft=exp(-3.1*r*r)*(1.-smoothstep(.35,1.,r));
  vec3 col=mix(vec3(.78,.64,.46)*mix(vec3(.72),sunCol,.55),vec3(.24,.28,.36),night*.8);
  gl_FragColor=vec4(col,a*soft);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`}));
drySpray.frustumCulled=false;scene.add(drySpray);
// Practical warm point lights, soft additive lantern halos, curling chimney smoke, soaring alpine birds & fireflies (outside landmark groups).
const fxGroup=new T.Group();scene.add(fxGroup);
// Ghibli-style gentle curling hearth smoke from the postal depot stone chimney.
const smokeU={t:U(0),origin:U(vec()),strength:U(1),tint:U(col('#f3eee3'))};
const smokeGeo=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1));
smokeGeo.setAttribute('seeds',new T.InstancedBufferAttribute(rainSeeds.slice(0,22*4),4));smokeGeo.instanceCount=22;
const chimneySmoke=new T.Mesh(smokeGeo,new T.ShaderMaterial({uniforms:smokeU,transparent:true,depthWrite:false,
 vertexShader:`attribute vec4 seeds;uniform float t,strength;uniform vec3 origin;varying vec2 st;varying float a;
 void main(){
  float life=fract(t*.16+seeds.w);
  float curl=sin(t*.85+life*5.2+seeds.x*6.28)*.42*life;
  vec3 p=origin+vec3(life*2.6+curl,life*5.8+.15*seeds.y,life*1.1+cos(t*.7+seeds.z*6.28)*.35*life);
  vec4 eye=viewMatrix*vec4(p,1.);float sz=.28+1.35*pow(max(1e-4,life),.75);
  eye.xy+=position.xy*sz;gl_Position=projectionMatrix*eye;
  st=uv;a=strength*.22*smoothstep(0.,.14,life)*pow(max(1e-4,1.-life),1.45);
 }`,
 fragmentShader:`varying vec2 st;varying float a;uniform vec3 tint;
 void main(){
  float r=length((st-.5)*2.);float puff=exp(-2.8*r*r)*(1.-smoothstep(.3,1.,r));
  gl_FragColor=vec4(tint,a*puff);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`}));
chimneySmoke.frustumCulled=false;chimneySmoke.raycast=()=>{};fxGroup.add(chimneySmoke);
// Soaring alpine valley birds gliding in gentle thermal circles high across the mountain sky.
const birdGeo=new T.BufferGeometry();
// Ghost-of-Tsushima Inspired "Guiding Wind" Flowing Air Ribbons (Ch1 soft meadow breeze -> Ch2 vivid golden-white Tsushima Guiding Wind -> Ch3 chilly Icelandic cyan wind!)
const windCount=14,windPlane=new T.PlaneGeometry(1,1,22,1);
const windInst=new T.InstancedBufferGeometry().copy(windPlane);
windInst.setAttribute('seeds',new T.InstancedBufferAttribute(Float32Array.from({length:windCount*4},(_,i)=>hash(i*97+5113)),4));
windInst.instanceCount=windCount;
const guidingWindU={t:U(0),travel:U(0),speed:U(26),bikeX:U(0),chMix:mountainU.mChapter,night:skyUniforms.night};
const guidingWind=new T.Mesh(windInst,new T.ShaderMaterial({
 uniforms:guidingWindU,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
 vertexShader:`attribute vec4 seeds;uniform float t,travel,speed,bikeX;varying vec2 vUv;varying float vFade;
 void main(){
  vUv=uv;
  float life=fract(t*(.22+.14*seeds.x)+seeds.w);
  float u=uv.x;
  float len=6.5+seeds.y*7.5;
  float z0=-4.5-seeds.z*34.-life*18.;
  float z=z0-(u-.5)*len;
  float side=(seeds.x>.5?1.:-1.)*(2.2+seeds.y*9.5);
  float swirl=sin(u*6.283+t*3.2+seeds.w*12.)*(.45+.55*seeds.y);
  float x=bikeX+side+swirl+life*4.5*(seeds.x-.5);
  float y=.85+seeds.z*3.4+.38*cos(u*5.2-t*2.8+seeds.w*9.);
  float ribW=(.076+.046*seeds.y)*sin(u*3.14159);
  vec3 pos=vec3(x,y+position.y*ribW,z);
  gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
  vFade=sin(life*3.14159)*smoothstep(0.,.20,u)*smoothstep(1.,.80,u);
 }`,
 fragmentShader:`varying vec2 vUv;varying float vFade;uniform vec3 chMix;uniform float night;
 void main(){
  float core=1.-smoothstep(.0,.5,abs(vUv.y-.5));
  vec3 wCol=mix(vec3(.92,.97,1.0),vec3(1.0,.92,.68),chMix.y);
  wCol=mix(wCol,vec3(.66,.94,1.0),chMix.z);
  float power=.18*chMix.x+.58*chMix.y+.34*chMix.z;
  float a=core*vFade*power*(1.-night*.45);
  if(a<.004)discard;
  gl_FragColor=vec4(wCol,a);
 }`
}));
guidingWind.frustumCulled=false;guidingWind.raycast=()=>{};fxGroup.add(guidingWind);

// === CHRONO-RIFT DIMENSIONAL ARCH PORTAL (spans the highway cleanly at the 3 era boundaries: 616m / 1300m / 2050m!) ===
// 12.4 m clear-span portal arch (zero road/camera obstruction!) with counter-rotating astrolabe rings, vortex plasma curtain & orbiting shards!
const chronoPortal=new T.Group();chronoPortal.visible=false;fxGroup.add(chronoPortal);
const portalRingOuter=new T.Group();portalRingOuter.position.set(0,5.2,0);chronoPortal.add(portalRingOuter);
const portalRingInner=new T.Group();portalRingInner.position.set(0,5.2,0);chronoPortal.add(portalRingInner);
const portalShards=new T.Group();portalShards.position.set(0,5.2,0);chronoPortal.add(portalShards);
const portalMetalMat=new T.MeshStandardMaterial({color:'#4c565e',metalness:.84,roughness:.24});
const portalGlowMat=new T.MeshStandardMaterial({color:'#12384a',emissive:'#26e8ff',emissiveIntensity:1.65,roughness:.18,metalness:.35});
// Ground anchor pylons strictly outside road shoulders (x = +-6.05 m)
for(const s of [-1,1]){
 const anchorBase=new T.Mesh(box,portalMetalMat);anchorBase.position.set(s*6.05,1.15,0);anchorBase.scale.set(1.15,2.5,1.45);chronoPortal.add(anchorBase);
 const anchorTrim=new T.Mesh(box,portalGlowMat);anchorTrim.position.set(s*5.55,1.55,0);anchorTrim.scale.set(.18,1.9,.38);chronoPortal.add(anchorTrim);
}
// Outer sculpted astrolabe ring + 12 luminous chrono nodes
portalRingOuter.add(new T.Mesh(new T.TorusGeometry(6.18,.24,14,64),portalMetalMat));
portalRingOuter.add(new T.Mesh(new T.TorusGeometry(5.88,.075,10,64),portalGlowMat));
for(let i=0;i<12;i++){
 const a=i*tau/12;
 const node=new T.Mesh(new T.OctahedronGeometry(.26,0),portalGlowMat);
 node.position.set(Math.cos(a)*6.18,Math.sin(a)*6.18,0);portalRingOuter.add(node);
}
// Counter-rotating inner precision glyph ring
portalRingInner.add(new T.Mesh(new T.TorusGeometry(5.52,.11,10,56),portalMetalMat));
for(let i=0;i<8;i++){
 const a=i*tau/8;
 const fin=new T.Mesh(box,portalGlowMat);
 fin.position.set(Math.cos(a)*5.52,Math.sin(a)*5.52,0);fin.rotation.z=a;fin.scale.set(.52,.09,.28);portalRingInner.add(fin);
}
// 16 orbiting energy crystal shards circling the rift rim
for(let i=0;i<16;i++){
 const a=i*tau/16,r=6.65+hash(i*31)*1.05;
 const sh=new T.Mesh(new T.OctahedronGeometry(.14+hash(i*19)*.14,0),portalGlowMat);
 sh.position.set(Math.cos(a)*r,Math.sin(a)*r,(hash(i*47)-.5)*1.4);portalShards.add(sh);
}
// Volumetric Dimensional Rift Vortex Curtain Shader (clear central sightline -> swirling chromatic plasma ring!)
const portalCurtainU={uTime:grassClock,uColA:U(col('#20e8ff')),uColB:U(col('#ffb842')),uProx:U(0),uFade:U(1)};
const portalCurtain=new T.Mesh(new T.CircleGeometry(5.82,48),new T.ShaderMaterial({
 uniforms:portalCurtainU,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
 vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec2 vUv;uniform float uTime,uProx,uFade;uniform vec3 uColA,uColB;
 void main(){
  vec2 p=vUv*2.-1.;float r=length(p);
  if(r>1.)discard;
  float ang=atan(p.y,p.x);
  float spiral=sin(ang*7.-uTime*4.2+r*14.)*.5+.5;
  float spiral2=sin(ang*13.+uTime*5.6-r*22.)*.5+.5;
  float rimBand=smoothstep(.46,.94,r)*smoothstep(1.0,.93,r);
  float innerVeil=(1.-smoothstep(.0,.88,r))*(.08+.26*uProx)*(.65+.35*spiral);
  float ringEdge=exp(-pow((r-.92)*22.,2.))*(.75+.45*spiral2);
  // Subtle spectral RGB dispersion along the vortex plasma rim
  vec3 cCore=mix(uColA,uColB,clamp(spiral*.75+sin(ang*3.+uTime*1.8)*.25,0.,1.));
  vec3 cEdge=mix(uColB,vec3(.78,.56,1.0),spiral2);
  vec3 colOut=cCore*(rimBand*(.62+.45*spiral)+innerVeil)+cEdge*ringEdge*1.15;
  float a=clamp((rimBand*.58+ringEdge*.82+innerVeil)*uFade,0.,.92);
  if(a<.005)discard;
  gl_FragColor=vec4(colOut,a);
 }`
}));
portalCurtain.position.set(0,5.2,0);portalCurtain.renderOrder=3;chronoPortal.add(portalCurtain);
const portalLight=new T.PointLight(0x38e4ff,0,34,1.6);portalLight.position.set(0,4.8,0);chronoPortal.add(portalLight);

// Hyper-Warp Starlight Time-Streaks (glowing cyan/gold chronon particles streaming past during portal transit & high-speed overdrive!)
const warpStarCount=small?48:96,warpStarGeo=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1));
warpStarGeo.setAttribute('seeds',new T.InstancedBufferAttribute(Float32Array.from({length:warpStarCount*4},(_,i)=>hash(i*107+8821)),4));
warpStarGeo.instanceCount=warpStarCount;
const warpStarU={t:U(0),bikeX:U(0),strength:U(0),colA:U(col('#42ecff')),colB:U(col('#ffca58'))};
const warpStars=new T.Mesh(warpStarGeo,new T.ShaderMaterial({
 uniforms:warpStarU,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
 vertexShader:`attribute vec4 seeds;uniform float t,bikeX,strength;varying vec2 st;varying float vMix,vFade;
 void main(){
  st=uv;vMix=seeds.w;
  float life=fract(t*(1.8+seeds.y*1.6)+seeds.x);
  float ang=seeds.z*6.28318;
  float rad=3.6+seeds.w*8.8;
  float z=-56.+life*68.;
  vec3 center=vec3(bikeX+cos(ang)*rad,2.4+sin(ang)*rad*.65,z);
  float len=2.4+strength*5.5+seeds.y*2.2;
  vec3 pos=center+vec3(position.x*.055,position.y*.055,position.y*len);
  gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
  vFade=sin(life*3.14159)*strength;
 }`,
 fragmentShader:`varying vec2 st;varying float vMix,vFade;uniform vec3 colA,colB;
 void main(){
  float core=exp(-12.*pow(st.x-.5,2.))*sin(st.y*3.14159);
  vec3 c=mix(colA,colB,vMix);
  float a=core*vFade*.95;
  if(a<.005)discard;
  gl_FragColor=vec4(c*1.45,a);
 }`
}));
warpStars.frustumCulled=false;warpStars.raycast=()=>{};warpStars.visible=false;fxGroup.add(warpStars);
birdGeo.setAttribute('position',new T.Float32BufferAttribute([
 0,0,.22,  0,0,-.28,  -.95,.05,-.06,
 0,0,.22,  .95,.05,-.06,  0,0,-.28
],3));
const birdCount=9,birdSeeds=Float32Array.from({length:birdCount*4},(_,i)=>hash(i*89+1337));
const birdInst=new T.InstancedBufferGeometry().copy(birdGeo);
birdInst.setAttribute('seeds',new T.InstancedBufferAttribute(birdSeeds,4));birdInst.instanceCount=birdCount;
const birdU={t:U(0),vis:U(1),tint:U(col('#2d3e4a'))};
const valleyBirds=new T.Mesh(birdInst,new T.ShaderMaterial({uniforms:birdU,transparent:true,depthWrite:false,side:T.DoubleSide,
 vertexShader:`attribute vec4 seeds;uniform float t;varying float vFade;
 void main(){
  float ang=t*(.11+.05*seeds.x)+seeds.y*6.2831;
  float rad=28.+34.*seeds.z;
  vec3 center=vec3(-12.+26.*(seeds.w-.5),30.+18.*seeds.x,-105.-42.*seeds.z);
  vec3 pos=center+vec3(cos(ang)*rad,sin(ang*2.+seeds.w*6.28)*2.4,sin(ang)*rad*.65);
  float flap=sin(t*(4.8+seeds.y*2.2)+seeds.x*18.)*smoothstep(.1,.8,sin(t*.45+seeds.z*9.)+.35);
  vec3 local=position;local.y+=abs(local.x)*flap*.42;
  float yaw=-ang;float cy=cos(yaw),sy=sin(yaw);
  vec3 rot=vec3(local.x*cy-local.z*sy,local.y,local.x*sy+local.z*cy)*(1.05+.55*seeds.w);
  gl_Position=projectionMatrix*viewMatrix*vec4(pos+rot,1.);
  vFade=smoothstep(-165.,-120.,pos.z);
 }`,
 fragmentShader:`uniform float vis;uniform vec3 tint;varying float vFade;
 void main(){gl_FragColor=vec4(tint,vis*vFade*.82);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`}));
valleyBirds.frustumCulled=false;valleyBirds.raycast=()=>{};fxGroup.add(valleyBirds);
const depotGlowLight=new T.PointLight(0xffb45c,0,20,2),bridgeGlowLight=new T.PointLight(0xffbd68,0,24,2),tailGlowLight=new T.PointLight(0xff522c,0,4.8,2);
fxGroup.add(depotGlowLight,bridgeGlowLight,tailGlowLight);
const haloCanvas=document.createElement('canvas');haloCanvas.width=haloCanvas.height=128;
const hctx=haloCanvas.getContext('2d'),hgrad=hctx.createRadialGradient(64,64,2,64,64,64);
hgrad.addColorStop(0,'rgba(255,244,214,1)');hgrad.addColorStop(.22,'rgba(255,204,126,.65)');hgrad.addColorStop(.55,'rgba(255,158,74,.18)');hgrad.addColorStop(1,'rgba(255,130,50,0)');
hctx.fillStyle=hgrad;hctx.fillRect(0,0,128,128);
const haloTex=new T.CanvasTexture(haloCanvas);haloTex.colorSpace=T.SRGBColorSpace;
function makeHalo(tint,scale){
 const mat=new T.SpriteMaterial({map:haloTex,color:tint,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false});
 const sp=new T.Sprite(mat);sp.scale.set(scale,scale,1);sp.renderOrder=4;fxGroup.add(sp);return sp;
}
const depotLanternHalo=makeHalo('#ffca7a',2.1),depotWindowHalo=makeHalo('#ffad52',3.2);
const bridgeHaloL=makeHalo('#ffcb7e',2.7),bridgeHaloR=makeHalo('#ffcb7e',2.7),tailHalo=makeHalo('#ff5a30',.46);
const signHalos=Array.from({length:4},()=>makeHalo('#ffd084',1.85)),signMatTmp=new T.Matrix4(),signPosTmp=vec();
// Silky cinema-grade Fresnel-faded volumetric headlamp mist beam (zero harsh road smear).
const beamGeo=new T.CylinderGeometry(.10,1.38,13.5,24,1,true);
beamGeo.translate(0,-6.75,0);beamGeo.rotateX(Math.PI/2-.085);
const beamU={opacity:U(0),tint:U(new T.Color('#ffd488'))};
const beamCone=new T.Mesh(beamGeo,new T.ShaderMaterial({uniforms:beamU,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
 vertexShader:`varying vec2 vUv;varying vec3 vN,vV,vEye;
 void main(){vUv=uv;vec4 mv=modelViewMatrix*vec4(position,1.);vEye=mv.xyz;vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}`,
 fragmentShader:`varying vec2 vUv;varying vec3 vN,vV,vEye;uniform float opacity;uniform vec3 tint;
 void main(){
  float t=1.-vUv.y;
  float fresnel=pow(max(1e-4,abs(dot(normalize(vN),normalize(vV)))),2.8);
  float camSoft=smoothstep(2.6,6.2,length(vEye));
  float axial=smoothstep(.03,.26,t)*pow(max(1e-4,1.-t),1.85);
  gl_FragColor=vec4(tint,fresnel*axial*camSoft*opacity);
 }`
}));
beamCone.raycast=()=>{};beamCone.renderOrder=3;fxGroup.add(beamCone);

// 18 sunlit fluttering Alpine swallowtail & cabbage-white butterflies dancing over wildflower verges in daylight/dusk!
const bflyCount=small?10:18,bflyBase=new T.BufferGeometry();
bflyBase.setAttribute('position',new T.Float32BufferAttribute([
 0,0,.04, -.11,.02,.05, -.09,0,-.06, 0,0,.04, -.09,0,-.06, 0,0,-.05,
 0,0,.04, .09,0,-.06, .11,.02,.05, 0,0,.04, 0,0,-.05, .09,0,-.06
],3));
const bflyGeo=new T.InstancedBufferGeometry().copy(bflyBase);
bflyGeo.setAttribute('seeds',new T.InstancedBufferAttribute(Float32Array.from({length:bflyCount*4},(_,i)=>hash(i*71+9103)),4));
bflyGeo.instanceCount=bflyCount;
const bflyU={t:U(0),travel:U(0),vis:U(1),sunC:U(weather.light)};
const butterflies=new T.Mesh(bflyGeo,new T.ShaderMaterial({uniforms:bflyU,transparent:true,depthWrite:false,side:T.DoubleSide,
 vertexShader:`attribute vec4 seeds;uniform float t,travel;varying float vTint,vFade;
 float pathX(float s){return 12.3*sin(s/66.)+6.2*sin(s/39.);}
 void main(){
  float z=mod(seeds.z*48.+travel,48.)-38.,s=travel-z;
  float side=seeds.x>.5?1.:-1.;
  float off=4.3+fract(seeds.x*13.7)*8.5;
  float bob=sin(t*(2.4+seeds.y*1.6)+seeds.w*6.283);
  float x=pathX(s)+side*off+sin(t*(1.1+seeds.w)+seeds.y*19.)*1.15;
  float edge=abs(x-pathX(s));
  float gnd=clamp((edge-3.5)/5.,0.,1.)*(.24+.14*sin(s*.065+x)+max(0.,edge-7.)*(.20+.13*sin(s*.035+x*.09)));
  float y=gnd+.65+seeds.y*1.65+bob*.32;
  float flap=sin(t*(12.5+seeds.w*5.5)+seeds.x*25.);
  vec3 lp=position;lp.y+=abs(lp.x)*flap*.95;lp*=1.05+.45*seeds.y;
  float yaw=atan(cos(t*(1.1+seeds.w)+seeds.y*19.),.6);float cy=cos(yaw),sy=sin(yaw);
  vec3 wp=vec3(x+lp.x*cy-lp.z*sy,y+lp.y,z+lp.x*sy+lp.z*cy);
  gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
  vTint=seeds.w;vFade=smoothstep(-38.,-30.,z)*(1.-smoothstep(4.,9.,z));
 }`,
 fragmentShader:`uniform float vis;uniform vec3 sunC;varying float vTint,vFade;
 void main(){
  vec3 c=vTint<.52?vec3(.98,.86,.38):vTint<.82?vec3(.99,.96,.86):vec3(.96,.66,.34);
  gl_FragColor=vec4(c*sunC*1.08,vis*vFade*.92);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`
}));
butterflies.frustumCulled=false;butterflies.raycast=()=>{};fxGroup.add(butterflies);

// Symmetric dual high-mount exhaust heat-puffs curling simultaneously from both heat-blued titanium canisters!
const exCount=20,exGeo=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1));
exGeo.setAttribute('seeds',new T.InstancedBufferAttribute(Float32Array.from({length:exCount*4},(_,i)=>hash(i*47+6301)),4));
exGeo.instanceCount=exCount;
const exU={t:U(0),origin:U(new T.Vector3()),originL:U(new T.Vector3()),speed:U(35),vis:U(.22),tint:U(new T.Color('#e6dfd2'))};
const exhaustPuffs=new T.Mesh(exGeo,new T.ShaderMaterial({uniforms:exU,transparent:true,depthWrite:false,side:T.DoubleSide,
 vertexShader:`attribute vec4 seeds;uniform float t,speed;uniform vec3 origin,originL;varying vec2 st;varying float age;
 void main(){
  st=uv;age=fract(t*(1.55+speed*.045)+seeds.x);
  vec3 src=mix(originL,origin,step(.5,seeds.w));
  vec3 p=src+vec3((seeds.y-.5)*.14*age+.04*sin(t*5.+seeds.z*9.)*age,age*(.16+.16*seeds.z),age*(.68+speed*.048));
  vec4 eye=viewMatrix*vec4(p,1.);
  float sz=.062+.21*age;
  eye.xy+=position.xy*sz;
  gl_Position=projectionMatrix*eye;
 }`,
 fragmentShader:`varying vec2 st;varying float age;uniform float vis;uniform vec3 tint;
 void main(){
  float d=length((st-.5)*2.);
  float puff=smoothstep(1.,.12,d);
  float life=smoothstep(0.,.18,age)*(1.-smoothstep(.35,1.,age));
  gl_FragColor=vec4(tint,puff*life*vis);
  #include <colorspace_fragment>
 }`
}));
exhaustPuffs.frustumCulled=false;exhaustPuffs.raycast=()=>{};fxGroup.add(exhaustPuffs);

// Joyful golden wax-seal & cream stardust sparkle burst swirling around the heroine upon postal stamp collection!
const burstCount=26,burstGeo=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1));
burstGeo.setAttribute('seeds',new T.InstancedBufferAttribute(Float32Array.from({length:burstCount*4},(_,i)=>hash(i*83+7717)),4));
burstGeo.instanceCount=burstCount;
const burstU={age:U(2),origin:U(new T.Vector3())};
const stampBurst=new T.Mesh(burstGeo,new T.ShaderMaterial({uniforms:burstU,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
 vertexShader:`attribute vec4 seeds;uniform float age;uniform vec3 origin;varying vec2 st;varying float vLife,vKind;
 void main(){
  st=uv;vKind=seeds.w;
  float a=clamp(age,0.,1.2);
  float ang=seeds.x*6.28318+a*(2.6+seeds.y*3.2);
  float rad=(.35+seeds.z*1.15)*smoothstep(0.,.55,a);
  vec3 p=origin+vec3(cos(ang)*rad,.55+a*(1.25+seeds.y*1.4)-.45*a*a,sin(ang)*rad+a*.55);
  vec4 eye=viewMatrix*vec4(p,1.);
  float sz=(.09+.11*seeds.z)*(1.-smoothstep(.55,1.0,a));
  eye.xy+=position.xy*sz;
  gl_Position=projectionMatrix*eye;
  vLife=smoothstep(0.,.08,a)*(1.-smoothstep(.45,1.0,a));
 }`,
 fragmentShader:`varying vec2 st;varying float vLife,vKind;
 void main(){
  vec2 d=abs(st-.5)*2.;
  float star=exp(-6.5*(d.x*d.x+d.y*d.y))+exp(-18.*d.x)*exp(-3.5*d.y)*.55+exp(-18.*d.y)*exp(-3.5*d.x)*.55;
  vec3 col=vKind<.72?vec3(2.4,1.95,.75):vec3(2.2,.95,.62);
  gl_FragColor=vec4(col,clamp(star,0.,1.5)*vLife);
 }`
}));
stampBurst.frustumCulled=false;stampBurst.raycast=()=>{};stampBurst.visible=false;fxGroup.add(stampBurst);
let burstAge=2;
function triggerStampBurst(){burstAge=0;burstU.origin.value.copy(bike.position);stampBurst.visible=true;}
const smokeNightCol=col('#6b7b96'),birdDuskCol=col('#4c3944');
const sunProjTmp=vec(),camFwdTmp=vec(),shaftDuskCol=col('#ff9345'),shaftNightCol=col('#7ca0d8');
const fxPos=vec(),fxPosB=vec();
// Roadside summer-night fireflies (inspired by stylized valley night atmospheres).
const fireflyCount=small?56:112,fireflyGeo=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1));
const fireflySeeds=Float32Array.from({length:fireflyCount*4},(_,i)=>hash(i*53+4201));
fireflyGeo.setAttribute('seeds',new T.InstancedBufferAttribute(fireflySeeds,4));fireflyGeo.instanceCount=fireflyCount;
const fireflyU={t:U(0),travel:U(0),strength:U(0)};
const fireflies=new T.Mesh(fireflyGeo,new T.ShaderMaterial({uniforms:fireflyU,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
 vertexShader:`attribute vec4 seeds;uniform float t,travel,strength;varying vec2 st;varying float pulse;
 float pathX(float s){return 12.3*sin(s/66.)+6.2*sin(s/39.);}
 void main(){
  st=uv;
  float z=mod(seeds.z*52.+travel,52.)-42.,s=travel-z;
  float side=seeds.x>.5?1.:-1.;
  float offset=4.4+fract(seeds.x*19.7)*11.5;
  float x=pathX(s)+side*offset+sin(t*(.9+.6*seeds.y)+seeds.w*6.283)*.95;
  float edge=abs(x-pathX(s));
  float gnd=clamp((edge-3.5)/5.,0.,1.)*(.24+.14*sin(s*.065+x)+max(0.,edge-7.)*(.20+.13*sin(s*.035+x*.09)));
  float y=gnd+.45+seeds.y*2.3+.35*sin(t*(1.4+seeds.w)+seeds.x*12.);
  vec4 eye=viewMatrix*vec4(x,y,z,1.);
  float blink=.25+.75*pow(.5+.5*sin(t*(2.1+seeds.w*2.6)+seeds.x*31.4),2.4);
  float sz=(.085+.095*seeds.y)*(.65+.55*blink);
  eye.xy+=position.xy*sz;
  gl_Position=projectionMatrix*eye;
  float fade=smoothstep(-42.,-34.,z)*(1.-smoothstep(4.,10.,z))*smoothstep(1.2,4.,-eye.z);
  pulse=strength*blink*fade;
 }`,
 fragmentShader:`varying vec2 st;varying float pulse;
 void main(){
  float r=length((st-.5)*2.);
  float core=exp(-5.2*r*r),soft=1.-smoothstep(.15,1.,r);
  vec3 col=mix(vec3(1.15,.92,.28),vec3(2.5,2.35,1.25),core);
  gl_FragColor=vec4(col,(core*.9+soft*.35)*pulse);
 }`
}));
fireflies.frustumCulled=false;scene.add(fireflies);
function rainFrame(){
 rain.visible=rainSplashes.visible=wheelSpray.visible=weather.rain>.0001;
 rainU.heading.value=bike.rotation.y;
 dustU.dryAir.value=1.-T.MathUtils.smoothstep(weather.rain,0,.42);
 rainU.t.value=state.time;rainU.travel.value=state.distance;rainU.speed.value=state.speed;rainU.amount.value=weather.rain;
 for(const [model,inv,world] of [[trailBridge,'bridgeInv','bridgeWorld'],[shelter,'roofInv','roofWorld']]){
  model.updateWorldMatrix(true,false);rainU[world].value.copy(model.matrixWorld);rainU[inv].value.copy(model.matrixWorld).invert();
 }
 // Sync practical lights, halos, and fireflies cleanly without mutating landmark meshes.
 const g=weather.glow,sf=shelter.visible?shelter.userData.horizonFade.value:0,bf=trailBridge.visible?trailBridge.userData.horizonFade.value:0;
 const depotLit=g*sf,bridgeLit=g*bf;
 fxPos.set(.85,2.21,2.08).applyMatrix4(shelter.matrixWorld);
 depotGlowLight.position.copy(fxPos);depotGlowLight.intensity=depotLit*(11.5+5.5*weather.night);
 depotLanternHalo.position.copy(fxPos);depotLanternHalo.material.opacity=depotLit*.72;depotLanternHalo.visible=depotLit>.02;
 fxPos.set(1.67,2.15,.65).applyMatrix4(shelter.matrixWorld);
 depotWindowHalo.position.copy(fxPos);depotWindowHalo.material.opacity=depotLit*.42;depotWindowHalo.visible=depotLit>.02;
 fxPos.set(-6.8,4.04,3.46).applyMatrix4(trailBridge.matrixWorld);
 fxPosB.set(6.8,4.04,3.46).applyMatrix4(trailBridge.matrixWorld);
 bridgeHaloL.position.copy(fxPos);bridgeHaloL.material.opacity=bridgeLit*.68;bridgeHaloL.visible=bridgeLit>.02;
 bridgeHaloR.position.copy(fxPosB);bridgeHaloR.material.opacity=bridgeLit*.68;bridgeHaloR.visible=bridgeLit>.02;
 bridgeGlowLight.position.copy(fxPos.distanceToSquared(bike.position)<fxPosB.distanceToSquared(bike.position)?fxPos:fxPosB);
 bridgeGlowLight.intensity=bridgeLit*(13.5+6.5*weather.night);
 bike.updateWorldMatrix(true,false);
 const brk=state.brake||0;
 fxPos.set(0,.72,1.66).applyMatrix4(bike.matrixWorld);
 tailGlowLight.position.copy(fxPos);tailGlowLight.intensity=(.12+weather.night*.92+weather.rain*.62+weather.dusk*.30+brk*2.15);
 tailHalo.position.set(0,.726,1.40).applyMatrix4(bike.matrixWorld);
 tailHalo.material.opacity=Math.min(1,.18+weather.night*.48+weather.rain*.32+weather.dusk*.22+brk*.56);
 // Sync volumetric headlamp cone, sunlit butterflies & warm exhaust heat-puffs!
 beamCone.position.set(0,1.03,-1.05).applyMatrix4(bike.matrixWorld);
 beamCone.quaternion.setFromRotationMatrix(bike.matrixWorld);
 const beamOp=weather.night*.13+weather.rain*.12+weather.dusk*.045;
 beamU.opacity.value=beamOp;beamCone.visible=beamOp>.005;
 beamU.tint.value.setHex(0xffd488).lerp(weather.horizon,weather.rain*.25);
 bflyU.t.value=state.time;bflyU.travel.value=state.distance;
 const bflyVis=(1.-T.MathUtils.smoothstep(weather.rain,0,.25))*(1.-T.MathUtils.smoothstep(weather.night,0,.35));
 bflyU.vis.value=bflyVis;butterflies.visible=bflyVis>.02;
 fxPos.set(.300,.636,1.21).applyMatrix4(bike.matrixWorld);
 exU.origin.value.copy(fxPos);
 fxPosB.set(-.300,.636,1.21).applyMatrix4(bike.matrixWorld);
 exU.originL.value.copy(fxPosB);
 exU.t.value=state.time;exU.speed.value=state.speed;
 exU.vis.value=(.12+clamp((state.accel||0)/18,0,.14)+weather.night*.08)*(1.-weather.rain*.35);
 exU.tint.value.setHex(0xebe3d4).lerp(smokeNightCol,weather.night*.75);
 if(burstAge<1.05){burstAge+=.016;burstU.age.value=burstAge;burstU.origin.value.x=bike.position.x;stampBurst.visible=burstAge<1.02;}else stampBurst.visible=false;
 sealMat.emissiveIntensity=.08+g*.36;
 // Sync up to 4 warm halos to live roadside signpost lanterns ahead, faded smoothly over distance.
 let shIdx=0;
 if(g>.02){
  for(let i=0;i<signLights.count&&shIdx<signHalos.length;i++){
   signLights.getMatrixAt(i,signMatTmp);
   const e=signMatTmp.elements;
   if(e[0]*e[0]+e[5]*e[5]<.001)continue;
   const wz=e[14]+strip.position.z;
   if(wz<-125||wz>12)continue;
   const distFade=T.MathUtils.smoothstep(wz,-125,-82)*(1.-T.MathUtils.smoothstep(wz,4,12));
   const sp=signHalos[shIdx++];
   sp.position.set(e[12],e[13],wz);
   sp.material.opacity=g*distFade*.58;
   sp.visible=sp.material.opacity>.015;
  }
 }
 for(let i=shIdx;i<signHalos.length;i++)signHalos[i].visible=false;
 const ffStrength=T.MathUtils.smoothstep(weather.night+.42*weather.dusk,.14,.86)*(1.-weather.rain);
 fireflies.visible=ffStrength>.005;fireflyU.t.value=state.time;fireflyU.travel.value=state.distance;fireflyU.strength.value=ffStrength;
 // Sync dry-road warm tire dust, postal depot hearth smoke, and soaring alpine birds.
 const dryFactor=(1.-T.MathUtils.smoothstep(weather.wet,0,.45));
 dryDustU.dry.value=dryFactor;dryDustU.sunCol.value.copy(weather.light);dryDustU.night.value=weather.night;
 drySpray.visible=dryFactor>.02&&state.speed>12;
 fxPos.set(1.88,5.52,-.85).applyMatrix4(shelter.matrixWorld);
 smokeU.t.value=state.time;smokeU.origin.value.copy(fxPos);
 const smokeVis=sf*(1.-weather.rain*.65);
 smokeU.strength.value=smokeVis;chimneySmoke.visible=smokeVis>.02;
 smokeU.tint.value.setHex(0xf3eee3).lerp(weather.light,weather.dusk*.65).lerp(smokeNightCol,weather.night*.75);
 birdU.t.value=state.time;const bVis=(1.-weather.rain*.9)*(1.-weather.night*.92);
 birdU.vis.value=bVis;valleyBirds.visible=bVis>.05;
 birdU.tint.value.setHex(0x2d3e4a).lerp(birdDuskCol,weather.dusk*.6);
 guidingWindU.t.value=state.time;guidingWindU.travel.value=state.distance;guidingWindU.speed.value=state.speed;guidingWindU.bikeX.value=bike.position.x;
 dropU.time.value=state.time;dropU.speed.value=state.speed;dropU.rain.value=weather.rain;
 bloomExtractU.threshold.value=mix(.94,.76,Math.max(weather.dusk,weather.night));
 lensU.bloomStrength.value=.20+.14*weather.dusk+.06*weather.rain+.24*weather.night;
 lensU.bikePos.value.copy(bike.position);
}
// Render scene depth, integrate the cloud slab at half resolution, dual-pass bloom + lens raindrops, resolve in screen space.
const sceneRT=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType}),cloudRT=new T.WebGLRenderTarget(1,1,{depthBuffer:false});sceneRT.samples=Math.min(R.capabilities.maxSamples,2);sceneRT.texture.colorSpace=T.LinearSRGBColorSpace;sceneRT.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType);
const bloomOpts={type:T.HalfFloatType,depthBuffer:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter};
const bloomRTa=new T.WebGLRenderTarget(1,1,bloomOpts),bloomRTb=new T.WebGLRenderTarget(1,1,bloomOpts);
const bloomRTc=new T.WebGLRenderTarget(1,1,bloomOpts),bloomRTd=new T.WebGLRenderTarget(1,1,bloomOpts);
const shaftRT=new T.WebGLRenderTarget(1,1,bloomOpts);
const dropRT=new T.WebGLRenderTarget(1,1,{depthBuffer:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter});
const shared={invP:U(cam.projectionMatrixInverse),worldM:U(cam.matrixWorld),depthTex:U(sceneRT.depthTexture),origin:U(cam.position),sunC:U(weather.light),skyC:U(weather.horizon),dir:U(weather.dir),clock:U(0),storm:U(0)};
// Quarter-resolution radial depth-occlusion volumetric crepuscular rays (God Rays).
const shaftU={depthTex:U(sceneRT.depthTexture),sunUv:U(new T.Vector2(.35,.72)),strength:U(0),aspect:U(1.77)};
const godRayMat=new T.ShaderMaterial({uniforms:shaftU,vertexShader:quadVert,depthTest:false,fragmentShader:`varying vec2 uv0;uniform sampler2D depthTex;uniform vec2 sunUv;uniform float strength,aspect;
void main(){
 if(strength<.002){gl_FragColor=vec4(0.);return;}
 vec2 delta=(sunUv-uv0)*.076;
 float jitter=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
 vec2 p=uv0+delta*jitter;
 float accum=0.,decay=1.;
 for(int i=0;i<12;i++){
  p+=delta;
  vec2 clamped=clamp(p,vec2(.001),vec2(.999));
  float skyOpen=step(.99992,texture2D(depthTex,clamped).r);
  float inBounds=step(0.,p.x)*step(p.x,1.)*step(0.,p.y)*step(p.y,1.);
  accum+=skyOpen*inBounds*decay;
  decay*=.895;
 }
 float dist=length((uv0-sunUv)*vec2(aspect,1.));
 float radial=exp(-dist*1.65)*(.45+.55*smoothstep(1.35,.0,dist));
 float ray=clamp(accum*.078*radial*strength,0.,1.2);
 gl_FragColor=vec4(ray,ray,ray,1.);
}`});
const bloomExtractU={src:U(sceneRT.texture),texel:U(new T.Vector2(1/480,1/270)),threshold:U(1.18)};
const bloomExtractMat=new T.ShaderMaterial({uniforms:bloomExtractU,vertexShader:quadVert,depthTest:false,fragmentShader:`varying vec2 uv0;uniform sampler2D src;uniform vec2 texel;uniform float threshold;
vec3 safeCol(vec3 c){return mix(vec3(0.),clamp(c,0.,12.),vec3(lessThan(abs(c),vec3(1e4))));}
vec3 karis(vec3 c){c=safeCol(c);return c/(1.+dot(c,vec3(.2126,.7152,.0722)));}
void main(){
 vec2 o=texel*.5;
 vec3 c0=texture2D(src,uv0+vec2(-o.x,-o.y)).rgb,c1=texture2D(src,uv0+vec2(o.x,-o.y)).rgb;
 vec3 c2=texture2D(src,uv0+vec2(-o.x,o.y)).rgb,c3=texture2D(src,uv0+vec2(o.x,o.y)).rgb;
 vec3 c=(karis(c0)+karis(c1)+karis(c2)+karis(c3))*.25;
 float luma=max(c.r,max(c.g,c.b));
 float knee=.35,soft=clamp(luma-threshold+knee,0.,2.*knee);
 soft=soft*soft/(4.*knee+.0001);
 float contrib=max(luma-threshold,soft)/max(luma,.0001);
 gl_FragColor=vec4(min(c*contrib,vec3(4.5)),1.);
}`});
const bloomBlurU={src:U(bloomRTa.texture),dir:U(new T.Vector2(1/480,0))};
const bloomBlurMat=new T.ShaderMaterial({uniforms:bloomBlurU,vertexShader:quadVert,depthTest:false,fragmentShader:`varying vec2 uv0;uniform sampler2D src;uniform vec2 dir;
void main(){
 vec3 sum=texture2D(src,uv0).rgb*.227027;
 sum+=(texture2D(src,uv0+dir*1.3846).rgb+texture2D(src,uv0-dir*1.3846).rgb)*.316216;
 sum+=(texture2D(src,uv0+dir*3.2308).rgb+texture2D(src,uv0-dir*3.2308).rgb)*.070270;
 gl_FragColor=vec4(sum,1.);
}`});
// Half-resolution crisp glass lens raindrop field (RG = refraction normal, B = crisp droplet edge mask).
const dropU={time:U(0),speed:U(26),rain:U(0),aspect:U(1.77)};
const lensDropMat=new T.ShaderMaterial({uniforms:dropU,vertexShader:quadVert,depthTest:false,fragmentShader:`varying vec2 uv0;uniform float time,speed,rain,aspect;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec3 runnerLayer(vec2 p,float t,vec2 grid){
 vec2 st=p*grid,id=floor(st),gv=fract(st)-.5;
 float n=h21(id);if(n<.52)return vec3(0.);
 t+=n*6.2831;
 float x=(h21(id+7.1)-.5)*.56;
 x+=sin(p.y*12.+n*9.)*.045;
 float y=-sin(t+sin(t+sin(t)*.5))*.36;
 vec2 rel=(gv-vec2(x,y))/grid;
 // Crisp oval teardrop lens body
 vec2 oval=vec2(rel.x*1.25,rel.y*.85);
 float r=length(oval),rad=.021+.010*fract(n*13.7);
 float bead=1.-smoothstep(rad*.68,rad,r);
 // Tiny crisp micro-beads left behind the sliding runner
 vec2 tgv=vec2(gv.x-x,fract((gv.y-t*.18)*7.)-.5)/grid;
 float tr=length(tgv),tBead=1.-smoothstep(.0035,.0062,tr);
 float behind=smoothstep(.0,.025,rel.y)*smoothstep(.34,y,gv.y);
 tBead*=behind*.85;
 vec2 norm=(oval/max(rad,.0001))*bead+(tgv/.0062)*tBead*.55;
 return vec3(norm,clamp(bead+tBead*.6,0.,1.));
}
vec3 beadLayer(vec2 p,float t,float scale){
 vec2 st=p*scale,id=floor(st),gv=fract(st)-.5;
 float n=h21(id);if(n<.64)return vec3(0.);
 vec2 c=(vec2(h21(id+19.3),h21(id+41.7))-.5)*.55;
 float life=fract(t*.09+n);
 float grow=smoothstep(0.,.08,life)*(1.-smoothstep(.78,1.,life));
 vec2 d=gv-c;float rad=(.09+.11*fract(n*7.3))*grow;
 float r=length(d);
 float m=1.-smoothstep(rad*.65,rad,r);
 return vec3((d/max(rad,.0001))*m*.75,m);
}
void main(){
 // Keep central road & rider crystal clear; cluster droplets naturally around outer lens border.
 vec2 centered=(uv0-.5)*vec2(aspect,1.);
 float rimZone=smoothstep(.26,.72,length((uv0-.5)*vec2(1.12,1.18)));
 float sp=.75+.016*speed;
 vec3 a=runnerLayer(centered+vec2(0.,time*.035*sp),time*.52*sp,vec2(6.5,2.8));
 vec3 b=beadLayer(centered,time*.7,16.);
 vec3 c=beadLayer(centered+vec2(1.7,2.9),time*.55,26.);
 vec2 slope=(a.xy*1.15+b.xy*.75+c.xy*.45)*(.12+.88*rimZone);
 float mask=clamp(max(a.z,max(b.z*.85,c.z*.65))*(.12+.88*rimZone),0.,1.);
 gl_FragColor=vec4(clamp(slope*.5+.5,0.,1.),mask,1.);
}`});
const cloudMat=new T.ShaderMaterial({uniforms:shared,vertexShader:quadVert,depthTest:false,fragmentShader:`varying vec2 uv0;uniform mat4 invP,worldM;uniform sampler2D depthTex;uniform vec3 origin,sunC,skyC,dir;uniform float clock,storm;
float h(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float noise3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+1.),f.x),f.y),f.z);}
void main(){
 vec4 eye=invP*vec4(uv0*2.-1.,texture2D(depthTex,uv0).r*2.-1.,1.);vec3 local=eye.xyz/eye.w;vec3 ray=normalize(mat3(worldM)*local);
 if(ray.y<.055){gl_FragColor=vec4(0);return;}
 float floorY=mix(111.,66.,storm),thickness=mix(44.,32.,storm);
 float start=(floorY-origin.y)/ray.y,stop=min(length(local),(floorY+thickness-origin.y)/ray.y);
 float stepL=max(0.,stop-start)/14.;
 float jitter=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
 float tr=1.,sunAlign=max(0.,dot(dir,ray));
 float silver=(pow(max(1e-4,sunAlign),5.)*.75+pow(max(1e-4,sunAlign),16.)*.55)*(1.-storm*.75);
 vec3 light=vec3(0.);
 for(int i=0;i<14;i++){
  vec3 p=origin+ray*(start+(float(i)+jitter)*stepL);
  vec3 w=(p+vec3(clock*.68,0.,clock*.24))*.026;
  float f=noise3(w)*.63+noise3(w*2.15)*.27+noise3(w*4.45)*.10;
  float hNorm=clamp((p.y-floorY)/thickness,0.,1.);
  float dens=max(0.,f-.63+storm*.29)*(.084+.148*storm)*sin(hNorm*3.14159);
  float t=exp(-dens*stepL);
  vec3 underTone=skyC*vec3(.64,.68,.78);
  vec3 crownTone=sunC*(1.07+.36*silver);
  vec3 cCol=mix(underTone,crownTone,clamp(.34+hNorm*.62+.18*sunAlign-storm*.28,0.,1.));
  light+=tr*(1.-t)*cCol;tr*=t;
  if(tr<.02)break;
 }
 gl_FragColor=vec4(light,1.-tr);
}`});
// Smooth mist emergence for world-space streaming landmark estates (castle & windmill village).
function applyEstateFade(model){
 const fade={value:1},variants=new Map(),winBase=material("#457077");
 model.userData.horizonFade=fade;
 const wrapMat=base=>{
  if(base.isShaderMaterial){if(base.uniforms?.estateCov)base.uniforms.estateCov=fade;return base;}
  if(variants.has(base))return variants.get(base);
  const mat=base.clone(),key=base.customProgramCacheKey();
  mat.onBeforeCompile=shader=>{
   base.onBeforeCompile.call(mat,shader);
   shader.uniforms.estateCov=fade;
   shader.fragmentShader='uniform float estateCov;\n'+shader.fragmentShader
    .replace('#include <alphatest_fragment>',`#include <alphatest_fragment>
     if(estateCov<.999){
      float ign=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
      if(smoothstep(0.,.45,estateCov)<ign)discard;
     }`)
    .replace('#include <fog_fragment>',`#include <fog_fragment>
     #ifdef USE_FOG
     if(estateCov<.999)gl_FragColor.rgb=mix(fogColor,gl_FragColor.rgb,smoothstep(.10,1.,estateCov));
     #endif`);
  };
  mat.customProgramCacheKey=()=>key+'-estate-horizon';
  if(base===winBase)estateWindowMats.push(mat);
  if(distantLeafMats.includes(base))distantLeafMats.push(mat);
  const bg=beaconGlowMats.find(e=>e[0]===base);if(bg)beaconGlowMats.push([mat,bg[1],bg[2]]);
  variants.set(base,mat);return mat;
 };
 model.traverse(mesh=>{
  if(!mesh.isMesh)return;
  mesh.material=Array.isArray(mesh.material)?mesh.material.map(wrapMat):wrapMat(mesh.material);
 });
}
applyEstateFade(castleEstate);applyEstateFade(millEstate);applyEstateFade(aqueductEstate);applyEstateFade(lighthouseEstate);
// Capture the castle cliff and stonework from the two sun angles; the baked shadow tracks castleEstate 1:1.
function captureValleyLight(){
 const stage=new T.Scene(),targets=[],projections=[],saved=[],variants=new Map();
 stage.add(castleEstate);
 try{
  castleEstate.traverse(mesh=>{
   if(!mesh.isMesh)return;
   const original=mesh.material,first=Array.isArray(original)?original[0]:original;
   const cutout=first.alphaTest>0?first.map:null,key=cutout||'solid';
   if(!variants.has(key))variants.set(key,new T.MeshDepthMaterial({side:T.DoubleSide,map:cutout,alphaTest:cutout?first.alphaTest:0}));
   saved.push([mesh,original]);mesh.material=variants.get(key);
  });
  const size=1024,focus=V(-21,18,-127);
  for(const direction of [V(-.77,.72,.51),V(-.48,.15,-.85)]){
   const eye=new T.OrthographicCamera(-154,154,127,-127,1,620);
   eye.position.copy(direction.normalize()).multiplyScalar(310).add(focus);eye.lookAt(focus);eye.updateMatrixWorld(true);
   const rt=new T.WebGLRenderTarget(size,size);rt.depthTexture=new T.DepthTexture(size,size,T.UnsignedIntType);
   R.setRenderTarget(rt);R.render(stage,eye);
   projections.push(new T.Matrix4().multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse));targets.push(rt);
  }
 }finally{
  R.setRenderTarget(null);scene.add(castleEstate);
  for(const [mesh,mat] of saved)mesh.material=mat;
  for(const mat of variants.values())mat.dispose();
 }
 return {targets,projections};
}
const valleyLight=captureValleyLight();
const lensU={dayDepth:U(valleyLight.targets[0].depthTexture),lateDepth:U(valleyLight.targets[1].depthTexture),dayLightMatrix:U(valleyLight.projections[0]),lateLightMatrix:U(valleyLight.projections[1]),landOffset:U(castleEstate.position),depthRange:U(new T.Vector2(cam.near,cam.far)),unproject:shared.invP,projMat:U(cam.projectionMatrix),eyeWorld:shared.worldM,lightingTime:grassClock,sunDirection:shared.dir,horizon:shared.skyC,chapterMix:mountainU.mChapter,
 duskLevel:skyUniforms.dusk,nightLevel:skyUniforms.night,stormLevel:skyUniforms.rainCover,base:U(sceneRT.texture),cloud:U(cloudRT.texture),depthTex:U(sceneRT.depthTexture),bloomTex:U(bloomRTa.texture),bloomTightTex:U(bloomRTc.texture),shaftTex:U(shaftRT.texture),dropTex:U(dropRT.texture),bloomStrength:U(.17),shaftColor:U(new T.Color('#ffb56b')),sunUv:shaftU.sunUv,flarePow:U(0),speedRush:U(0),chronoWarp:U(0),filmMode:U(0),bikePos:U(new T.Vector3()),basePixel:U(new T.Vector2(1/1280,1/720)),anchor:U(new T.Vector2(.5,.5)),aspect:U(1),curve:U(0),pixel:U(new T.Vector2())};
const resolve=new T.ShaderMaterial({uniforms:lensU,vertexShader:quadVert,depthTest:false,fragmentShader:`varying vec2 uv0;uniform sampler2D base,cloud,depthTex,bloomTex,bloomTightTex,shaftTex,dropTex;uniform vec2 anchor,pixel,basePixel,sunUv;uniform float aspect,curve,bloomStrength,flarePow,speedRush,chronoWarp,filmMode;
uniform vec2 depthRange;uniform mat4 unproject,projMat,eyeWorld;uniform vec3 sunDirection,horizon,shaftColor,chapterMix;
uniform float lightingTime,duskLevel,nightLevel,stormLevel;
// Linear camera depth preserves distant ridges where hardware depth values nearly coincide.
uniform sampler2D dayDepth,lateDepth;uniform mat4 dayLightMatrix,lateLightMatrix;uniform vec3 landOffset;
float ridgeShade(sampler2D depths,mat4 proj,vec3 local){
 vec3 q=(proj*vec4(local,1.)).xyz*.5+.5;
 vec2 extent=min(q.xy,1.-q.xy);
 if(min(extent.x,extent.y)<.003||q.z<=0.||q.z>=1.)return 0.;
 vec2 stepUv=1.4/vec2(textureSize(depths,0));
 float occlusion=0.;
 for(int i=0;i<4;i++){
  vec2 off=vec2(float(i%2)-.5,float(i/2)-.5)*stepUv;
  occlusion+=smoothstep(.0012,.0029,q.z-texture2D(depths,q.xy+off).r);
 }
 return occlusion*.25*smoothstep(.004,.05,min(extent.x,extent.y));
}
float linearDepth(float z){return depthRange.x*depthRange.y/mix(depthRange.y,depthRange.x,z);}
void main(){vec2 d=uv0-anchor,f=max(anchor,1.-anchor)*vec2(aspect,1.),v=d*vec2(aspect,1.);vec2 uv=anchor+d*(1.+curve*dot(v,v)/dot(f,f))/(1.+curve);float z=texture2D(depthTex,uv).r;
 float rainLens=smoothstep(.06,.88,stormLevel);
 vec3 dropData=rainLens>.001?texture2D(dropTex,uv0).rgb:vec3(.5,.5,0.);
 vec2 dropSlope=(dropData.xy-.5)*2.;
 float dropMask=dropData.z*rainLens;
 vec2 sampleUv=clamp(uv-dropSlope*.028*rainLens,vec2(.001),vec2(.999));
 vec3 b=texture2D(base,sampleUv).rgb;vec2 grid=uv/pixel-.5,fr=fract(grid);vec4 c=vec4(0.);float sum=0.,viewDepth=linearDepth(z);
 // Full-Range Ring-Free 5-tap Filmic CAS + Local Micro-Contrast Clarity for ultra-crisp 4K-grade surface definition!
 if(dropMask<.05){
  vec3 bn=texture2D(base,sampleUv+vec2(0.,basePixel.y)).rgb,bs=texture2D(base,sampleUv-vec2(0.,basePixel.y)).rgb;
  vec3 be=texture2D(base,sampleUv+vec2(basePixel.x,0.)).rgb,bw=texture2D(base,sampleUv-vec2(basePixel.x,0.)).rgb;
  vec3 mn=min(b,min(min(bn,bs),min(be,bw))),mx=max(b,max(max(bn,bs),max(be,bw)));
  vec3 amp=sqrt(clamp(min(mn,2.-mx)/max(mx,vec3(.0001)),0.,1.));
  float skyMask=z<.99998?1.:.30;
  float sharp=mix(.70,.62,smoothstep(60.,320.,viewDepth))*skyMask*(1.-dropMask);
  vec3 w=-amp*sharp*.32;
  vec3 casCol=max(vec3(0.),(b+(bn+bs+be+bw)*w)/(1.+4.*w));
  // Fuse local micro-contrast clarity directly with the 4 already-sampled cardinal taps (zero extra HDR texture fetches!)
  vec3 bAvg=(bn+bs+be+bw)*.25;
  vec3 clarity=clamp((casCol-bAvg)*(.20*skyMask),vec3(-.07),vec3(.09));
  b=clamp(casCol+clarity,mn*.86,mx*1.12);
 }
 // Dimensional Chrono-Warp Screen-Space Chromatic Aberration & Gravitational Ripple Pulse when crossing a Time-Rift Portal!
 if(chronoWarp>.005){
  vec2 wDir=sampleUv-.5;
  float wRad=length(wDir);
  float caShift=chronoWarp*wRad*.026;
  vec2 nDir=wRad>.001?wDir/wRad:vec2(1.,0.);
  float rCh=texture2D(base,clamp(sampleUv+nDir*caShift,vec2(.001),vec2(.999))).r;
  float bCh=texture2D(base,clamp(sampleUv-nDir*caShift,vec2(.001),vec2(.999))).b;
  b=mix(b,vec3(rCh,b.g,bCh),clamp(chronoWarp*1.25,0.,1.));
  // Luminous cyan-gold wormhole horizon ring flash around screen periphery during warp transit!
  float wRing=smoothstep(.24,.92,wRad)*chronoWarp;
  b+=mix(vec3(.24,.88,1.0),vec3(1.0,.76,.34),smoothstep(-.4,.4,wDir.y))*wRing*.38;
 }
 for(int i=0;i<4;i++){vec2 o=vec2(mod(float(i),2.),floor(float(i)/2.));vec2 p=(floor(grid)+o+.5)*pixel;float tapDepth=linearDepth(texture2D(depthTex,p).r);float weight=mix(1.-fr.x,fr.x,o.x)*mix(1.-fr.y,fr.y,o.y)*exp2(-38.*abs(tapDepth-viewDepth)/max(1.,min(tapDepth,viewDepth)));c+=texture2D(cloud,p)*weight;sum+=weight;}c/=max(sum,.00001);// Project slow cloud shadows across all opaque surfaces in one space. A local fill protects the rider.
 if(z<.99998){
  vec4 eye=unproject*vec4(uv*2.-1.,z*2.-1.,1.);vec3 view=eye.xyz/eye.w;
  // 12-direction dual-radius colored-bounce GTAO + 6-step Screen-Space Sun Contact Shadows (SSSS).
  vec3 surfaceNormal=cross(dFdx(view),dFdy(view));
  surfaceNormal*=inversesqrt(max(dot(surfaceNormal,surfaceNormal),1.e-18));
  float ignSeed=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  if(viewDepth<42. && dot(surfaceNormal,-view)>.04){
   float radius=clamp(.105*viewDepth,.12,.92);
   vec2 uvRadius=min(vec2(.036),.5*radius/(viewDepth*vec2(unproject[0][0],unproject[1][1])));
   float ang0=ignSeed*1.0472;
   float shadeContact=0.;
   vec3 ssgiBounce=vec3(0.);
   for(int j=0;j<6;j++){
    float ang=ang0+float(j)*1.047198;
    float rScale=(j%3==0)?1.:(j%3==1)?.60:.30;
    vec2 at=clamp(uv+vec2(cos(ang),sin(ang))*uvRadius*rScale,.001,.999);
    float tapZ=texture2D(depthTex,at).r;
    vec4 sampleEye=unproject*vec4(at*2.-1.,tapZ*2.-1.,1.);
    vec3 delta=sampleEye.xyz/sampleEye.w-view;
    float separation=length(delta);
    float occ=smoothstep(.11,.66,dot(surfaceNormal,delta)/max(separation,.0001))*(1.-smoothstep(radius*.52,radius*1.95,separation));
    shadeContact+=occ;
    if(occ>.035){ssgiBounce+=min(texture2D(base,at).rgb,vec3(1.65))*occ;}
   }
   float aoFade=1.-smoothstep(26.,42.,viewDepth);
   float ao=clamp(shadeContact*.104,0.,.46)*aoFade;
   vec3 bounceHint=mix(vec3(.68,.79,.87),vec3(.77,.71,.84),duskLevel);
   b=b*mix(vec3(1.),bounceHint,ao)+b*(ssgiBounce*.072)*aoFade*(1.-nightLevel*.72)*(1.-stormLevel*.45);
   // 4-step IGN-jittered Screen-Space Sun Contact Shadows (2x faster, zero visual loss!).
   float sunVis=(1.-nightLevel*.9)*(1.-stormLevel*.85)*(1.-smoothstep(18.,30.,viewDepth));
   if(sunVis>.03){
    vec3 sunView=normalize(sunDirection*mat3(eyeWorld));
    if(dot(surfaceNormal,sunView)>.08){
     float stepLen=clamp(viewDepth*.028,.044,.25),hit=0.;
     for(int s=0;s<4;s++){
      vec3 sp=view+sunView*(stepLen*(float(s)+.28+ignSeed*.72));
      vec4 clip=projMat*vec4(sp,1.);
      vec2 suv=clip.xy/clip.w*.5+.5;
      if(suv.x<.002||suv.x>.998||suv.y<.002||suv.y>.998)break;
      float sceneD=linearDepth(texture2D(depthTex,suv).r);
      float diff=(-sp.z)-sceneD;
      if(diff>.016&&diff<.48){hit=max(hit,1.-diff/.48);if(hit>.88)break;}
     }
     b*=mix(vec3(1.),vec3(.70,.78,.88),hit*sunVis*.42);
    }
   }
  }
  vec3 world=(eyeWorld*vec4(view,1.)).xyz;
  vec2 drift=world.xz*vec2(.047,.034)+vec2(lightingTime*.073,-lightingTime*.037);
  float lobes=sin(drift.x+.64*sin(drift.y*.85))+.76*cos(drift.y+drift.x*.32)+.31*sin(drift.x*2.-drift.y*.65);
  float shade=smoothstep(-.31,.80,lobes)*smoothstep(3.,15.,length(view))*(1.-.8*stormLevel)*(1.-nightLevel);
  b*=mix(vec3(1.02,1.015,1.),vec3(.74,.83,.92),shade);
  float terrainBand=smoothstep(26.,56.,-world.z)*(1.-smoothstep(250.,310.,-world.z));
  if(terrainBand>.0 && nightLevel<.99){
   vec3 local=world-landOffset;
   float valleyShadow=duskLevel<.999?ridgeShade(dayDepth,dayLightMatrix,local):0.;
   if(duskLevel>.001)valleyShadow=mix(valleyShadow,ridgeShade(lateDepth,lateLightMatrix,local),duskLevel);
   b*=mix(vec3(1.),vec3(.55,.66,.79),valleyShadow*terrainBand*(1.-nightLevel)*(1.-stormLevel*.82));
  }
  // Dual-Lobe Henyey-Greenstein Mie Forward Solar Scattering (wide horizon wash g=.60 + tight solar corona g=.90!)
  vec3 rayDirW=normalize(mat3(eyeWorld)*view);
  float towardSun=max(0.,dot(rayDirW,sunDirection));
  float g1=.60,g2=.90;
  float mieWide=(1.-g1*g1)/pow(max(1e-4,1.+g1*g1-2.*g1*towardSun),1.5);
  float mieTight=(1.-g2*g2)/pow(max(1e-4,1.+g2*g2-2.*g2*towardSun),1.5);
  float miePhase=mieWide*.68+mieTight*.065;
  float goldenWarm=duskLevel+chapterMix.y*.26*(1.-nightLevel)*(1.-stormLevel);
  if(goldenWarm>.005){
   float lumaPre=dot(b,vec3(.2126,.7152,.0722));
   float warmLit=smoothstep(.04,.38,lumaPre);
   b*=mix(vec3(1.),vec3(1.14,1.02,.88),clamp(goldenWarm,0.,1.)*warmLit*.46);
  }
  float rayDist=max(0.,length(view)-65.);
  float hFalloff=.092;
  float camH=max(0.,(eyeWorld[3].y)-2.2);
  float ry=rayDirW.y;
  float optDepth=abs(ry)<.0025?(rayDist*exp(-camH*hFalloff)):(exp(-camH*hFalloff)*(1.-exp(-rayDist*ry*hFalloff))/(ry*hFalloff));
  float fogDens=.00038+.00058*duskLevel+.00105*stormLevel+.00052*chapterMix.z*(1.-nightLevel*.5)+.00020*chapterMix.y;
  // Strictly low-hugging valley mist — leaves towering pagodas, bridges, highways & Alpine peaks 100% razor-clear!
  float lowValleyMask=1.-smoothstep(6.,24.,world.y);
  float haze=clamp(1.-exp(-max(0.,optDepth)*fogDens),0.,.36)*smoothstep(65.,165.,length(view))*(.22+.78*lowValleyMask);
  vec3 hazeBase=mix(horizon,mix(horizon,vec3(.74,.82,.86),.42),chapterMix.z*(1.-nightLevel*.7));
  hazeBase=mix(hazeBase,mix(horizon,vec3(.96,.62,.36),.48),clamp(duskLevel+chapterMix.y*.28*(1.-nightLevel)*(1.-stormLevel),0.,1.));
  vec3 mieScatter=mix(vec3(1.,.90,.72),vec3(1.,.58,.28),clamp(duskLevel+chapterMix.y*.45,0.,1.))*clamp(miePhase*.08,0.,.42)*(1.-stormLevel*.85)*(1.-nightLevel*.88);
  b=mix(b,hazeBase+mieScatter,haze);
  // Subtle near-camera golden scatter glow when looking into the dusk or Tsushima highland sun.
  b+=vec3(1.,.60,.28)*pow(max(1e-4,towardSun),5.)*smoothstep(10.,105.,viewDepth)*clamp(duskLevel+chapterMix.y*.36*(1.-nightLevel)*(1.-stormLevel),0.,1.)*.15;
  // Weather + 3-World Chapter-Aware Filmic Split Toning (Ch1 Ghibli crisp -> Ch2 Tsushima amber/indigo -> Ch3 Death Stranding Icelandic slate!)
  float luma=dot(b,vec3(.2126,.7152,.0722));
  float shadowZone=1.-smoothstep(.09,.62,luma);
  float dayLevel=clamp(1.-duskLevel-nightLevel-stormLevel,0.,1.);
  b=mix(b,b*vec3(.90,.96,1.06),dayLevel*shadowZone*.30);
  b=mix(b,b*vec3(1.06,1.02,.96),dayLevel*(1.-shadowZone)*.25);
  b=mix(b,b*vec3(.84,.88,1.12),chapterMix.y*shadowZone*.30*(1.-nightLevel));
  b=mix(b,b*vec3(.90,.96,1.00),chapterMix.z*.18*(1.-nightLevel));
  b=mix(b,vec3(luma),chapterMix.z*.14*(1.-nightLevel*.5));
  b=mix(b,b*vec3(.58,.75,1.02),nightLevel*shadowZone*.68);
  b=mix(b,b*vec3(.90,.84,1.09),duskLevel*shadowZone*.30);
  b=mix(b,b*vec3(.90,.97,1.05),stormLevel*.24);
 }
 vec3 bloomWide=texture2D(bloomTex,sampleUv).rgb;
 vec3 bloomTight=texture2D(bloomTightTex,sampleUv).rgb;
 // Subtle Kodak-film warm crimson-amber halation fringe on intense highlights (lanterns, sun & lighthouse).
 vec3 halation=bloomWide*vec3(1.18,.78,.48)*.18*(.55+.45*max(duskLevel,nightLevel));
 vec3 bloom=bloomWide*.70+bloomTight*.62+halation;
 // 4-tap tent filter softens quarter-res God Rays into velvety anamorphic cinema airlight.
 vec2 so=basePixel*3.5;
 float shaft=(texture2D(shaftTex,sampleUv+vec2(-so.x,-so.y)).r+texture2D(shaftTex,sampleUv+vec2(so.x,-so.y)).r+texture2D(shaftTex,sampleUv+vec2(-so.x,so.y)).r+texture2D(shaftTex,sampleUv+vec2(so.x,so.y)).r)*.25;
 vec3 outCol=b*(1.-c.a)+c.rgb+bloom*bloomStrength+shaftColor*shaft;
 // AAA Depth-Occluded Anamorphic Sun Lens Flare & Optical Ghost Rings (Death Stranding / Forza Horizon / Ghost of Tsushima cinema lighting!)
 if(flarePow>.01&&sunUv.x>-.18&&sunUv.x<1.18&&sunUv.y>-.15&&sunUv.y<1.15){
  vec2 sC=clamp(sunUv,vec2(.01),vec2(.99));
  float sVis=step(.99990,texture2D(depthTex,sC).r)+step(.99990,texture2D(depthTex,clamp(sC+vec2(.015,0.),0.,1.)).r)+step(.99990,texture2D(depthTex,clamp(sC-vec2(.015,0.),0.,1.)).r)+step(.99990,texture2D(depthTex,clamp(sC+vec2(0.,.02),0.,1.)).r)+step(.99990,texture2D(depthTex,clamp(sC-vec2(0.,.02),0.,1.)).r);
  sVis*=.20*smoothstep(-.18,.08,sunUv.x)*smoothstep(1.18,.92,sunUv.x)*smoothstep(-.15,.08,sunUv.y)*smoothstep(1.15,.92,sunUv.y);
  if(sVis>.01){
   vec2 fD=(uv0-sunUv)*vec2(aspect,1.);
   // Sleek horizontal anamorphic streak across sun center
   float streak=exp(-abs(fD.y)*28.)*exp(-abs(fD.x)*2.4);
   // Subtle opposite-axis optical ghost halos
   vec2 g1=(uv0-(vec2(1.)-sunUv)*.72-sunUv*.28)*vec2(aspect,1.);
   vec2 g2=(uv0-(vec2(1.)-sunUv)*1.12+sunUv*.12)*vec2(aspect,1.);
   float ring1=exp(-pow((length(g1)-.11)*24.,2.))*.26+exp(-length(g1)*16.)*.18;
   float ring2=exp(-length(g2)*22.)*.20;
   vec3 fCol=mix(vec3(1.,.90,.72),vec3(1.,.64,.30),clamp(duskLevel+chapterMix.y*.45,0.,1.));
   outCol+=(fCol*streak*.22+vec3(1.,.78,.48)*ring1*.24+vec3(.64,.86,1.)*ring2*.22)*sVis*flarePow;
  }
 }
 // Crisp optical refraction glass edge on lens raindrops (no milky fog).
 if(dropMask>.05){
  float rimMag=clamp(length(dropSlope),0.,1.);
  float topGlint=pow(max(1e-4,dot(normalize(dropSlope+vec2(.0001,.001)),vec2(-.45,.89))),5.);
  float bottomShade=pow(max(1e-4,dot(normalize(dropSlope+vec2(.0001,.001)),vec2(.45,-.89))),3.);
  outCol*=1.-bottomShade*rimMag*dropMask*.18;
  outCol+=mix(horizon,vec3(.92,.96,1.),.65)*topGlint*rimMag*dropMask*.36;
 }
 // Delicate filmic vibrance + subtle S-curve shadow-toe & highlight polish calibrated for AgX (Forza / Ghost of Tsushima clarity!)
 float outLuma=dot(outCol,vec3(.2126,.7152,.0722));
 float satBoost=1.+(.195-.055*chapterMix.z)*(1.-nightLevel*.62-stormLevel*.50);
 outCol=max(vec3(0.),mix(vec3(outLuma),outCol,satBoost));
 // Subtle 3-World Cinema Color Grading (Ch1 Ghibli sunlit warmth / Ch2 Tsushima amber-crimson / Ch3 Death Stranding Icelandic cyan-slate)
 outCol*=mix(vec3(1.),vec3(1.03,1.015,.97),chapterMix.x*(1.-nightLevel*.75)*(1.-stormLevel*.65));
 outCol*=mix(vec3(1.),vec3(1.05,.965,.91),chapterMix.y*(1.-nightLevel*.7));
 outCol*=mix(vec3(1.),vec3(.91,.98,1.06),chapterMix.z*(1.-nightLevel*.5));
 float toeLift=smoothstep(0.,.15,outLuma);
 outCol*=mix(.93,1.04,toeLift);
 // Crisp high-speed peripheral rush wind-streaks when throttling/sprinting > 140 km/h (keeps center crystal clear!)
 if(speedRush>.01){
  vec2 spP=(uv0-.5)*vec2(aspect,1.);
  float spR=length(spP),spAng=atan(spP.y,spP.x);
  float rayN=sin(spAng*42.+floor(lightingTime*28.)*.7)*sin(spAng*19.-floor(lightingTime*19.)*1.1);
  float rushMask=smoothstep(.48,.96,spR)*smoothstep(.58,.96,rayN)*speedRush;
  outCol+=mix(vec3(.92,.96,1.),vec3(1.,.86,.62),duskLevel+chapterMix.y*.45)*rushMask*.22;
 }
 // Restrained cinematic edge vignette + optional Vintage Kodak / Kurosawa Monochrome Cinema Filter + IGN anti-banding dither.
 vec2 vp=(uv0-.5)*vec2(aspect*.58,1.);
 float vig=1.-smoothstep(.42,1.12,length(vp))*(.09+.06*nightLevel+.04*duskLevel+(filmMode>.5?.10:0.));
 float ignD=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
 outCol=max(vec3(0.),outCol*vig);
 if(filmMode>1.5){
  // Ghost of Tsushima Kurosawa Ink-Wash Monochrome Cinema Mode (high-contrast silver-halide + subtle film grain)
  float bw=dot(outCol,vec3(.28,.60,.12));
  bw=pow(clamp(bw*1.12,0.,1.),1.14);
  float grain=(fract(sin(dot(uv0*vec2(480.,270.)+floor(lightingTime*24.),vec2(12.9898,78.233)))*43758.5453)-.5)*.045;
  outCol=vec3(clamp(bw+grain,0.,1.))*vec3(1.01,.99,.95);
 }else if(filmMode>.5){
  // Warm 35mm Kodak Portra / Alpine Cinema Film Emulation
  float fl=dot(outCol,vec3(.2126,.7152,.0722));
  outCol=mix(vec3(fl),outCol,.92)*vec3(1.04,1.00,.93)+vec3(.018,.010,.004)*(1.-smoothstep(0.,.4,fl));
 }
 outCol=max(vec3(0.),outCol+ignD*(1./255.));
 gl_FragColor=vec4(outCol,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});
// At zero width use an undistorted cloud composite. Both paths share the same depth, antialiasing and color conversion.
const plainCloud=resolve.clone();plainCloud.uniforms=lensU;
plainCloud.fragmentShader=resolve.fragmentShader.replace(/vec2 d=uv0-anchor[\s\S]*?float z=/,"vec2 uv=uv0;float z=");
const screen=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1),quad=new T.Mesh(new T.PlaneGeometry(2,2),cloudMat);screen.add(quad);
function resizeEffects(view){
 const bw=Math.max(2,Math.ceil(view.x/4)),bh=Math.max(2,Math.ceil(view.y/4));
 const hw=Math.max(2,Math.ceil(view.x/2)),hh=Math.max(2,Math.ceil(view.y/2));
 bloomRTa.setSize(bw,bh);bloomRTb.setSize(bw,bh);shaftRT.setSize(bw,bh);
 bloomRTc.setSize(hw,hh);bloomRTd.setSize(hw,hh);
 bloomExtractU.texel.value.set(1/hw,1/hh);
 lensU.basePixel.value.set(1/Math.max(1,view.x),1/Math.max(1,view.y));
 dropRT.setSize(hw,hh);
 dropU.aspect.value=cam.aspect;shaftU.aspect.value=cam.aspect;
}
let lastShaftOn=true;
function renderPost(width){
 rimPhase.value.set(weather.dusk,weather.night,weather.rain);
 R.setRenderTarget(sceneRT);R.render(scene,cam);
 quad.material=cloudMat;R.setRenderTarget(cloudRT);R.render(screen,ortho);
 // Project sun direction into screen UV for volumetric crepuscular rays (strongest in golden hour & sunlit forward views).
 cam.getWorldDirection(camFwdTmp);
 const sunDot=camFwdTmp.dot(weather.dir);
 const forwardVis=T.MathUtils.smoothstep(sunDot,-.12,.52);
 sunProjTmp.copy(weather.dir).multiplyScalar(500).add(cam.position).project(cam);
 shaftU.sunUv.value.set(sunProjTmp.x*.5+.5,sunProjTmp.y*.5+.5);
 const ch=mountainU.mChapter.value;
 const rayPow=(weather.dusk*.76+(1.-weather.dusk-weather.night-weather.rain)*(.34+ch.y*.22+ch.z*.10)+weather.night*.16)*(1.-weather.rain*.78)*forwardVis;
 shaftU.strength.value=Math.max(0,rayPow);
 lensU.flarePow.value=Math.max(0,(weather.dusk*.92+(1.-weather.dusk-weather.night-weather.rain)*.42)*(1.-weather.rain*.92)*(1.-weather.night*.90)*forwardVis);
 lensU.speedRush.value=clamp((state.speed-39)/19,0,1);
 lensU.shaftColor.value.setHex(0xfff1d4).lerp(shaftDuskCol,clamp(weather.dusk*.88+ch.y*.32*(1.-weather.night),0.,1.)).lerp(dayFill,ch.z*.42*(1.-weather.dusk)*(1.-weather.night)).lerp(shaftNightCol,weather.night*.9);
 if(shaftU.strength.value>=.004||lastShaftOn){
  quad.material=godRayMat;R.setRenderTarget(shaftRT);R.render(screen,ortho);
  lastShaftOn=shaftU.strength.value>=.004;
 }
 // Dual-scale optical bloom pyramid: 1/2-res tight inner glow (bloomRTc) + 1/4-res wide cinema halo (bloomRTa).
 bloomExtractU.src.value=sceneRT.texture;
 quad.material=bloomExtractMat;R.setRenderTarget(bloomRTc);R.render(screen,ortho);
 bloomBlurU.src.value=bloomRTc.texture;bloomBlurU.dir.value.set(1/bloomRTc.width*1.1,0);
 quad.material=bloomBlurMat;R.setRenderTarget(bloomRTd);R.render(screen,ortho);
 bloomBlurU.src.value=bloomRTd.texture;bloomBlurU.dir.value.set(0,1/bloomRTc.height*1.1);
 R.setRenderTarget(bloomRTc);R.render(screen,ortho);
 bloomBlurU.src.value=bloomRTc.texture;bloomBlurU.dir.value.set(1/bloomRTa.width*1.25,0);
 R.setRenderTarget(bloomRTb);R.render(screen,ortho);
 bloomBlurU.src.value=bloomRTb.texture;bloomBlurU.dir.value.set(0,1/bloomRTa.height*1.25);
 R.setRenderTarget(bloomRTa);R.render(screen,ortho);
 if(weather.rain>.04){quad.material=lensDropMat;R.setRenderTarget(dropRT);R.render(screen,ortho);}
 R.setRenderTarget(null);quad.material=width===0?plainCloud:resolve;R.render(screen,ortho);
}


// Rain collects in broken wheel ruts. Both the gloss and sky reflection follow the road surface.
// Upgraded with Poly Haven CC0 gravel_road photogrammetry micro-normal (Dual-Scale Whiteout blend) & physical roughness!
strip.children[0].material.onBeforeCompile=shader=>{
 shader.uniforms.gravelPigment={value:trailEarth};shader.uniforms.roadNorMap={value:roadNor};shader.uniforms.roadRoughMap={value:roadRough};shader.uniforms.roadRain=buildingRain;shader.uniforms.rippleClock=grassClock;shader.uniforms.fallingRain=shared.storm;shader.uniforms.wetSky=shared.skyC;shader.uniforms.roadStart=meadowOrigin;shader.uniforms.bikePos=lensU.bikePos;shader.uniforms.nightPhase=skyUniforms.night;shader.uniforms.chapterMix=mountainU.mChapter;
 shader.vertexShader='varying float trailStation;varying vec3 roadWorldPos;uniform float roadStart;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n trailStation=roadStart-position.z;roadWorldPos=(modelMatrix*vec4(position,1.)).xyz;');
 shader.fragmentShader='varying float trailStation;varying vec3 roadWorldPos;uniform sampler2D gravelPigment,roadNorMap,roadRoughMap;uniform float roadRain,rippleClock,fallingRain,nightPhase;uniform vec3 wetSky,bikePos,chapterMix;\n'+shader.fragmentShader
 .replace('#include <color_fragment>', `#include <color_fragment>
 float u=vMapUv.x, z=trailStation;
 float bend=.022*sin(z*.81)+.011*sin(z*2.4+u*12.);
 float wheel=abs(abs(u-.5+bend)-.246);
 vec2 tile=vec2(u*2.6,z*.34);
 vec2 rotTile=vec2(tile.x*.82-tile.y*.57,tile.x*.57+tile.y*.82);
 vec3 grit=texture2D(gravelPigment,tile).rgb;
 vec3 gravel=texture2D(gravelPigment,rotTile*.62+vec2(.37,.51)).rgb;
 float pebble=fract(sin(dot(floor(vec2(u*84.,z*14.)),vec2(127.1,311.7)))*43758.5453);
 float offRut=smoothstep(.028,.14,wheel);
 diffuseColor.rgb=mix(diffuseColor.rgb,mix(grit,gravel,.42)*vec3(1.12,1.18,1.25),.54+.22*offRut);
 diffuseColor.rgb*=.95+.075*sin(2.4*u+.11*z+sin(z*.21))+.068*(1.-offRut)+.055*(pebble-.5);
 float edge=min(u,1.-u),chip=dot(mix(grit,gravel,.35),vec3(.25,.56,.19));
 float margin=.065+.024*sin(z*1.21+u*3.)+.018*sin(z*2.83)+.022*cos(z*.43);
 float cover=(1.-smoothstep(.012,margin+.11,edge))*(.56+.44*smoothstep(.06,.45,chip));
 float grassCreep=(1.-smoothstep(.005,margin+.045,edge))*smoothstep(.22,.58,chip+.18*sin(z*1.7+u*9.));
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.33,.19)*(.80+chip*.85),cover*.85);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.45,.23)*(.85+chip*.65),grassCreep*.62);
 if(edge<margin*.45&&chip<.22+.12*sin(z*4.8+u*17.))discard;
 float pool=(1.-smoothstep(.018,.11,wheel))*smoothstep(-.28,.46,sin(z*.54+u*4.)+.54*sin(z*.93-u*8.))*roadRain;
 // Hard-packed wheel paths and intermittent sprigs on the unworn centre ridge.
 float scuff=1.-smoothstep(.030,.090,wheel);
 float tussock=(1.-smoothstep(.010,.106,abs(u-.50+bend*.6)))*smoothstep(-.18,.63,sin(z*.30)+.51*cos(.78*z+.4));
 float sprouts=tussock*smoothstep(.18,.42,chip);
 diffuseColor.rgb*=mix(vec3(.98,.99,.97),vec3(1.18,1.14,1.07),scuff);
 diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.62,.90,.52),sprouts*.76);
 // Three-World Dynamic Road Surface Skinning: Ch1 golden alpine dirt -> Ch2 deep temple slate with lush crimson maple carpet -> Ch3 mirror-wet Icelandic obsidian highway with luminous cyan Bridges guide-stripes!
 if(chapterMix.y>.01){
  vec2 flagUV=vec2(u*5.4,z*.62);flagUV.x+=.5*mod(floor(flagUV.y),2.);
  vec2 fg=fract(flagUV),fe=min(fg,1.-fg);
  float fJoint=1.-smoothstep(.025,.085,min(fe.x,fe.y));
  float centerBand=smoothstep(.06,.26,edge);
  vec2 mpUv=vec2(u*20.,z*3.2);vec2 mpId=floor(mpUv),mpF=fract(mpUv)-.5;
  float mpRnd=fract(sin(dot(mpId,vec2(127.1,311.7)))*43758.5453);
  float mapleDot=step(.64,mpRnd)*(1.-smoothstep(.10,.30,length(mpF+(vec2(fract(mpRnd*13.7),fract(mpRnd*29.3))-.5)*.38)))*(1.-smoothstep(.04,.38,edge));
  vec3 ch2Slate=vec3(.42,.38,.36)*(.84+.28*chip);
  ch2Slate=mix(ch2Slate,vec3(.24,.28,.16),fJoint*centerBand*.65);
  ch2Slate=mix(ch2Slate,mix(vec3(.88,.18,.10),vec3(.98,.52,.12),fract(mpRnd*7.3)),mapleDot*.88);
  diffuseColor.rgb=mix(diffuseColor.rgb,ch2Slate,chapterMix.y*.92);
 }
 if(chapterMix.z>.01){
  float basaltGrain=dot(mix(grit,gravel,.48),vec3(.28,.54,.18));
  float mineral=sin(u*185.+z*29.)*cos(z*37.-u*113.)*.075;
  float edgeLine=smoothstep(.085,.108,edge)*(1.-smoothstep(.116,.138,edge))*step(.28,fract(z*.18));
  float centerDash=(1.-smoothstep(.008,.020,abs(u-.5)))*step(.45,fract(z*.12));
  float wetPoolBasalt=smoothstep(.12,.70,sin(z*.38+u*5.2)*cos(z*.61-u*3.7))*roadRain;
  vec3 ch3Basalt=vec3(.13,.16,.20)*(.65+.68*basaltGrain+mineral)*mix(vec3(1.),vec3(1.32,1.36,1.42),scuff*.80);
  ch3Basalt=mix(ch3Basalt,vec3(.24,.92,1.0),clamp(edgeLine*.85+centerDash*.45,0.,1.));
  ch3Basalt*=1.-wetPoolBasalt*.28;
  diffuseColor.rgb=mix(diffuseColor.rgb,ch3Basalt,chapterMix.z*.95);
 }
 // Subtle scattered roadside clover & petal flecks tucked along the grassy margin
 float vergePetal=step(.92,pebble)*(1.-smoothstep(.02,.18,edge))*(1.-chapterMix.z);
 diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.92,.88,.58),vec3(.94,.42,.24),chapterMix.y),vergePetal*.52);
 // Animated Komorebi (木漏れ日 — Ghost of Tsushima / RDR2 dappled sunlight & leaf-shadow pools swaying across the road!)
 float komoVis=(1.-roadRain*.88)*(1.-nightPhase*.94)*(1.-chapterMix.z*.75);
 if(komoVis>.02){
  vec2 kp=vec2(u*6.8+sin(rippleClock*.32+z*.09)*.18,z*.26+cos(rippleClock*.26+u*3.)*.14);
  float k1=sin(kp.x*1.15+sin(kp.y*1.35)*.9)*cos(kp.y*.95-sin(kp.x*.85)*.8);
  float k2=sin(kp.x*2.9-kp.y*2.4+rippleClock*.45)*cos(kp.y*2.7+kp.x*2.1-rippleClock*.32);
  float canopyPool=smoothstep(-.18,.58,k1*.65+k2*.35);
  float vergeBias=.42+.58*(1.-smoothstep(.04,.44,edge));
  float penumbra=exp(-pow((canopyPool-.52)*4.2,2.))*vergeBias;
  vec3 komoShade=mix(vec3(.82,.86,.92),vec3(1.07,1.04,.94),canopyPool);
  diffuseColor.rgb*=mix(vec3(1.),komoShade,vergeBias*komoVis*.55);
  diffuseColor.rgb+=mix(vec3(.11,.085,.035),vec3(.14,.07,.025),chapterMix.y)*penumbra*komoVis*.55;
 }
 diffuseColor.rgb*=(1.-.25*roadRain-.25*pool)*mix(vec3(1.),vec3(.76,.90,1.03),roadRain);`)
 .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 // Dual-octave overlapping concentric raindrop ripples in wet ruts + crisp wheel-rut slope normal.
 vec2 rainCell=vec2(u*7.,z)*2.4,cell=floor(rainCell),local=fract(rainCell)-.5;
 float seed=fract(sin(dot(cell,vec2(127.1,311.7)))*43758.5453);
 vec2 centre=.26*vec2(sin(seed*52.),cos(seed*71.));
 float rippleAge=fract(rippleClock*(1.18+.65*seed)+seed),rad=length(local-centre);
 float waveA=sin(73.*(rad-rippleAge*.53))*exp(-65.*pow(rad-rippleAge*.53,2.))*pow(max(1e-4,1.-rippleAge),2.);
 vec2 rainCell2=vec2(u*7.,z)*4.1+vec2(3.7,1.9),cell2=floor(rainCell2),local2=fract(rainCell2)-.5;
 float seed2=fract(sin(dot(cell2,vec2(269.5,183.3)))*43758.5453);
 vec2 centre2=.24*vec2(cos(seed2*61.),sin(seed2*47.));
 float rippleAge2=fract(rippleClock*(1.65+.82*seed2)+seed2),rad2=length(local2-centre2);
 float waveB=sin(86.*(rad2-rippleAge2*.48))*exp(-80.*pow(rad2-rippleAge2*.48,2.))*pow(max(1e-4,1.-rippleAge2),2.);
 float wave=waveA+waveB*.65;
 float rippleHeight=wave*.0028*pool*fallingRain;
 // Subtle non-periodic fine earth grit + crisp wheel-rut slope normal (zero washboard striping under sunset grazing light).
 float microGravel=(sin(u*137.+z*19.)*cos(z*23.-u*73.)*.0008+sin(u*241.-z*37.)*.0005);
 float soilHeight=(-.048*scuff+.019*tussock+(.026-.015*scuff)*chip+microGravel)*(1.-.89*pool)+rippleHeight;
 vec3 vx=dFdx(-vViewPosition),vy=dFdy(-vViewPosition);
 vec3 bx=cross(vy,normal),by=cross(normal,vx);
 float det=dot(vx,bx);
 vec3 slopeNormal=normal-sign(det)*(bx*dFdx(soilHeight)+by*dFdy(soilHeight))/max(abs(det),.0000001);
 // Dual-Scale Photogrammetry Micro-Normal (Poly Haven CC0 gravel_road) with distance anti-aliasing!
 float nearFade=1.-smoothstep(16.,64.,length(vViewPosition));
 vec3 rnA=texture2D(roadNorMap,vec2(u*2.6,z*.38)).xyz*2.-1.;
 vec3 rnB=texture2D(roadNorMap,vec2(u*5.4+z*.18,z*.82-u*.22)).xyz*2.-1.;
 vec3 rnMix=normalize(vec3(rnA.xy*.88+rnB.xy*.48,rnA.z));
 vec3 viewTanX=normalize(bx+vec3(1e-6)),viewTanY=normalize(by+vec3(1e-6));
 vec3 photoN=normalize(slopeNormal+(viewTanX*rnMix.x+viewTanY*rnMix.y)*(.62*(1.-.85*pool)*nearFade));
 normal=normalize(mix(normal,photoN,nearFade));`)
 .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
 float rPhoto=texture2D(roadRoughMap,vec2(u*2.6,z*.38)).r;
 float dryR=mix(.64,.96,rPhoto)*mix(1.,.86,scuff*.55);
 roughnessFactor=mix(dryR,.07,pool);`)
 .replace('#include <opaque_fragment>', `float grazing=pow(1.-abs(dot(normalize(normal),normalize(vViewPosition))),3.);
 vec3 reflectedRay=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
 float skyBand=smoothstep(-.10,.45,reflectedRay.y);
 float cloudBreak=.78+.42*smoothstep(-.45,.65,sin(reflectedRay.x*3.4+z*.06)*cos(reflectedRay.z*2.3-u*4.));
 vec3 reflectedSky=wetSky*mix(.44,.98,skyBand)*cloudBreak;
 reflectedSky*=.95+.055*wave*fallingRain;
 // Wet-road taillight and headlamp streaks across nearby puddles.
 vec2 relBike=roadWorldPos.xz-bikePos.xz;
 float tailStreak=exp(-relBike.x*relBike.x*3.4)*smoothstep(0.6,1.5,relBike.y)*exp(-max(0.,relBike.y-1.5)*.38);
 float headStreak=exp(-relBike.x*relBike.x*.42)*smoothstep(-.8,-3.5,relBike.y)*exp(-max(0.,-relBike.y-3.5)*.14);
 vec3 bikeReflect=vec3(.95,.22,.10)*tailStreak*(.12+.48*max(fallingRain,nightPhase))+vec3(1.10,.86,.55)*headStreak*(.18+.82*nightPhase);
 outgoingLight=mix(outgoingLight,reflectedSky,pool*grazing*.80)+bikeReflect*pool*(.50+.55*grazing);
 #include <opaque_fragment>`);
};

// Zero-dependency procedural Web Audio alpine soundscape (Cinema Spatial Edition):
// 1) Mechanical 4-gear vintage single-cylinder thumper + gear-shift click + exhaust decel burble + brake whisper
// 2) Speed-reactive stereo mountain wind, cornering gravel scrub, wet-road tire splash & rain-muffled stone-bridge arch resonance
// 3) 2.2s procedural stereo Alpine Valley Convolution Reverb bus (ConvolverNode) + StereoPanner spatial positioning
// 4) 3-Chapter spatial acoustics: Ch1 windmill whoosh & cowbells, Ch2 aqueduct stream & campanile bell, Ch3 glacial lake & foghorn + chapter welcome chords
// 5) Plucked acoustic harp/celesta stamp combo arpeggios, start chime, scenic-camera chime & BotW-style ambient breeze motifs.
const sound=(()=>{
 let ctx=null,ready=false,muted=false,active=false;
 let master,comp,reverb,reverbSend,reverbReturn;
 let engMain,engSub,engHarm,engLfo,engLfoGain,engFilter,engGain,spoolOsc,spoolGain;
 let windFilter,windGain,windPan,gravelFilter,gravelGain,gravelPan,vergeFilter,vergeGain;
 let splashFilter,splashGain,brakeFilter,brakeGain;
 let rainFilter,rainGain,bridgeFilter,bridgeGain,waterFilter,waterGain,waterPan;
 let cricketA,cricketB,cricketLfo,cricketLfoG,cricketGain;
 let nextBirdAt=3.5,nextThunderAt=12,nextBurbleAt=0,nextPebbleAt=0,nextMotifAt=16,nextCowbellAt=11,nextWhooshAt=0;
 let lastDepotId=-1,lastAbbeyLap=-1,lastLightLap=-1,lastGear=2,shiftDip=0,lastChapter=-1;
 const penta=[523.25,587.33,659.25,783.99,880.00,1046.50,1174.66,1318.51];
 const dayMotifs=[[523.25,659.25,783.99,1046.5],[587.33,783.99,880.00,1174.66],[659.25,783.99,987.77,1318.51]];
 const duskMotifs=[[440.00,523.25,659.25,783.99],[392.00,493.88,587.33,783.99]];
 const nightMotifs=[[329.63,493.88,587.33,739.99],[293.66,440.00,523.25,659.25]];
 const chapterChords=[[523.25,659.25,783.99],[440.00,587.33,880.00],[392.00,493.88,739.99]];
 let sharedNoise=null;

 function makeNoiseBuffer(ac,seconds=3.4){
  const len=Math.floor(ac.sampleRate*seconds),buf=ac.createBuffer(2,len,ac.sampleRate);
  for(let ch=0;ch<2;ch++){
   const data=buf.getChannelData(ch);
   let b0=0,b1=0,b2=0,b3=0,b4=0,b5=0,b6=0;
   for(let i=0;i<len;i++){
    const w=Math.random()*2-1;
    b0=.99886*b0+w*.0555179;b1=.99332*b1+w*.0750759;b2=.96900*b2+w*.1538520;
    b3=.86650*b3+w*.3104856;b4=.55000*b4+w*.5329522;b5=-.7616*b5-w*.0168980;
    data[i]=(b0+b1+b2+b3+b4+b5+b6+w*.5362)*.052;
    b6=w*.115926;
   }
  }
  return buf;
 }

 // Procedural 2.2-second wide stereo Alpine Valley Reverb Impulse Response (early mountain reflections + silky tail)
 function makeValleyIR(ac,seconds=2.2){
  const len=Math.floor(ac.sampleRate*seconds),buf=ac.createBuffer(2,len,ac.sampleRate);
  for(let ch=0;ch<2;ch++){
   const d=buf.getChannelData(ch);
   let lp=0;
   for(let i=0;i<len;i++){
    const t=i/len;
    const decay=Math.pow(1-t,2.85)*Math.exp(-t*1.6);
    const early=(i>Math.floor(ac.sampleRate*(.055+ch*.018))&&i<Math.floor(ac.sampleRate*(.18+ch*.025)))?1.45:1.;
    const n=(Math.random()*2-1)*decay*early;
    lp=lp*.76+n*.24; // Warm low-pass air absorption over mountain distance
    d[i]=lp*.58;
   }
  }
  return buf;
 }

 function makePanner(val=0){
  if(!ctx||!ctx.createStereoPanner)return null;
  const p=ctx.createStereoPanner();p.pan.value=val;return p;
 }

 function init(){
  if(ready)return true;
  const AC=window.AudioContext||window.webkitAudioContext;
  if(!AC)return false;
  try{
   ctx=new AC();
   master=ctx.createGain();master.gain.value=0;
   comp=ctx.createDynamicsCompressor();
   comp.threshold.value=-11;comp.knee.value=16;comp.ratio.value=5.5;comp.attack.value=.005;comp.release.value=.16;
   master.connect(comp);comp.connect(ctx.destination);

   // Wide Alpine Valley Convolution Reverb Bus (for bells, foghorns, wind chimes, harp & distant birds!)
   reverbSend=ctx.createGain();reverbSend.gain.value=1.;
   reverb=ctx.createConvolver();reverb.buffer=makeValleyIR(ctx,2.2);
   reverbReturn=ctx.createGain();reverbReturn.gain.value=.52;
   reverbSend.connect(reverb);reverb.connect(reverbReturn);reverbReturn.connect(master);

   // 1) Vintage single-cylinder thumper motorcycle engine
   engFilter=ctx.createBiquadFilter();engFilter.type='lowpass';engFilter.frequency.value=320;engFilter.Q.value=2.4;
   engGain=ctx.createGain();engGain.gain.value=.14;
   engMain=ctx.createOscillator();engMain.type='sawtooth';engMain.frequency.value=56;
   engSub=ctx.createOscillator();engSub.type='triangle';engSub.frequency.value=28;
   engHarm=ctx.createOscillator();engHarm.type='triangle';engHarm.frequency.value=84;
   const mainMix=ctx.createGain();mainMix.gain.value=.46;
   const subMix=ctx.createGain();subMix.gain.value=.64;
   const harmMix=ctx.createGain();harmMix.gain.value=.22;
   engMain.connect(mainMix);engSub.connect(subMix);engHarm.connect(harmMix);
   mainMix.connect(engFilter);subMix.connect(engFilter);harmMix.connect(engFilter);
   engFilter.connect(engGain);engGain.connect(master);
   engLfo=ctx.createOscillator();engLfo.type='sine';engLfo.frequency.value=14;
   engLfoGain=ctx.createGain();engLfoGain.gain.value=.026;
   engLfo.connect(engLfoGain);engLfoGain.connect(engGain.gain);
   engMain.start();engSub.start();engHarm.start();engLfo.start();
   // Subtle rising turbocharger spool-up whistle during drift charging & boost!
   spoolOsc=ctx.createOscillator();spoolOsc.type='sine';spoolOsc.frequency.value=480;
   spoolGain=ctx.createGain();spoolGain.gain.value=0;
   spoolOsc.connect(spoolGain);spoolGain.connect(master);spoolOsc.start();

   // Shared looping stereo pink noise for wind, gravel, verge, wet splash, brake whisper, rain, bridge arch & stream/lake
   sharedNoise=makeNoiseBuffer(ctx,3.4);
   function noiseLoop(type,freq,q,gainVal,withPan=false){
    const src=ctx.createBufferSource();src.buffer=sharedNoise;src.loop=true;
    const flt=ctx.createBiquadFilter();flt.type=type;flt.frequency.value=freq;flt.Q.value=q;
    const g=ctx.createGain();g.gain.value=gainVal;
    const pan=withPan?makePanner(0):null;
    src.connect(flt);flt.connect(g);
    if(pan){g.connect(pan);pan.connect(master);}else g.connect(master);
    src.start(0,Math.random()*2.6);
    return [flt,g,pan];
   }
   [windFilter,windGain,windPan]=noiseLoop('bandpass',420,1.4,.06,true);
   [gravelFilter,gravelGain,gravelPan]=noiseLoop('bandpass',1350,.95,.035,true);
   [vergeFilter,vergeGain]=noiseLoop('lowpass',360,1.1,0);
   [splashFilter,splashGain]=noiseLoop('bandpass',2600,.8,0);
   [brakeFilter,brakeGain]=noiseLoop('bandpass',3600,3.2,0);
   [rainFilter,rainGain]=noiseLoop('bandpass',2150,.65,0);
   [bridgeFilter,bridgeGain]=noiseLoop('bandpass',185,2.8,0);
   [waterFilter,waterGain,waterPan]=noiseLoop('bandpass',920,1.1,0,true);

   // Gentle summer night meadow crickets
   cricketA=ctx.createOscillator();cricketA.type='sine';cricketA.frequency.value=4180;
   cricketB=ctx.createOscillator();cricketB.type='sine';cricketB.frequency.value=4248;
   const cAmp=ctx.createGain();cAmp.gain.value=0;
   cricketGain=ctx.createGain();cricketGain.gain.value=0;
   cricketLfo=ctx.createOscillator();cricketLfo.type='sine';cricketLfo.frequency.value=13.5;
   cricketLfoG=ctx.createGain();cricketLfoG.gain.value=.5;
   cricketLfo.connect(cricketLfoG);cricketLfoG.connect(cAmp.gain);
   cricketA.connect(cAmp);cricketB.connect(cAmp);cAmp.connect(cricketGain);cricketGain.connect(master);
   cricketA.start();cricketB.start();cricketLfo.start();

   ready=true;return true;
  }catch{return false;}
 }

 function tone(freq,dur,vol,type='sine',slideTo=0,delay=0,attack=.014,pan=0,wet=0){
  if(!ready||muted||!active||!ctx)return;
  const t0=ctx.currentTime+delay;
  const osc=ctx.createOscillator(),g=ctx.createGain();
  osc.type=type;osc.frequency.setValueAtTime(freq,t0);
  if(slideTo>0)osc.frequency.exponentialRampToValueAtTime(slideTo,t0+dur);
  g.gain.setValueAtTime(.0001,t0);
  g.gain.exponentialRampToValueAtTime(vol,t0+attack);
  g.gain.exponentialRampToValueAtTime(.0001,t0+dur);
  osc.connect(g);
  const pNode=pan!==0?makePanner(clamp(pan,-.9,.9)):null;
  if(pNode){g.connect(pNode);pNode.connect(master);}else g.connect(master);
  let wg=null;
  if(wet>0&&reverbSend){
   wg=ctx.createGain();wg.gain.value=wet;
   (pNode||g).connect(wg);wg.connect(reverbSend);
  }
  osc.onended=()=>{try{osc.disconnect();g.disconnect();if(pNode)pNode.disconnect();if(wg)wg.disconnect();}catch{}};
  osc.start(t0);osc.stop(t0+dur+.04);
 }

 // Warm acoustic plucked harp/celesta note routed into the wide Alpine Valley stereo reverb!
 function pluck(freq,dur,vol,delay=0,pan=0,wet=.55){
  tone(freq,dur,vol,'triangle',0,delay,.008,pan,wet);
  tone(freq*2,dur*.65,vol*.36,'sine',0,delay,.006,pan,wet*.8);
 }

 function playShiftClick(up){
  if(!ready||muted||!active||!ctx)return;
  tone(up?165:125,.055,.038,'triangle',up?98:82,0,.004);
  tone(up?920:640,.032,.016,'sine',0,0,.003);
 }

 function playBurble(){
  if(!ready||muted||!active||!ctx||!sharedNoise)return;
  const t0=ctx.currentTime,src=ctx.createBufferSource();
  src.buffer=sharedNoise;
  const flt=ctx.createBiquadFilter();flt.type='bandpass';flt.frequency.setValueAtTime(82+Math.random()*38,t0);flt.Q.value=3.2;
  const g=ctx.createGain();g.gain.setValueAtTime(.0001,t0);
  g.gain.exponentialRampToValueAtTime(.075+Math.random()*.045,t0+.012);
  g.gain.exponentialRampToValueAtTime(.0001,t0+.095);
  src.onended=()=>{try{src.disconnect();flt.disconnect();g.disconnect();}catch{}};
  src.connect(flt);flt.connect(g);g.connect(master);src.start(t0,Math.random()*2);src.stop(t0+.11);
 }
 // art of rally style crisp high-RPM exhaust backfire crackle pops on throttle lift / downshift!
 function playBackfire(){
  if(!ready||muted||!active||!ctx)return;
  for(const d of [0,.075]){
   tone(138+Math.random()*42,.052,.085,'sawtooth',44,d,.003,(Math.random()-.5)*.2,.32);
  }
 }
 // Ghost of Tsushima soft harmonic Guiding Wind breeze whisper!
 function playGuidingWind(){
  if(!ready||muted||!active||!ctx||!sharedNoise)return;
  const t0=ctx.currentTime,src=ctx.createBufferSource();src.buffer=sharedNoise;
  const flt=ctx.createBiquadFilter();flt.type='bandpass';flt.frequency.setValueAtTime(580,t0);flt.frequency.exponentialRampToValueAtTime(1420,t0+.45);flt.frequency.exponentialRampToValueAtTime(680,t0+1.1);flt.Q.value=4.5;
  const g=ctx.createGain();g.gain.setValueAtTime(.0001,t0);g.gain.linearRampToValueAtTime(.052,t0+.32);g.gain.exponentialRampToValueAtTime(.0001,t0+1.15);
  src.onended=()=>{try{src.disconnect();flt.disconnect();g.disconnect();}catch{}};
  src.connect(flt);flt.connect(g);g.connect(reverbSend||master);src.start(t0,Math.random()*2);src.stop(t0+1.2);
 }
 // Ascending acoustic harp glissando for consecutive perfect mail deliveries!
 function playPerfectChain(){
  if(!ready||muted||!active||!ctx)return;
  const seq=[587.33,739.99,880,1174.66,1479.98,1760];
  for(let i=0;i<seq.length;i++)pluck(seq[i],.95,.052,i*.042,(i-2.5)*.14,.86);
 }

 function playPebble(pan=0){
  if(!ready||muted||!active||!ctx)return;
  const f=2400+Math.random()*1800;
  tone(f,.024,.012,'triangle',f*.65,0,.002,pan,0);
 }
 function playPassWhoosh(pan=0,spdN=1){
  if(!ready||muted||!active||!ctx||!sharedNoise)return;
  const t0=ctx.currentTime,src=ctx.createBufferSource();src.buffer=sharedNoise;
  const flt=ctx.createBiquadFilter();flt.type='bandpass';flt.frequency.setValueAtTime(620+spdN*480,t0);flt.frequency.exponentialRampToValueAtTime(190,t0+.16);flt.Q.value=1.8;
  const g=ctx.createGain();g.gain.setValueAtTime(.0001,t0);g.gain.exponentialRampToValueAtTime(.045+spdN*.035,t0+.035);g.gain.exponentialRampToValueAtTime(.0001,t0+.18);
  const pN=makePanner(pan);
  src.onended=()=>{try{src.disconnect();flt.disconnect();g.disconnect();if(pN)pN.disconnect();}catch{}};
  src.connect(flt);flt.connect(g);if(pN){g.connect(pN);pN.connect(master);}else g.connect(master);
  src.start(t0,Math.random()*2);src.stop(t0+.20);
 }

 function playStamp(hit,streak){
  if(!ready||muted||!active)return;
  if(hit){
   const base=penta[Math.min(Math.max(0,streak-1),penta.length-1)];
   pluck(base,.72,.092,0,-.15,.65);
   pluck(base*1.5,.85,.064,.055,.18,.70);
   pluck(base*2.0,.78,.042,.115,0,.78);
   if(streak>=3)pluck(base*2.5,.98,.034,.175,.25,.85);
  }else{
   tone(185,.17,.055,'triangle',118,0,.008);
  }
 }

 function playTourCue(on){
  if(!ready||muted||!active)return;
  const seq=on?[523.25,659.25,783.99,1046.5]:[783.99,659.25,523.25];
  for(let i=0;i<seq.length;i++)pluck(seq[i],.82,.028,i*.075,(i-1.5)*.22,.75);
 }

 function playStartCue(){
  if(!ready||muted||!active)return;
  const seq=[523.25,659.25,783.99];
  for(let i=0;i<seq.length;i++)pluck(seq[i],.95,.026,i*.09,(i-1)*.25,.70);
 }

 // Gameplay Audio Juice: Turbo afterburner roar, Ramp launch/landing, Wind Ring chime, Near-Miss swoosh, Hazard bump & Mail Delivery bell!
 function playTurbo(){
  if(!ready||muted||!active||!ctx)return;
  tone(110,.42,.11,'sawtooth',340,0,.02,0,.35);
  tone(220,.38,.065,'triangle',520,.03,.02,0,.45);
  if(sharedNoise){
   const t0=ctx.currentTime,src=ctx.createBufferSource();src.buffer=sharedNoise;
   const flt=ctx.createBiquadFilter();flt.type='bandpass';flt.frequency.setValueAtTime(420,t0);flt.frequency.exponentialRampToValueAtTime(1650,t0+.36);flt.Q.value=1.4;
   const g=ctx.createGain();g.gain.setValueAtTime(.0001,t0);g.gain.exponentialRampToValueAtTime(.11,t0+.04);g.gain.exponentialRampToValueAtTime(.0001,t0+.45);
   src.onended=()=>{try{src.disconnect();flt.disconnect();g.disconnect();}catch{}};
   src.connect(flt);flt.connect(g);g.connect(master);src.start(t0,Math.random()*2);src.stop(t0+.48);
  }
 }
 function playJump(land){
  if(!ready||muted||!active||!ctx)return;
  if(!land){
   tone(180,.26,.075,'sine',560,0,.015,0,.35);
   pluck(659.25,.42,.042,.04,0,.55);
  }else{
   tone(118,.16,.12,'triangle',46,0,.005,0,.20);
   playBurble();
  }
 }
 function playWindRing(aerial){
  if(!ready||muted||!active)return;
  const notes=aerial?[659.25,783.99,1046.5,1318.5]:[587.33,783.99,1174.66];
  for(let i=0;i<notes.length;i++)pluck(notes[i],.78,.065,i*.045,(i-1)*.22,.78);
 }
 function playNearMiss(){
  if(!ready||muted||!active||!ctx)return;
  tone(820,.14,.045,'sine',320,0,.008,0,.25);
  pluck(1174.66,.35,.038,.03,0,.45);
 }
 function playHazardBump(){
  if(!ready||muted||!active||!ctx)return;
  tone(135,.22,.13,'sawtooth',52,0,.004,0,.15);
  tone(86,.26,.11,'triangle',38,.02,.005,0,.20);
 }
 function playMailDeliver(perfect){
  if(!ready||muted||!active)return;
  tone(520,.12,.04,'sine',880,0,.008,.35,.35);
  const seq=perfect?[783.99,987.77,1174.66,1567.98]:[659.25,783.99,1046.5];
  for(let i=0;i<seq.length;i++)pluck(seq[i],.92,.068,.12+i*.06,.32,.75);
 }
 function playChimePickup(streak=1){
  if(!ready||muted||!active||!ctx)return;
  const scale=[587.33,659.25,783.99,880,1046.5,1174.66,1318.51,1567.98];
  const f=scale[Math.min(scale.length-1,(streak-1)%scale.length)];
  pluck(f,.42,.048,0,0,.62);
 }
 function playAirTrick(){
  if(!ready||muted||!active||!ctx)return;
  tone(420,.24,.065,'triangle',1180,0,.01,0,.45);
  pluck(1046.5,.55,.055,.06,-.2,.72);
  pluck(1567.98,.65,.060,.12,.2,.75);
 }
 function playRaceFinish(rank){
  if(!ready||muted||!active||!ctx)return;
  const seq=rank==='S'?[523.25,659.25,783.99,1046.5,1318.51,1567.98]:[523.25,659.25,783.99,1046.5];
  for(let i=0;i<seq.length;i++)pluck(seq[i],1.4,.075,i*.09,(i-2)*.15,.85);
 }
 function playCwwBoost(){
  if(!ready||muted||!active||!ctx)return;
  // Twin-stage CWW afterburner ignition + rally exhaust crackle pop + turbo blow-off flutter!
  tone(210,.30,.12,'sawtooth',880,0,.008,0,.45);
  tone(440,.36,.10,'triangle',1360,.05,.01,0,.55);
  for(const dt of [.02,.08,.15])tone(140+dt*400,.045,.09,'sawtooth',48,dt,.003,(dt-.08)*3,.22);
  for(let i=0;i<3;i++)tone(1680-i*210,.065,.032,'sine',1180-i*140,.22+i*.055,.006,0,.45);
  pluck(1174.66,.65,.062,.06,0,.78);
 }
 function playSonicRush(){
  if(!ready||muted||!active||!ctx||!sharedNoise)return;
  const t0=ctx.currentTime,src=ctx.createBufferSource();src.buffer=sharedNoise;
  const flt=ctx.createBiquadFilter();flt.type='bandpass';flt.frequency.setValueAtTime(280,t0);flt.frequency.exponentialRampToValueAtTime(1950,t0+.22);flt.frequency.exponentialRampToValueAtTime(520,t0+.58);flt.Q.value=2.2;
  const g=ctx.createGain();g.gain.setValueAtTime(.0001,t0);g.gain.exponentialRampToValueAtTime(.095,t0+.14);g.gain.exponentialRampToValueAtTime(.0001,t0+.62);
  src.onended=()=>{try{src.disconnect();flt.disconnect();g.disconnect();}catch{}};
  src.connect(flt);flt.connect(g);g.connect(master);src.start(t0,Math.random()*2);src.stop(t0+.66);
  tone(92,.48,.075,'sine',165,0,.04,0,.45);
 }
 function playBountyDone(){
  if(!ready||muted||!active||!ctx)return;
  for(const [i,f] of [783.99,1046.5,1318.51,1567.98].entries())pluck(f,.75,.06,i*.055,0,.72);
 }
 function playFeverStart(){
  if(!ready||muted||!active||!ctx)return;
  tone(330,.45,.10,'sawtooth',990,0,.015,0,.5);
  for(const [i,f] of [587.33,880,1174.66,1760].entries())pluck(f,1.0,.065,i*.05,0,.80);
 }
 function playTick(urgent){
  if(!ready||muted||!active||!ctx)return;
  tone(urgent?980:720,.065,.055,'triangle',urgent?620:520,0,.003,0,.22);
 }
 function playCountBeep(goNow){
  if(!ready||muted||!active||!ctx)return;
  if(goNow){
   for(const [i,f] of [587.33,880,1174.66].entries())pluck(f,.75,.07,i*.04,0,.78);
   tone(293.66,.35,.08,'triangle',587.33,0,.01,0,.45);
  }else{
   pluck(587.33,.32,.055,0,0,.55);
  }
 }
 function playTerminusBell(){
  if(!ready||muted||!active||!ctx)return;
  // Grand bronze terminus clocktower chime + triumphant chord!
  for(const [mult,amp,dur] of [[1,.085,3.8],[2.0,.052,2.6],[2.76,.028,1.9],[4.07,.016,1.3]]){
   tone(293.66*mult,dur,amp,'sine',0,0,.012,0,.94);
  }
  for(const [i,f] of [587.33,739.99,880,1174.66].entries())pluck(f,1.4,.055,.12+i*.08,(i-1.5)*.2,.88);
 }
 function playWaxSeal(){
  if(!ready||muted||!active||!ctx)return;
  tone(195,.07,.09,'triangle',72,0,.003,.18,.2);
  tone(1420,.09,.035,'sine',880,.03,.005,.22,.45);
 }
 let nextGrooveAt=0,grooveStep=0;
 // 3-World Adaptive Procedural Soundtrack:
 // Ch1 = Studio Ghibli / Joe Hisaishi Felt-Piano Waltz (Dmaj9 -> Gmaj7 -> Bm7 -> A9)
 // Ch2 = Ghost of Tsushima Hirajoshi Koto Plucks & Breathy Shakuhachi Swells
 // Ch3 = Death Stranding / Low Roar Melancholic Analog Synth Pads & Chiral Pings
 const ghibliProg=[[293.66,369.99,440,554.37,659.25],[196,246.94,293.66,369.99,493.88],[246.94,293.66,369.99,440,587.33],[220,277.18,329.63,440,493.88]];
 const tsushimaProg=[[293.66,329.63,349.23,440,466.16,587.33],[220,233.08,293.66,349.23,440,523.25],[233.08,293.66,349.23,440,587.33,659.25],[220,293.66,329.63,440,523.25,587.33]];
 const bridgesProg=[[164.81,246.94,293.66,369.99,493.88],[130.81,196,246.94,329.63,392],[110,164.81,246.94,261.63,329.63],[123.47,185,246.94,329.63,369.99]];
 function playShakuhachi(freq,amp){
  if(!ready||muted||!active||!ctx||!sharedNoise)return;
  const t0=ctx.currentTime,dur=1.45;
  tone(freq,dur,amp,'sine',freq*1.012,0,.28,-.18,.88);
  const src=ctx.createBufferSource();src.buffer=sharedNoise;
  const bp=ctx.createBiquadFilter();bp.type='bandpass';bp.frequency.setValueAtTime(freq*2.0,t0);bp.Q.value=9.5;
  const g=ctx.createGain();g.gain.setValueAtTime(.0001,t0);g.gain.linearRampToValueAtTime(amp*.55,t0+.32);g.gain.exponentialRampToValueAtTime(.0001,t0+dur);
  src.onended=()=>{try{src.disconnect();bp.disconnect();g.disconnect();}catch{}};
  src.connect(bp);bp.connect(g);g.connect(reverbSend||master);src.start(t0);src.stop(t0+dur+.05);
 }
 function playAnalogPad(rootF,fifthF,amp){
  if(!ready||muted||!active||!ctx)return;
  const t0=ctx.currentTime,dur=2.4;
  const flt=ctx.createBiquadFilter();flt.type='lowpass';flt.frequency.setValueAtTime(340,t0);flt.frequency.linearRampToValueAtTime(620,t0+1.1);flt.frequency.exponentialRampToValueAtTime(280,t0+dur);
  const g=ctx.createGain();g.gain.setValueAtTime(.0001,t0);g.gain.linearRampToValueAtTime(amp,t0+.55);g.gain.exponentialRampToValueAtTime(.0001,t0+dur);
  flt.connect(g);g.connect(reverbSend||master);
  const oscs=[];
  for(const [f,det,tp] of [[rootF,0,'sawtooth'],[rootF*2,-6,'triangle'],[fifthF,5,'sine']]){
   const o=ctx.createOscillator();o.type=tp;o.frequency.setValueAtTime(f,t0);o.detune.setValueAtTime(det,t0);
   o.connect(flt);o.start(t0);o.stop(t0+dur+.05);oscs.push(o);
  }
  oscs[0].onended=()=>{try{for(const o of oscs)o.disconnect();flt.disconnect();g.disconnect();}catch{}};
 }
 function playTutorStep(finalDone=false){
  if(!ready||muted||!active||!ctx)return;
  const notes=finalDone?[587.33,739.99,880,1174.66,1479.98]:[659.25,880,1174.66];
  for(let i=0;i<notes.length;i++)pluck(notes[i],finalDone?1.1:.68,.065,i*.065,(i-1)*.18,.78);
 }
 function playDriftTier(tier=1){
  if(!ready||muted||!active||!ctx)return;
  const f=tier>=3?1318.5:tier===2?1046.5:783.99;
  pluck(f,.36,.058,0,0,.55);
  tone(f*1.5,.18,.025,'sine',f*1.65,.02,.004,0,.4);
 }
 function tickAdaptiveGroove(s,w){
  if(!ready||muted||!active||!ctx||s.speed<12)return;
  const chD=mod(s.distance,2160),chIdx=chD<620?0:chD<1300?1:2;
  const fastF=s.feverTimer>0?1.35:s.turboTimer>0?1.18:clamp((s.speed-15)/42,0,1)*.32+.78;
  const baseBeat=chIdx===2?.36:chIdx===1?.29:.26;
  const tempo=baseBeat/fastF;
  if(s.time<nextGrooveAt)return;
  nextGrooveAt=s.time+tempo;
  const bar=Math.floor(grooveStep/8)%4,beat=grooveStep%8;
  const energy=s.feverTimer>0?1.35:s.turboTimer>0?1.12:.85;
  const pan=((beat%2)?1:-1)*.28;
  if(chIdx===0){
   // Ch1: Warm Ghibli Felt-Piano Waltz Arpeggio + Pastoral Cello Root (+ Forza Fever Skill-Song octave shimmer!)
   const chord=ghibliProg[bar],idx=[0,2,3,4,2,3,1,4][beat];
   const f=chord[idx%chord.length];
   tone(f,.92,.020*energy,'triangle',0,0,.018,pan,.72);
   if(beat===0)tone(chord[0]*.5,1.65,.022*energy,'sine',0,0,.06,0,.62);
   if((beat===4&&s.speed>30)||(s.feverTimer>0&&beat%2===0))pluck(f*2,.55,.013*energy,0,-pan,.82);
  }else if(chIdx===1){
   // Ch2: Ghost of Tsushima Hirajoshi Koto + Haunting Shakuhachi Breath
   const scale=tsushimaProg[bar],pat=[0,3,2,5,4,2,1,3][beat];
   const f=scale[pat%scale.length];
   pluck(f,.72,.026*energy,0,pan,.74);
   if(beat===0)tone(scale[0]*.5,1.2,.020*energy,'triangle',scale[0]*.49,0,.02,0,.55);
   if(beat===3&&bar%2===0)playShakuhachi(scale[5],.019*energy);
   if(s.feverTimer>0&&beat%2===1)pluck(f*2,.42,.012*energy,0,-pan,.80);
  }else{
   // Ch3: Death Stranding / Low Roar Analog Pad + Crystalline Chiral Pings
   const chord=bridgesProg[bar];
   if(beat===0)playAnalogPad(chord[0],chord[1],.032*energy);
   if(beat===2||beat===5||beat===7||(s.feverTimer>0&&beat===4)){
    const cf=chord[[2,3,4][beat%3]]*2;
    pluck(cf,1.1,.016*energy,0,pan*.9,.92);
   }
  }
  grooveStep++;
 }

 function playChapterSwell(ch){
  if(!ready||muted||!active)return;
  const seq=chapterChords[ch%chapterChords.length];
  for(let i=0;i<seq.length;i++)pluck(seq[i],1.55,.022,i*.18,(i-1)*.30,.90);
 }

 // Postal Depot wind chimes panned gently to the RIGHT roadside porch!
 function playChime(){
  const notes=[783.99,987.77,1174.66,1567.98,1760.0];
  for(let i=0;i<4;i++)pluck(notes[(Math.floor(Math.random()*2)+i)%notes.length],1.15,.024,i*.10,.55,.80);
 }

 function playCowbell(){
  const pan=(Math.random()>.5?1:-1)*(.45+Math.random()*.35);
  const f=492+Math.random()*46;
  tone(f,.55,.014,'triangle',f*.99,0,.006,pan,.72);
  tone(f*1.48,.32,.008,'sine',0,0,.005,pan,.72);
 }

 // Deep resonant Romanesque bronze campanile bell echoing in stereo across the valley!
 function playAbbeyBell(){
  for(const [mult,amp,dur] of [[1,.058,4.4],[2.0,.034,3.0],[2.756,.020,2.2],[4.07,.011,1.5]]){
   tone(246.94*mult,dur,amp,'sine',0,0,.018,-.38,.95);
  }
 }

 // Distant brass lighthouse foghorn echoing across the Ch3 glacial cliffs!
 function playLighthouseHorn(){
  tone(130.81,3.0,.044,'triangle',126.5,0,.18,-.42,.95);
  tone(196.00,2.8,.028,'sine',191.5,.10,.18,-.35,.95);
  tone(261.63,2.4,.012,'sine',258.0,.14,.20,-.30,.90);
 }

 // Soft Breath-of-the-Wild / Studio Ghibli 4-note acoustic breeze phrase bathed in valley reverb!
 function playBreezeMotif(w){
  const bank=w.night>.45?nightMotifs:w.dusk>.35?duskMotifs:dayMotifs;
  const seq=bank[Math.floor(Math.random()*bank.length)];
  for(let i=0;i<seq.length;i++)pluck(seq[i],1.65,.019,i*(.36+Math.random()*.10),(i-1.5)*.22,.92);
 }

 function playBird(){
  const pan=(Math.random()*2-1)*.75;
  const f=2450+Math.random()*950;
  tone(f,.11,.014,'sine',f*1.26,0,.01,pan,.55);
  tone(f*1.18,.13,.012,'sine',f*.90,.14,.01,pan,.55);
  if(Math.random()>.45)tone(f*1.04,.09,.010,'sine',f*1.28,.31,.01,pan,.55);
 }

 function playThunder(){
  if(!ready||muted||!active||!ctx||!sharedNoise)return;
  const t0=ctx.currentTime,src=ctx.createBufferSource();
  src.buffer=sharedNoise;
  const flt=ctx.createBiquadFilter();flt.type='lowpass';flt.frequency.setValueAtTime(105,t0);flt.frequency.exponentialRampToValueAtTime(52,t0+2.8);
  const g=ctx.createGain();g.gain.setValueAtTime(.0001,t0);
  g.gain.linearRampToValueAtTime(.16,t0+.50);g.gain.exponentialRampToValueAtTime(.0001,t0+2.9);
  src.connect(flt);flt.connect(g);g.connect(master);
  let wg=null;
  if(reverbSend){wg=ctx.createGain();wg.gain.value=.65;g.connect(wg);wg.connect(reverbSend);}
  src.onended=()=>{try{src.disconnect();flt.disconnect();g.disconnect();if(wg)wg.disconnect();}catch{}};
  src.start(t0);src.stop(t0+3.0);
 }

 function syncMaster(){
  if(!ready||!ctx)return;
  const target=(active&&!muted)?.84:0;
  master.gain.setTargetAtTime(target,ctx.currentTime,.08);
 }

 return {
  unlock(){
   const first=!ready;
   if(init()&&ctx.state==='suspended')ctx.resume().catch(()=>{});
   active=true;syncMaster();
   if(first)setTimeout(()=>playStartCue(),180);
  },
  pause(){active=false;syncMaster();},
  toggleMute(){
   muted=!muted;syncMaster();
   const btn=el('mute');
   if(btn){btn.innerHTML=muted?'<svg viewBox="0 0 24 24"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M22 9l-6 6M16 9l6 6"/></svg>':'<svg viewBox="0 0 24 24"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/></svg>';btn.setAttribute('aria-pressed',String(muted));}
   return muted;
  },
  isMuted:()=>muted,
  stamp:playStamp,
  tourCue:playTourCue,
  turbo:playTurbo,
  jump:playJump,
  windRing:playWindRing,
  nearMiss:playNearMiss,
  hazardBump:playHazardBump,
  mailDeliver:playMailDeliver,
  chimePickup:playChimePickup,
  airTrick:playAirTrick,
  raceFinish:playRaceFinish,
  cwwBoost:playCwwBoost,
  bountyDone:playBountyDone,
  feverStart:playFeverStart,
  tick:playTick,
  countBeep:playCountBeep,
  terminusBell:playTerminusBell,
  waxSeal:playWaxSeal,
  tutorStep:playTutorStep,
  driftTier:playDriftTier,
  sonicRush:playSonicRush,
  guidingWind:playGuidingWind,
  perfectChain:playPerfectChain,
  update(dt,s,w,ctxInfo){
   if(!ready||!active||!ctx||ctx.state!=='running')return;
   const t=ctx.currentTime,spdN=clamp((s.speed-10)/38,0,1),acc=clamp((s.accel||0)/14,-1,1),brk=s.brake||0;

   // 1) Simulated 4-speed vintage gearbox + gear-shift click + exhaust decel burble
   const gear=s.speed<18?1:s.speed<28?2:s.speed<37?3:4;
   if(gear!==lastGear){
    playShiftClick(gear>lastGear);
    shiftDip=gear>lastGear?-.18:.12;
    lastGear=gear;
   }
   shiftDip*=Math.exp(-6.5*dt);
   const gearSpd=clamp((s.speed-(gear-1)*9)/14,0,1.2);
   const rpmFreq=42+gearSpd*52+spdN*24+shiftDip*26+Math.max(0,acc)*15-brk*8;
   engMain.frequency.setTargetAtTime(Math.max(28,rpmFreq),t,.045);
   engSub.frequency.setTargetAtTime(Math.max(14,rpmFreq*.5),t,.045);
   engHarm.frequency.setTargetAtTime(Math.max(42,rpmFreq*1.5),t,.045);
   engLfo.frequency.setTargetAtTime(8.5+gearSpd*15+spdN*6,t,.055);
   const sprintGrowl=s.speed>40?.18:0;
   engFilter.frequency.setTargetAtTime(235+gearSpd*380+spdN*140+Math.max(0,acc)*260+sprintGrowl*180-brk*95,t,.055);
   engGain.gain.setTargetAtTime(.105+spdN*.068+Math.max(0,acc)*.048+sprintGrowl*.022+brk*.014,t,.055);
   if(spoolOsc&&spoolGain){
    const chg=s.turboCharge||0,bst=s.turboTimer>0?1:0;
    const spVol=(s.drift>.2?chg*.022:0)+bst*.016;
    spoolOsc.frequency.setTargetAtTime(480+chg*860+bst*320,t,.06);
    spoolGain.gain.setTargetAtTime(spVol,t,.06);
   }
   if(acc<-.28&&s.speed>17&&s.time>nextBurbleAt){
    nextBurbleAt=s.time+.16+Math.random()*.18;
    if(s.speed>40&&acc<-.52)playBackfire();else playBurble();
   }
   brakeGain.gain.setTargetAtTime(brk*spdN*.016,t,.06);

   // 2) Stereo lean-panned wind, gravel scrub, grass verge & wet tire splash
   const leanAmt=Math.min(1,Math.abs(s.roll)*2.2);
   const leanPan=clamp(-s.roll*.65,-.45,.45);
   if(windPan)windPan.pan.setTargetAtTime(leanPan,t,.08);
   if(gravelPan)gravelPan.pan.setTargetAtTime(clamp(s.lane*.14,-.4,.4),t,.08);
   const millWhoosh=(ctxInfo.millNear||0)*(.35+.65*Math.pow(Math.sin(s.time*2.04),2));
   windFilter.frequency.setTargetAtTime(255+spdN*740+leanAmt*160-millWhoosh*90,t,.08);
   windGain.gain.setTargetAtTime((.018+spdN*spdN*.115+leanAmt*.024+millWhoosh*.022)*(1+w.rain*.25),t,.08);
   gravelFilter.frequency.setTargetAtTime(1120+spdN*680+leanAmt*380+(s.drift||0)*1450,t,.06);
   gravelGain.gain.setTargetAtTime((.012+spdN*.044+leanAmt*.022+(s.drift||0)*.058)*(1-w.wet*.32),t,.06);
   tickAdaptiveGroove(s,w);
   const shoulder=clamp((Math.abs(s.lane)-2.42)/.5,0,1);
   vergeGain.gain.setTargetAtTime(shoulder*(.058+spdN*.078),t,.05);
   splashFilter.frequency.setTargetAtTime(1850+spdN*1600,t,.08);
   splashGain.gain.setTargetAtTime(w.wet*(.018+spdN*.072),t,.08);
   if((shoulder>.25||leanAmt>.48)&&s.speed>15&&s.time>nextPebbleAt){
    nextPebbleAt=s.time+.22+Math.random()*.45;
    playPebble(Math.sign(s.lane||s.roll)*.45);
   }
   if(s.speed>45.8&&s.time>nextWhooshAt){
    nextWhooshAt=s.time+(.42-.16*clamp((s.speed-45.8)/28,0,1))+Math.random()*.22;
    playPassWhoosh(Math.random()>.5?.68:-.68,clamp((s.speed-45.8)/28,0,1));
   }

   // 3) Stone bridge arch resonance + overhead rain-muffle shelter acoustics!
   const underBridge=1-T.MathUtils.smoothstep(Math.abs(ctxInfo.bridgeZ),4,16);
   bridgeGain.gain.setTargetAtTime(underBridge*(.125+spdN*.135),t,.04);
   if(reverbReturn)reverbReturn.gain.setTargetAtTime(.52+underBridge*.26,t,.08);
   // When riding under the stone bridge arch during rain, high frequencies muffle into cozy stone shelter hush!
   rainFilter.frequency.setTargetAtTime((1750+w.rain*780)*(1-underBridge*.68),t,.12);
   rainGain.gain.setTargetAtTime(w.rain*.175*(1-underBridge*.42),t,.10);
   const nightDry=T.MathUtils.smoothstep(w.night,.38,.82)*(1-w.rain);
   cricketGain.gain.setTargetAtTime(nightDry*.019,t,.25);

   // 4) 3-Chapter stereo spatial landmarks (Aqueduct stream, Glacial lake, Depot chimes, Bells, Foghorn & Chapter welcomes)
   const waterNear=Math.max((ctxInfo.aqNear||0)*.75,(ctxInfo.lhNear||0)*.90);
   waterFilter.frequency.setTargetAtTime(ctxInfo.lhNear>ctxInfo.aqNear?620:1180,t,.25);
   waterGain.gain.setTargetAtTime(waterNear*.055*(1-w.rain*.5),t,.18);
   if(waterPan)waterPan.pan.setTargetAtTime(ctxInfo.lhNear>ctxInfo.aqNear?-.55:.55,t,.25);

   const chIdx=Math.floor(mod(s.distance,2160)/720);
   if(chIdx!==lastChapter){
    if(lastChapter!==-1&&w.rain<.45)playChapterSwell(chIdx);
    lastChapter=chIdx;
   }

   if(ctxInfo.shelterNear&&ctxInfo.depotId!==lastDepotId){lastDepotId=ctxInfo.depotId;playChime();}
   if(ctxInfo.abbeyCue&&ctxInfo.lap!==lastAbbeyLap){lastAbbeyLap=ctxInfo.lap;playAbbeyBell();}
   if(ctxInfo.lighthouseCue&&ctxInfo.lap!==lastLightLap){lastLightLap=ctxInfo.lap;playLighthouseHorn();}
   if((ctxInfo.millNear||0)>.35&&w.rain<.25&&w.night<.35&&s.time>nextCowbellAt){
    nextCowbellAt=s.time+6.5+Math.random()*7;
    playCowbell();
   }

   if(s.time>nextBirdAt){
    nextBirdAt=s.time+5.2+Math.random()*6.2;
    if(w.rain<.18&&w.night<.25)playBird();
   }
   if(s.time>nextThunderAt){
    nextThunderAt=s.time+14+Math.random()*12;
    if(w.rain>.58)playThunder();
   }
   if(s.time>nextMotifAt){
    nextMotifAt=s.time+22+Math.random()*14;
    if(w.rain<.35)playBreezeMotif(w);
   }
  }
 };
})();

// Input, spring-damped motorcycle dynamics, QQ-Speed CWW drift, 3-tier difficulty, bounties, fever overdrive & frame loop.
const DIFFS={
 std:{name:'标准巡邮',startTime:40,hitPen:2.2,windAmp:2.2,rollerSpd:1.55,mult:1.0},
 mas:{name:'狂飙大师',startTime:32,hitPen:3.5,windAmp:4.4,rollerSpd:2.25,mult:1.35},
 hell:{name:'地狱风邮',startTime:25,hitPen:4.8,windAmp:6.4,rollerSpd:3.0,mult:1.8}
};
const BOUNTY_POOL=[
 {type:'cww',label:'触发 1 次 CWW 双喷',goal:1,pts:150,sec:4.0},
 {type:'pad',label:'踩中 2 次涡轮加速带',goal:2,pts:130,sec:3.5},
 {type:'nearmiss',label:'完成 2 次极限擦肩',goal:2,pts:130,sec:3.5},
 {type:'chime',label:'拾取 5 枚风邮金铃',goal:5,pts:110,sec:3.0},
 {type:'trick',label:'完成 1 次空中 360° 特技',goal:1,pts:150,sec:4.0},
 {type:'deliver',label:'完成 1 次驿站投递',goal:1,pts:140,sec:4.0}
];
const isTouchDev=matchMedia("(pointer:coarse)").matches&&!matchMedia("(pointer:fine)").matches;
const LETTERS=[
 {id:'w1',world:'风车谷',title:'致山顶测风台',body:'今年头茬新麦磨好了。听见邮差车的铜铃上山，就知道风向顺了，记得把厚围巾披上。'},
 {id:'w2',world:'风车谷',title:'三号风车叶片图纸',body:'第四片木翼用了老橡木心，迎风会比去年轻快许多。替我向关隘那头的木匠问好。'},
 {id:'w3',world:'风车谷',title:'晴空花谷明信片',body:'樱花落在砂砾路上的下午，连风邮摩托扬起的尘土都是暖金色的。'},
 {id:'c1',world:'云岚古道',title:'红枫渡槽家书',body:'古道石阶上的枫叶铺了三寸厚。你在山外不必挂念，钟楼每晚七声，声声平安。'},
 {id:'c2',world:'云岚古道',title:'鸟居守林人手札',body:'秋风过峡时最急，但只要压低车身顺着落叶的弧线走，山神自会替你借一程顺风。'},
 {id:'c3',world:'云岚古道',title:'暮色茶亭便签',body:'留了一盏热焙茶在驿站木窗边。风邮使总是骑得太快，哪怕只暖一暖手也好。'},
 {id:'b1',world:'布里吉斯湾',title:'悬崖灯塔第402夜',body:'时间雨停在黎明前。看见公路尽头那道青蓝车灯划破海雾时，整座海湾都不再孤单了。'},
 {id:'b2',world:'布里吉斯湾',title:'开罗尔观测简报',body:'黑曜石路面的晶簇今晚格外明亮。谢谢你把远方的声音准时带过这片荒原。'},
 {id:'b3',world:'布里吉斯湾',title:'致下一位联结者',body:'只要还有人愿意迎着横风把信送到终点，关隘两端的灯火就永远连在一起。'}
];
const state={time:0,distance:0,speed:C.cruise,topKmh:0,lane:0,laneVel:0,steer:0,accel:0,pitchBike:0,brake:0,streak:0,maxStreak:0,comboTimer:0,roll:0,w:.25,target:.25,yaw:0,pitch:0,score:0,points:0,delivered:0,perfects:0,tricks:0,chimes:0,cwwCount:0,hits:0,feverSmashes:0,drift:0,driftSlip:0,driftTier:0,driftExit:0,cwwWindow:0,turboCharge:0,turboTimer:0,turboPower:64,feverTimer:0,hitFlash:0,hitStop:0,suspY:0,suspVel:0,wheelie:0,introTimer:0,introGasAt:-1,climaxTimer:0,confettiTimer:0,windDir:0,aheadCurv:0,onShoulder:false,jumpY:0,jumpVel:0,airSpin:0,airTrickDone:false,landSquash:0,bumpShake:0,mode:'race',diff:'std',autoGas:true,raceTime:0,timeLeft:40,finished:false,livery:'teal',tutorStep:0,tutorProg:0,tutorPassTimer:0,tutorSteerL:false,tutorSteerR:false,next:65,running:false,started:false};
const keys=new Set(),pointers=new Map();let pinch=0,chunkId=Infinity,last=0,raf=0,hudTime=-1,noticeUntil=0,paceUntil=0,stampKick=0,chronoWarpKick=0,lastPortalIdx=-1,wasDrifting=false,spaceDownAt=-1,tapStart=null,bountyIdx=0,lastTickSec=6,lastCountBeep=4,lastDeliveredLetter=null,sprintNotified=false,sonicCool=0,driftCamYaw=0,camSpeedLag=0,lastWindDepotId=-1,aiFlow=1.0,perfectChain=0;
let activeBounty={...BOUNTY_POOL[0],cur:0};
const skidRing=[];let skidCursor=0;
const hitSlots=new Set(),deliveredDepots=new Set(),parcelAnim={active:false,t:0,sx:0,sy:0,sz:0,tx:0,ty:0,tz:0};
const ACHIEVEMENTS=[
 {id:'first',name:'首航风邮'},
 {id:'cww3',name:'双喷大师'},
 {id:'trick3',name:'特技之王'},
 {id:'clean',name:'零撞车神'},
 {id:'fever',name:'狂热碾压'},
 {id:'hell',name:'地狱征服'}
];
function spawnFloat(txt,epic=false){
 const layer=el('floatLayer');if(!layer||!state.running)return;
 const d=document.createElement('div');
 d.className='floatPop'+(epic?' epic':'');
 d.style.left=(46+Math.random()*8)+'%';
 d.style.top=(36+Math.random()*8)+'%';
 d.textContent=txt;
 layer.appendChild(d);
 setTimeout(()=>d.remove(),950);
}
function curDiff(){return DIFFS[state.diff]||DIFFS.std;}
function addPoints(base,tag=''){
 const m=curDiff().mult*(state.feverTimer>0?2:1);
 const g=Math.round(base*m);
 state.points+=g;
 if(state.streak>0)state.comboTimer=6.0;
 if(tag)spawnFloat('+'+g+' '+tag,g>=60);
 return g;
}
function addTime(sec){
 if(state.mode==='race'&&!state.finished)state.timeLeft=Math.min(60,state.timeLeft+sec);
}
function checkFever(){
 state.comboTimer=6.0;
 if(state.streak>state.maxStreak)state.maxStreak=state.streak;
 if(state.streak>=8&&state.feverTimer<=0){
  state.feverTimer=6.5;chronoWarpKick=Math.max(chronoWarpKick,.65);
  if(sound.feverStart)sound.feverStart();
  spawnFloat('狂热超载 ×2',true);
  showToast("狂热超载 · 6.5秒双倍积分并无敌撞碎路障",1.9);
 }
}
function progBounty(type,n=1){
 if(!state.running||touring||activeBounty.type!==type)return;
 activeBounty.cur+=n;
 if(activeBounty.cur>=activeBounty.goal){
  const g=addPoints(activeBounty.pts,'悬赏');addTime(activeBounty.sec);
  if(sound.bountyDone)sound.bountyDone();
  showToast("悬赏达成 · +"+g+" 分 · 计时 +"+activeBounty.sec+"s",1.7);
  bountyIdx=(bountyIdx+1)%BOUNTY_POOL.length;
  activeBounty={...BOUNTY_POOL[bountyIdx],cur:0};
 }
}
function triggerCWW(){
 if(!state.running||touring||state.cwwWindow<=0)return false;
 const isLegend=state.turboPower>=72;
 state.cwwWindow=0;state.cwwCount++;
 if(!career.learnedCww){career.learnedCww=true;saveCareer();}
 state.turboTimer=Math.max(state.turboTimer,isLegend?2.95:2.65);state.turboPower=isLegend?81:79;
 state.wheelie=.14;state.suspVel-=1.8;state.landSquash=Math.max(state.landSquash,.75);
 chronoWarpKick=Math.max(chronoWarpKick,.72);stampKick=1.0;
 const g=addPoints(isLegend?85:65,isLegend?'传奇 CWW':'超级双喷');addTime(isLegend?1.8:1.5);state.streak++;checkFever();
 if(sound.cwwBoost)sound.cwwBoost();
 showToast((isLegend?"传奇满格 CWW · +":"CWW 超级双喷 · +")+g+" · 极速 "+Math.round(state.turboPower*3.6)+" KM/H",1.6);
 progBounty('cww',1);
 if(state.mode==='tutor'&&state.tutorStep===2&&state.tutorPassTimer<=0)advanceTutor("CWW 超级双喷掌握！");
 return true;
}
// Persistent Career Save & 4 Unlockable Motorcycle Liveries (zero bike vertex mutation!)
const LIVERIES=[
 {id:'teal',name:'风邮苍青',req:0,paint:'#2a727a',flame:'#4ceeff',core:'#fff4b8'},
 {id:'autumn',name:'金秋烈焰',req:300,paint:'#c84926',flame:'#ff8c32',core:'#fff2b0'},
 {id:'aurora',name:'极光霓虹',req:800,paint:'#3c4eb8',flame:'#c85cff',core:'#a8f6ff'},
 {id:'royal',name:'皇家金邮',req:1500,paint:'#d6a232',flame:'#ffe266',core:'#ffffff'}
];
const saveKey='windpost_career_v1';
let career={bestPoints:0,bestTime:0,bestRank:'',totalPoints:0,livery:'teal',badges:[],splits:[0,0],letters:[],learnedCww:false,tutorialDone:false};
try{const raw=localStorage.getItem(saveKey);if(raw)Object.assign(career,JSON.parse(raw));}catch{}
if(!Array.isArray(career.badges))career.badges=[];
if(!Array.isArray(career.splits)||career.splits.length<2)career.splits=[0,0];
if(!Array.isArray(career.letters))career.letters=[];
if(!career.tutorialDone)state.mode='tutor';
function saveCareer(){try{localStorage.setItem(saveKey,JSON.stringify(career));}catch{}}
function advanceTutor(msg){
 if(state.mode!=='tutor'||state.tutorStep>=5)return;
 state.tutorStep++;state.tutorProg=0;state.tutorPassTimer=1.25;
 const doneAll=state.tutorStep>=5;
 if(sound.tutorStep)sound.tutorStep(doneAll);
 showToast(msg,1.7);
 if(state.tutorStep===3){chunkId=Infinity;}
 else if(state.tutorStep===4){
  const nd=nextDepotDist();
  if(nd-state.distance>92||nd-state.distance<28){
   state.distance=Math.max(0,nd-78);state.lane=0;state.laneVel=0;chunkId=Infinity;resetTrail=true;chronoWarpKick=.55;
  }
 }else if(doneAll){
  career.tutorialDone=true;career.learnedCww=true;career.totalPoints+=200;saveCareer();
  state.confettiTimer=1.5;renderPanelMeta();
 }
}
function skipTutorial(targetMode='race'){
 career.tutorialDone=true;saveCareer();
 resetRun(targetMode);state.started=false;start();
}
function unlockNextLetter(distHint=0){
 const chD=mod(distHint,2160),wName=chD<620?'风车谷':chD<1300?'云岚古道':'布里吉斯湾';
 let cand=LETTERS.find(l=>l.world===wName&&!career.letters.includes(l.id))||LETTERS.find(l=>!career.letters.includes(l.id));
 if(!cand)cand=LETTERS[Math.floor(Math.random()*LETTERS.length)];
 if(!career.letters.includes(cand.id)){career.letters.push(cand.id);saveCareer();}
 lastDeliveredLetter=cand;
 return cand;
}
function renderLetters(){
 const tb=el('tabLetters'),box=el('letterList');
 if(tb)tb.textContent='信笺 '+career.letters.length+'/'+LETTERS.length;
 if(!box)return;
 box.innerHTML='';
 for(const l of LETTERS){
  const got=career.letters.includes(l.id);
  const d=document.createElement('div');
  d.className='letterItem'+(got?'':' locked');
  d.innerHTML=got?('<div class="letterHead"><span>'+l.title+'</span><span>'+l.world+'</span></div><p class="letterBody">'+l.body+'</p>'):('<div class="letterHead"><span>未拆封信笺</span><span>'+l.world+'</span></div><p class="letterBody">在驿站投递邮包或冲线完赛即可拆阅此信。</p>');
  box.appendChild(d);
 }
}
function unlockBadge(id){
 if(!career.badges.includes(id)){career.badges.push(id);saveCareer();return true;}
 return false;
}
function renderBadges(containerId){
 const box=el(containerId);if(!box)return;
 box.innerHTML='';
 for(const a of ACHIEVEMENTS){
  const has=career.badges.includes(a.id);
  const sp=document.createElement('span');
  sp.className='achBadge'+(has?'':' dim');
  sp.textContent=a.name;
  box.appendChild(sp);
 }
}
const bikePaintMats=[];
bike.traverse(o=>{
 if(o.isMesh&&o.material&&o.material.color){
  const m=o.material,hsl={h:0,s:0,l:0};m.color.getHSL(hsl);
  if(hsl.h>=.43&&hsl.h<=.58&&hsl.s>=.24&&hsl.l>=.14&&hsl.l<=.62&&!bikePaintMats.includes(m))bikePaintMats.push(m);
 }
});
function applyLivery(id){
 const liv=LIVERIES.find(x=>x.id===id)||LIVERIES[0];
 state.livery=liv.id;career.livery=liv.id;saveCareer();
 for(const m of bikePaintMats)m.color.set(liv.paint);
 turboFlameMat.color.set(liv.flame);turboCoreMat.color.set(liv.core);
 renderPanelMeta();
}
function fmtClock(sec){const m=Math.floor(sec/60),s=Math.floor(sec%60);return String(m).padStart(2,'0')+':'+String(s).padStart(2,'0');}
let lastHudChapter=-1,bannerUntil=0;
function showChapterBanner(chIdx){
 const meta=[['WINDMILL VALLEY · 旷野晴空','风车谷'],['CLOUD-MIST PASS · 绯枫古道','云岚古道'],['BRIDGES BAY // 联结网络','布里吉斯湾']][chIdx]||['',''];
 const b=el('chapterBanner'),s=el('chBannerSub'),m=el('chBannerMain');
 if(b&&s&&m){s.textContent=meta[0];m.textContent=meta[1];b.classList.add('show');bannerUntil=state.time+2.6;}
}
function syncChapterTheme(chIdx,announce=false){
 if(chIdx!==lastHudChapter){
  lastHudChapter=chIdx;
  document.body.classList.remove('ch1','ch2','ch3');
  document.body.classList.add('ch'+(chIdx+1));
  const meta=[['WINDMILL VALLEY · 旷野晴空','风车谷'],['CLOUD-MIST PASS · 绯枫古道','云岚古道'],['BRIDGES BAY // 联结网络','布里吉斯湾']][chIdx]||['',''];
  if(el('chBannerSub'))el('chBannerSub').textContent=meta[0];
  if(el('chBannerMain'))el('chBannerMain').textContent=meta[1];
  if(announce&&state.running&&!touring)showChapterBanner(chIdx);
 }
}
let qualityMode='mid',filmStyle=0;
function renderPanelMeta(){
 const mt=el('modeTutor'),mr=el('modeRace'),mf=el('modeFree'),gm=el('gasModeBtn');
 if(mt){mt.classList.toggle('active',state.mode==='tutor');mt.textContent=career.tutorialDone?'新手教学':'新手教学 · 推荐';}
 if(mr)mr.classList.toggle('active',state.mode==='race');
 if(mf)mf.classList.toggle('active',state.mode==='free');
 if(gm){gm.textContent=state.autoGas?'自动油门':'手动油门';gm.classList.toggle('active',!state.autoGas);}
 for(const [id,k] of [['diffStd','std'],['diffMas','mas'],['diffHell','hell']]){const b=el(id);if(b)b.classList.toggle('active',state.diff===k);}
 for(const [id,k] of [['qLow','low'],['qMid','mid'],['qHigh','high']]){const b=el(id);if(b)b.classList.toggle('active',qualityMode===k);}
 for(const [id,k] of [['fOrig',0],['fKodak',1],['fKuro',2]]){const b=el(id);if(b)b.classList.toggle('active',filmStyle===k);}
 const row=el('liveryRow');
 if(row){
  row.innerHTML='';
  for(const liv of LIVERIES){
   const unlocked=career.totalPoints>=liv.req||(liv.id==='royal'&&career.bestRank==='S');
   const btn=document.createElement('button');
   btn.className='swatchBtn'+(state.livery===liv.id?' active':'')+(unlocked?'':' locked');
   btn.innerHTML='<span class="swatchDot" style="background:'+liv.paint+'"></span>'+(unlocked?liv.name:(liv.name+' · '+liv.req));
   btn.onclick=()=>{if(!unlocked){showToast('累计积分达 '+liv.req+' 解锁「'+liv.name+'」',1.5);return;}applyLivery(liv.id);};
   row.appendChild(btn);
  }
 }
 const rec=el('recLine');
 if(rec){
  rec.textContent=career.bestPoints>0?('最佳 '+career.bestPoints+' 分 · 评级 '+(career.bestRank||'-')+' · 最快 '+(career.bestTime?fmtClock(career.bestTime):'--:--')+' · 累计 '+career.totalPoints+' 分'):'完成 2.16 km 限时环线，冲刺 S 级邮戳解锁隐藏车漆与勋章';
 }
 renderBadges('badgeStrip');
 renderLetters();
}
function resetRun(newMode){
 if(newMode)state.mode=newMode;
 const df=curDiff();
 Object.assign(state,{distance:0,speed:C.cruise,topKmh:0,lane:0,laneVel:0,steer:0,accel:0,pitchBike:0,brake:0,streak:0,maxStreak:0,comboTimer:0,roll:0,score:0,points:0,delivered:0,perfects:0,tricks:0,chimes:0,cwwCount:0,hits:0,feverSmashes:0,drift:0,driftSlip:0,driftTier:0,driftExit:0,cwwWindow:0,turboCharge:0,turboTimer:0,turboPower:64,feverTimer:0,hitFlash:0,hitStop:0,suspY:0,suspVel:0,wheelie:0,introTimer:0,introGasAt:-1,climaxTimer:0,confettiTimer:0,windDir:0,jumpY:0,jumpVel:0,airSpin:0,airTrickDone:false,landSquash:0,bumpShake:0,raceTime:0,timeLeft:df.startTime,finished:false,tutorStep:0,tutorProg:0,tutorPassTimer:0,tutorSteerL:false,tutorSteerR:false,next:65});
 hitSlots.clear();deliveredDepots.clear();collectedChimes.clear();skidRing.length=0;skidCursor=0;bountyIdx=0;activeBounty={...BOUNTY_POOL[0],cur:0};lastTickSec=6;lastCountBeep=4;lastDeliveredLetter=null;sprintNotified=false;perfectChain=0;paceUntil=0;parcelAnim.active=false;chunkId=Infinity;resetTrail=true;
 const fm=el('finishModal');if(fm)fm.classList.remove('show');
 draw(0,true);
}
function finishRace(timedOut=false){
 state.finished=true;state.running=false;cancelAnimationFrame(raf);keys.clear();pointers.clear();sound.pause();
 const rank=timedOut?'D':(state.points>=1100?'S':state.points>=700?'A':state.points>=400?'B':'C');
 const titles={S:'传奇风邮使',A:'王牌云端骑手',B:'迅捷山谷邮差',C:'见习风邮使',D:'派件超时'};
 const prevTotal=career.totalPoints;
 career.totalPoints+=state.points;
 const newBadges=[];let newRecord=false;
 if(!timedOut){
  if(state.points>career.bestPoints){career.bestPoints=state.points;newRecord=true;}
  if(!career.bestTime||state.raceTime<career.bestTime){career.bestTime=state.raceTime;newRecord=true;}
  const rOrder={S:4,A:3,B:2,C:1};
  if(!career.bestRank||rOrder[rank]>rOrder[career.bestRank])career.bestRank=rank;
  if(unlockBadge('first'))newBadges.push('首航风邮');
  if(state.hits===0&&unlockBadge('clean'))newBadges.push('零撞车神');
  if(state.diff==='hell'&&unlockBadge('hell'))newBadges.push('地狱征服');
 }
 if(state.cwwCount>=3&&unlockBadge('cww3'))newBadges.push('双喷大师');
 if(state.tricks>=3&&unlockBadge('trick3'))newBadges.push('特技之王');
 if(state.feverSmashes>=1&&unlockBadge('fever'))newBadges.push('狂热碾压');
 saveCareer();
 const newlyUnlocked=LIVERIES.filter(l=>l.req>0&&prevTotal<l.req&&career.totalPoints>=l.req).map(l=>'「'+l.name+'」');
 if(el('finishRank'))el('finishRank').textContent=timedOut?'休':rank;
 if(el('finishTitle'))el('finishTitle').textContent=titles[rank]+' · '+curDiff().name;
 if(el('fPoints'))el('fPoints').textContent=state.points;
 if(el('fTime'))el('fTime').textContent=timedOut?('剩余 0s'):fmtClock(state.raceTime);
 if(el('fStreak'))el('fStreak').textContent='×'+state.maxStreak;
 if(el('fMail'))el('fMail').textContent=state.perfects+'/'+state.delivered;
 if(el('fTricks'))el('fTricks').textContent=state.tricks+' / '+state.cwwCount;
 if(el('fTopKmh'))el('fTopKmh').textContent=Math.max(state.topKmh,Math.round(state.speed*3.6))+' KM/H';
 const uLines=[];
 if(newRecord)uLines.push('刷新个人最佳纪录！');
 if(!timedOut&&rank!=='S'){const gap=rank==='A'?(1100-state.points):rank==='B'?(700-state.points):(400-state.points);const nxt=rank==='A'?'S':rank==='B'?'A':'B';uLines.push('距 '+nxt+' 级仅差 '+Math.max(1,gap)+' 分');}
 if(newlyUnlocked.length)uLines.push('解锁车漆：'+newlyUnlocked.join('、'));
 if(newBadges.length)uLines.push('解锁勋章：'+newBadges.join('、'));
 if(el('finishUnlock'))el('finishUnlock').textContent=uLines.join(' · ');
 if(!timedOut&&!lastDeliveredLetter)unlockNextLetter(state.distance);
 const fl=el('finishLetter');
 if(fl){
  if(lastDeliveredLetter){
   fl.style.display='block';
   if(el('fLetterTitle'))el('fLetterTitle').textContent='送达信笺 · 《'+lastDeliveredLetter.title+'》';
   if(el('fLetterWorld'))el('fLetterWorld').textContent=lastDeliveredLetter.world;
   if(el('fLetterBody'))el('fLetterBody').textContent=lastDeliveredLetter.body;
  }else fl.style.display='none';
 }
 renderBadges('finishBadges');
 const fm=el('finishModal');if(fm)fm.classList.add('show');
 renderPanelMeta();
 sound.unlock();if(sound.raceFinish)sound.raceFinish(rank);
}
function showToast(msg,dur=1.5){
 const tEl=el("toast");if(!tEl)return;
 tEl.textContent=msg;tEl.classList.remove("pop");void tEl.offsetWidth;tEl.classList.add("pop");
 noticeUntil=state.time+dur;
}
function nextDepotDist(){
 const k=Math.floor((state.distance+12-63)/266)+1;
 return 63+k*266;
}
function triggerTurbo(dur,msg,power=64){
 state.turboTimer=Math.max(state.turboTimer,dur);
 state.turboPower=Math.max(state.turboPower,power);
 stampKick=Math.max(stampKick,.85);
 if(sound.turbo)sound.turbo();
 if(msg)showToast(msg,1.5);
}
function triggerAirTrick(){
 if(state.jumpY<=.42||state.airTrickDone)return;
 state.airTrickDone=true;state.airSpin=.01;
 state.tricks++;const g=addPoints(45);addTime(1.8);state.streak++;checkFever();
 state.turboCharge=Math.min(1,state.turboCharge+.45);
 stampKick=Math.max(stampKick,.75);
 if(sound.airTrick)sound.airTrick();
 showToast("空中 360° 特技 · +"+g+" · 计时 +1.8s",1.5);
 progBounty('trick',1);
 if(state.mode==='tutor'&&state.tutorStep===3&&state.tutorPassTimer<=0)advanceTutor("空中 360° 特技掌握！");
}
function throwParcel(){
 if(!state.running||touring)return;
 const dS=nextDepotDist(),rem=dS-state.distance,depotId=Math.round((dS-63)/266);
 if(rem>58||rem<-10){showToast("靠近右侧驿站光柱再抛投",1.2);return;}
 if(deliveredDepots.has(depotId))return;
 deliveredDepots.add(depotId);
 const perfect=rem>=4&&rem<=36;
 state.delivered++;if(perfect){state.perfects++;perfectChain++;}else perfectChain=0;state.score++;
 const chainBonus=perfect&&perfectChain>=2?120:0;
 const gain=addPoints((perfect?100:50)+chainBonus,chainBonus?'连续精准投递':(perfect?'精准投递':'完成投递'));addTime((perfect?5.0:3.0)+(chainBonus?2.0:0));
 if(chainBonus&&sound.perfectChain)sound.perfectChain();
 state.streak+=perfect?2:1;checkFever();
 const tx=center(dS)+5.65,ty=surface(tx,dS)+1.8,tz=state.distance-dS;
 Object.assign(parcelAnim,{active:true,t:0,sx:bike.position.x,sy:bike.position.y+1.35,sz:bike.position.z+.2,tx,ty,tz});
 const letObj=unlockNextLetter(dS);
 state.confettiTimer=1.25;
 if(sound.waxSeal)sound.waxSeal();
 if(perfect){state.turboCharge=1;triggerTurbo(2.3,"精准投递《"+letObj.title+"》· +"+gain+" · 计时 +5s",68);}
 else{state.turboCharge=Math.min(1,state.turboCharge+.45);showToast("送达《"+letObj.title+"》· +"+gain+" · 计时 +3s",1.6);}
 triggerStampBurst();if(typeof triggerOdradekPulse==='function')triggerOdradekPulse(true);
 if(sound.mailDeliver)sound.mailDeliver(perfect);
 progBounty('deliver',1);
 if(state.mode==='tutor'&&state.tutorStep===4&&state.tutorPassTimer<=0)advanceTutor("风邮驾校全科通关 · +200 生涯积分！");
}
const target=vec(),follow=vec(),baseCam=vec(),aim=vec(),anchor=vec(),tempV=vec(),previousPV=new T.Matrix4(),viewSize=new T.Vector2();
// A single continuous tour, with controllable entry and a return to the exact chase pose.
let touring=false,tourTime=0,tourExit=-1,resetTrail=false,scenicZoom=0,exitZoom=0;
const tourOffset=vec(),tourLook=vec(),tourStart=vec(),tourStartAim=vec(),exitFrom=vec(),exitAim=vec();
const tourEye=new T.CatmullRomCurve3([V(-5,9.5,18),V(-4,9,17),V(-2.6,2.85,6),V(-2.55,1.35,3.58),V(-2,2.3,6),V(0,3,7.5)]);
const tourFocus=new T.CatmullRomCurve3([V(1,4,-60),V(1,4,-68),V(1,1.6,-34),V(2,1.3,-21),V(0,1.05,-12),V(0,.87,-10)]);
function setTour(on){
 exitZoom=scenicZoom;touring=on;tourTime=0;tourExit=on?-1:0;keys.clear();pointers.clear();pinch=0;resetTrail=true;
 if(on){tourStart.copy(baseCam);tourStartAim.copy(aim);}else{exitFrom.copy(baseCam);exitAim.copy(aim);}
 if(state.running&&sound.tourCue)sound.tourCue(on);
 el("tour").textContent=on?"退出观景":"观景";el("tour").setAttribute("aria-pressed",String(on));
}
el("tour").onclick=()=>{if(state.running)setTour(!touring);};
let dynScale=1,avgDt=.016,drsCool=0;
function resize(){const maxPx=qualityMode==='low'?1280*720:qualityMode==='high'?2560*1440:1920*1080;const baseDpr=Math.min(devicePixelRatio,qualityMode==='low'?1:qualityMode==='high'?1.5:1.2);const budgetDpr=Math.sqrt(maxPx/Math.max(1,innerWidth*innerHeight));const dpr=Math.max(.65,Math.min(baseDpr,budgetDpr)*dynScale);sceneRT.samples=qualityMode==='low'?0:qualityMode==='high'?Math.min(R.capabilities.maxSamples,4):Math.min(R.capabilities.maxSamples,2);R.setPixelRatio(dpr);R.setSize(innerWidth,innerHeight,false);R.getDrawingBufferSize(viewSize);cam.aspect=innerWidth/innerHeight;sceneRT.setSize(viewSize.x,viewSize.y);cloudRT.setSize(Math.max(2,Math.ceil(viewSize.x/3)),Math.max(2,Math.ceil(viewSize.y/3)));lensU.pixel.value.set(1/cloudRT.width,1/cloudRT.height);lensU.aspect.value=cam.aspect;resizeEffects(viewSize);}
function changeLens(d){state.target=clamp(state.target+d,0,1);}
function start(){
 if(state.running)return;
 const firstStart=!state.started;
 state.running=state.started=true;
 el("panel").hidden=true;el("hud").hidden=false;sound.unlock();
 if(firstStart){
  if(state.mode==='race'){state.introTimer=2.25;state.introGasAt=-1;lastCountBeep=4;state.speed=0;}
  else if(state.mode==='tutor'){state.speed=state.autoGas?C.cruise:18;state.tutorStep=0;state.tutorProg=0;state.tutorPassTimer=0;state.tutorSteerL=false;state.tutorSteerR=false;chunkId=Infinity;}
  else if(!state.autoGas){state.speed=14;showToast("按住 W 加速 · A/D 压弯过弯 · 空格甩尾起漂",2.2);}
 }
 last=performance.now();raf=requestAnimationFrame(frame);
}
function stop(){if(!state.running)return;state.running=false;cancelAnimationFrame(raf);keys.clear();pointers.clear();sound.pause();el("panel").hidden=false;el("hud").hidden=true;el("heading").textContent="已暂停";el("go").textContent="继续骑行";el("go").focus();}
el("go").onclick=start;el("pause").onclick=stop;
if(el("mute"))el("mute").onclick=()=>sound.toggleMute();
function toggleFS(){try{if(!document.fullscreenElement)document.documentElement.requestFullscreen?.();else document.exitFullscreen?.();}catch{}}
if(el("fs"))el("fs").onclick=toggleFS;
function jumpChapter(idx){
 const targets=[[105,"风车谷 · 晴空花谷"],[705,"云岚古道 · 金秋红枫"],[1435,"布里吉斯湾 · 时间雨雾"]];
 const k=mod(idx,3),[dist,label]=targets[k];
 weather.manual=false;
 if(k===0)state.time=Math.floor(state.time/C.weather)*C.weather+24;
 state.distance=dist;state.next=dist+65;state.lane=0;state.laneVel=0;chunkId=Infinity;resetTrail=true;
 chronoWarpKick=1.0;
 const tEl=el("toast");if(tEl){tEl.textContent="时空跃迁 · "+label;tEl.classList.remove("pop");void tEl.offsetWidth;tEl.classList.add("pop");}
 noticeUntil=state.time+1.8;draw(0,true);syncChapterTheme(k,true);
}
function cycleWeather(){
 weather.manual=true;
 const cur=mod(state.time,C.weather),nxt=cur<90?108:cur<130?156:cur<180?208:24;
 const names=["白天","黄昏","暴风雨","月夜"],ni=nxt===24?0:nxt===108?1:nxt===156?2:3;
 state.time=Math.floor(state.time/C.weather)*C.weather+nxt;
 const tEl=el("toast");if(tEl){tEl.textContent="手动天气 · "+names[ni];tEl.classList.remove("pop");void tEl.offsetWidth;tEl.classList.add("pop");}
 noticeUntil=state.time+1.6;draw(0,true);
}
if(el("chapterLabel"))el("chapterLabel").onclick=()=>{if(state.running){const chD=mod(state.distance,2160);jumpChapter(chD<620?1:chD<1300?2:0);}};
if(el("weatherLabel"))el("weatherLabel").onclick=()=>{if(state.running)cycleWeather();};
if(el("deliverBtn"))el("deliverBtn").onclick=e=>{e.stopPropagation();throwParcel();};
if(el("depotMarker"))el("depotMarker").onclick=e=>{e.stopPropagation();throwParcel();};
if(el("padThrow"))el("padThrow").onpointerdown=e=>{e.stopPropagation();throwParcel();};
if(el("cwwBtn"))el("cwwBtn").onclick=e=>{e.stopPropagation();triggerCWW();};
if(el("padCww"))el("padCww").onpointerdown=e=>{e.stopPropagation();triggerCWW();};
if(el("modeTutor"))el("modeTutor").onclick=()=>{state.mode='tutor';if(state.started)resetRun('tutor');renderPanelMeta();};
if(el("modeRace"))el("modeRace").onclick=()=>{state.mode='race';if(state.started)resetRun('race');renderPanelMeta();};
if(el("modeFree"))el("modeFree").onclick=()=>{state.mode='free';renderPanelMeta();};
if(el("tutorSkip"))el("tutorSkip").onclick=e=>{e.stopPropagation();skipTutorial('race');};
if(el("tutorGoRace"))el("tutorGoRace").onclick=e=>{e.stopPropagation();skipTutorial('race');};
if(el("tutorGoFree"))el("tutorGoFree").onclick=e=>{e.stopPropagation();skipTutorial('free');};
if(el("gasModeBtn"))el("gasModeBtn").onclick=()=>{state.autoGas=!state.autoGas;renderPanelMeta();};
for(const [id,k] of [['diffStd','std'],['diffMas','mas'],['diffHell','hell']]){const b=el(id);if(b)b.onclick=()=>{state.diff=k;state.timeLeft=curDiff().startTime;if(state.started)resetRun();renderPanelMeta();};}
for(const [id,k] of [['qLow','low'],['qMid','mid'],['qHigh','high']]){const b=el(id);if(b)b.onclick=()=>{qualityMode=k;resize();draw(0,true);renderPanelMeta();};}
for(const [id,k] of [['fOrig',0],['fKodak',1],['fKuro',2]]){const b=el(id);if(b)b.onclick=()=>{filmStyle=k;lensU.filmMode.value=k;draw(0,true);renderPanelMeta();};}
if(el('tabPlay')&&el('tabGarage')){
 const sw=idx=>{
  for(const [i,[tid,pid]] of [['tabPlay','panePlay'],['tabGarage','paneGarage'],['tabLetters','paneLetters']].entries()){
   if(el(tid))el(tid).classList.toggle('active',i===idx);
   if(el(pid))el(pid).classList.toggle('show',i===idx);
  }
  if(idx===2)renderLetters();
 };
 el('tabPlay').onclick=()=>sw(0);el('tabGarage').onclick=()=>sw(1);if(el('tabLetters'))el('tabLetters').onclick=()=>sw(2);
}
if(el("btnRetry"))el("btnRetry").onclick=()=>{resetRun('race');state.started=false;start();};
if(el("btnToFree"))el("btnToFree").onclick=()=>{resetRun('free');state.started=false;start();};
addEventListener("keydown",e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;let k=e.key.toLowerCase();if(k==="tab"&&state.running&&state.mode==="tutor"){e.preventDefault();if(!e.repeat)skipTutorial("race");return;}if(k==="enter"&&state.running&&state.mode==="tutor"&&state.tutorStep>=5){e.preventDefault();if(!e.repeat)skipTutorial("race");return;}if(k==="escape"){e.preventDefault();if(!e.repeat){if(state.running)stop();else if(!state.finished)start();}return;}if(k===" "){e.preventDefault();if(!state.running){if(!e.repeat&&!state.finished)start();}else if(state.introTimer>0){state.introTimer=.02;}else if(!touring){if(!e.repeat){if(state.jumpY>.42)triggerAirTrick();else if(state.cwwWindow>0){triggerCWW();return;}else spaceDownAt=state.time;}keys.add(" ");}return;}if(state.running&&state.introTimer>0&&(k==="w"||k==="arrowup")&&!e.repeat){state.introGasAt=state.introTimer;keys.add(k);return;}if(state.running&&!touring&&(k==="shift"||k==="w"||k==="arrowup")&&!e.repeat&&state.cwwWindow>0){e.preventDefault();triggerCWW();keys.add(k);return;}if(state.running&&!touring&&(k==="j"||k==="enter")){e.preventDefault();if(!e.repeat)throwParcel();return;}if(k==="m"){e.preventDefault();if(!e.repeat)sound.toggleMute();return;}if(k==="f"){e.preventDefault();if(!e.repeat)toggleFS();return;}if(state.running&&["1","2","3"].includes(k)){e.preventDefault();if(!e.repeat)jumpChapter(Number(k)-1);return;}if(state.running&&k==="t"){e.preventDefault();if(!e.repeat)cycleWeather();return;}if(state.running&&k==="r"&&!touring){e.preventDefault();if(!e.repeat){resetRun(state.mode);state.started=false;start();}return;}if(k==="c"&&state.running){e.preventDefault();if(!e.repeat)setTour(!touring);return;}if(state.running&&!touring&&["w","a","s","d","q","e","shift","arrowup","arrowdown","arrowleft","arrowright"].includes(k)){e.preventDefault();keys.add(k);}});
addEventListener("keyup",e=>{const k=e.key.toLowerCase();if(k===" "&&state.running&&!touring&&spaceDownAt>=0){const held=state.time-spaceDownAt;spaceDownAt=-1;if(held<.17&&state.jumpY<=.06&&state.speed>15&&state.drift<.45){state.jumpVel=6.4;state.jumpY=.08;if(sound.jump)sound.jump(false);}}keys.delete(k);});document.addEventListener("visibilitychange",()=>{if(document.hidden)stop();});addEventListener("blur",()=>{keys.clear();pointers.clear();});
canvas.addEventListener("wheel",e=>{if(e.ctrlKey||e.metaKey||!state.running||touring)return;e.preventDefault();changeLens(e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?innerHeight:1)*.0012);},{passive:false});
function gap(){let a,b;for(const p of pointers.values()){if(!a)a=p;else{b=p;break;}}return b?Math.hypot(a.x-b.x,a.y-b.y):0;}
canvas.onpointerdown=e=>{if(!state.running||touring)return;canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});pinch=gap();if(pointers.size===1)tapStart={x:e.clientX,y:e.clientY,t:performance.now()};};
canvas.onpointermove=e=>{let p=pointers.get(e.pointerId);if(!p)return;let dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;if(pointers.size>1){const g=gap();changeLens((pinch-g)*.004);pinch=g;}else{state.yaw=clamp(state.yaw-dx*.006,-1.222,1.222);state.pitch=clamp(state.pitch+dy*.005,-.1745,.611);}};
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(tapStart&&pointers.size===1&&Math.hypot(e.clientX-tapStart.x,e.clientY-tapStart.y)<9&&performance.now()-tapStart.t<260){const rem=nextDepotDist()-state.distance;if(rem>=-10&&rem<=58)throwParcel();}tapStart=null;pointers.delete(e.pointerId);pinch=gap();};
for(const b of document.querySelectorAll("[data-key]")){b.onpointerdown=e=>{if(touring||!state.running)return;b.setPointerCapture(e.pointerId);if(b.dataset.key===" "&&state.jumpY>.42)triggerAirTrick();keys.add(b.dataset.key);};b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>keys.delete(b.dataset.key);}
document.body.classList.toggle("touch",isTouchDev);
function update(rawDt){const s=state;
if(s.confettiTimer>0)s.confettiTimer=Math.max(0,s.confettiTimer-rawDt);
if(s.climaxTimer>0){
 s.climaxTimer-=rawDt;
 if(s.climaxTimer<=0){s.climaxTimer=0;finishRace(false);return;}
}
if(s.introTimer>0){
 s.introTimer=Math.max(0,s.introTimer-rawDt);
 s.time+=rawDt*.35;
 const stepN=Math.ceil(s.introTimer/.75);
 if(stepN>0&&stepN<lastCountBeep){lastCountBeep=stepN;if(sound.countBeep)sound.countBeep(false);}
 const scEl=el('startCount'),cnEl=el('countNum');
 if(scEl&&cnEl){scEl.classList.add('show');cnEl.textContent=stepN>0?String(stepN):'启程';}
 if(s.introTimer<=0){
  if(scEl)setTimeout(()=>scEl.classList.remove('show'),520);
  if(sound.countBeep)sound.countBeep(true);
  const rocket=(s.introGasAt>0&&s.introGasAt<=.95)&&(keys.has('w')||keys.has('arrowup'));
  if(rocket){
   s.speed=52;s.wheelie=.14;s.confettiTimer=1.1;
   triggerTurbo(1.65,"完美起步喷射 · 极速弹射",71);
  }else{
   s.speed=s.autoGas?C.cruise:24;
  }
 }
 return;
}
if(s.tutorPassTimer>0)s.tutorPassTimer=Math.max(0,s.tutorPassTimer-rawDt);
let tutorSlow=1,coachKey="",coachMsg="";
if(s.mode==='tutor'&&s.running&&!touring&&s.tutorPassTimer<=0){
 if(s.tutorStep===2&&s.cwwWindow>0){tutorSlow=.45;coachKey=isTouchDev?"点双喷":"空格 / Shift";coachMsg="就是现在！立刻再按一下触发 284 KM/H 超级双喷！";}
 else if(s.tutorStep===3&&s.jumpY>.42&&!s.airTrickDone){tutorSlow=.42;coachKey=isTouchDev?"点漂移":"空格";coachMsg="腾空时刻！立刻按一下施展空中 360° 特技！";}
 else if(s.tutorStep===4){const dr=nextDepotDist()-s.distance;if(dr>=4&&dr<=45){tutorSlow=.55;coachKey=isTouchDev?"点抛投":"J 键";coachMsg="右侧就是红邮筒！立刻按 J 抛投邮包！";}}
}
s.coachKey=coachKey;s.coachMsg=coachMsg;s.coachSlow=tutorSlow<.99;
const dt=(s.climaxTimer>0?.22:tutorSlow)*rawDt;
let dir=Number(keys.has("d")||keys.has("arrowright"))-Number(keys.has("a")||keys.has("arrowleft"));
const braking=keys.has("s")||keys.has("arrowdown"),sprint=keys.has("shift"),gas=keys.has("w")||keys.has("arrowup");
if(s.mode==='tutor'&&s.running&&!touring&&s.tutorStep===0&&s.tutorPassTimer<=0){
 if(dir<0)s.tutorSteerL=true;if(dir>0)s.tutorSteerR=true;
 const moving=(s.autoGas||gas||s.speed>26)?1:0;
 const steerBonus=(s.tutorSteerL&&s.tutorSteerR)?.55:(s.tutorSteerL||s.tutorSteerR)?.25:0;
 if(moving||Math.abs(dir)>0)s.tutorProg=Math.min(1,s.tutorProg+rawDt*(.32+steerBonus));
 if(s.tutorProg>=1&&s.tutorSteerL&&s.tutorSteerR)advanceTutor("油门与压弯已掌握！");
}
const driftHeld=!touring&&keys.has(" ")&&s.jumpY<=.06&&!braking;
if(driftHeld){
 s.drift=mix(s.drift,1,ease(13,dt));
 s.turboCharge=Math.min(1,s.turboCharge+dt*(.52+Math.abs(dir)*.46));
 const newTier=s.turboCharge>=.90?3:s.turboCharge>=.55?2:s.turboCharge>=.22?1:0;
 if(newTier>s.driftTier&&sound.driftTier)sound.driftTier(newTier);
 s.driftTier=newTier;
}else{
 if(wasDrifting){
  s.driftExit=.45;
  if(s.turboCharge>=.22){
   const t3=s.turboCharge>=.90,t2=s.turboCharge>=.55;
   const boostDur=t3?2.4:t2?1.75:1.15;
   const boostPow=t3?73:t2?68:64;
   s.cwwWindow=(s.mode==='tutor'&&s.tutorStep===2)?1.65:1.05;
   const msg=t3?"三段满格小喷 · 再按 空格 / Shift 接双喷":t2?"二段小喷 · 再按 空格 / Shift 接双喷":"漂移小喷 · 再按 空格 / Shift 接双喷";
   triggerTurbo(boostDur,msg,boostPow);
   s.turboCharge=0;
   if(s.mode==='tutor'&&s.tutorStep===1&&s.tutorPassTimer<=0)advanceTutor("漂移小喷已掌握！");
  }
 }
 s.drift=mix(s.drift,0,ease(14,dt));s.driftTier=0;
}
if(s.driftExit>0)s.driftExit=Math.max(0,s.driftExit-dt);
wasDrifting=driftHeld;
if(s.cwwWindow>0)s.cwwWindow=Math.max(0,s.cwwWindow-dt);
if(s.feverTimer>0)s.feverTimer=Math.max(0,s.feverTimer-dt);
if(s.hitFlash>0)s.hitFlash=Math.max(0,s.hitFlash-dt);
if(sprint&&!driftHeld&&s.cwwWindow<=0&&s.turboCharge>=.30&&s.turboTimer<.2){
 triggerTurbo(.95+s.turboCharge*1.45,"⚡ 涡轮爆发！",66);s.turboCharge=0;
}
if(s.turboTimer>0){s.turboTimer=Math.max(0,s.turboTimer-dt);if(s.turboTimer<=0)s.turboPower=64;}
const manualCoast=!s.autoGas&&!touring&&!gas&&!sprint&&!braking&&s.turboTimer<=0;
const streakBoost=s.streak>=8?1.07:s.streak>=5?1.04:s.streak>=3?1.02:1;
let v=(braking?6.5:s.turboTimer>0?(s.turboPower||64):sprint?(C.fast+8):gas?C.fast:(s.autoGas||touring)?C.cruise:11.5)*streakBoost;
if(driftHeld)v*=.94;
s.onShoulder=Math.abs(s.lane)>2.52&&s.jumpY<=.06;
if(s.onShoulder&&s.turboTimer<=0)v*=.86;
const accelRate=s.turboTimer>0?5.5:braking?4.8:manualCoast?.88:sprint?3.2:gas?2.75:1.95;
let old=s.speed;s.speed=mix(old,v,ease(accelRate,dt));
const curKmh=Math.round(s.speed*3.6);
if(curKmh>s.topKmh)s.topKmh=curKmh;
if(sonicCool>0)sonicCool=Math.max(0,sonicCool-rawDt);
if(curKmh>=252&&old*3.6<252&&sonicCool<=0&&s.running){sonicCool=3.5;if(sound.sonicRush)sound.sonicRush();}
const safeDt=Math.max(dt,.001);
s.accel=clamp((s.speed-old)/safeDt,-32,32);
s.brake=mix(s.brake,braking?1:0,ease(10,dt));
const targetPitch=clamp(s.accel*.0030,-0.052,0.042);
s.pitchBike=mix(s.pitchBike,targetPitch,ease(8.5,dt));
s.distance+=v*dt+(old-v)*(1-Math.exp(-accelRate*dt))/accelRate;s.time+=dt;
if(s.mode==='race'&&s.running&&!s.finished){
 s.raceTime+=dt;s.timeLeft=Math.max(0,s.timeLeft-dt);
 if(s.timeLeft<=5.0&&s.timeLeft>0){
  const secInt=Math.ceil(s.timeLeft);
  if(secInt<lastTickSec){lastTickSec=secInt;if(sound.tick)sound.tick(secInt<=3);}
 }else if(s.timeLeft>5.5)lastTickSec=6;
 if(s.timeLeft<=0){finishRace(true);return;}
}
if(s.comboTimer>0){
 s.comboTimer=Math.max(0,s.comboTimer-dt);
 if(s.comboTimer<=0&&s.streak>0)s.streak=0;
}
// Planted, approachable Forza-style carving + gentle centrifugal feel in Standard/Tutor + crisp drift-exit snap!
const curv=(slope(s.distance+8)-slope(s.distance-8))/16;
s.aheadCurv=(slope(s.distance+52)-slope(s.distance+32))/20;
const centScale=(s.mode==='tutor'||s.diff==='std')?.16:s.diff==='mas'?.26:.36;
const centrifugal=(!touring&&s.running)?clamp(-curv*s.speed*s.speed*centScale,-11.5,11.5):0;
const gustActive=!touring&&s.running&&s.mode!=='tutor'&&(s.distance>480||s.diff!=='std')&&mod(s.time,16)>11.2;
s.windDir=gustActive?(Math.sin(Math.floor(s.time/16)*7.3)>=0?1:-1):0;
// On-Device AI Adaptive Pace Director: keeps Standard players in the Flow Zone while escalating intensity on high streaks!
const targetFlow=(s.diff==='std'&&s.mode!=='tutor')?clamp(1.0+s.streak*.035-s.hits*.12-(s.timeLeft<12?.15:0),.65,1.25):1.0;
aiFlow=mix(aiFlow,targetFlow,ease(.6,dt));
const windForce=s.windDir*curDiff().windAmp*aiFlow*(1-s.drift*.45);
const exitBite=s.driftExit>0?1.24:1;
const speedGrip=(.92+.24*clamp((s.speed-12)/40,0,1))*(1+s.drift*.42)*exitBite;
s.steer=mix(s.steer,dir,ease(s.driftExit>0?18:13.5,dt));
const vergePush=Math.abs(s.lane)>2.48?-Math.sign(s.lane)*(Math.abs(s.lane)-2.48)*12.5:0;
const latDamp=driftHeld?4.8:(s.driftExit>0?8.8:7.2);
const shapedSteer=Math.sign(s.steer)*Math.pow(Math.abs(s.steer),1.18);
s.laneVel+=(shapedSteer*31.5*speedGrip+centrifugal+windForce+vergePush-s.laneVel*latDamp)*dt;
s.laneVel=clamp(s.laneVel,-8.2,8.2);
s.lane=clamp(s.lane+s.laneVel*dt,-2.90,2.90);
// Gentle automatic parcel fallback in Standard/Tutor mode if player rides past a depot without pressing J!
if(!touring&&s.running&&(s.mode==='tutor'||s.diff==='std')){
 const dS0=nextDepotDist(),rem0=dS0-s.distance,depId0=Math.round((dS0-63)/266);
 if(rem0<=2&&rem0>=-6&&!deliveredDepots.has(depId0))throwParcel();
}
if(Math.abs(s.lane)>=2.919&&Math.sign(s.laneVel)===Math.sign(s.lane))s.laneVel*=-.15;
const curveBank=clamp(-curv*s.speed*.30,-.15,.15);
const targetRoll=clamp(-s.laneVel*(.066+s.drift*.020)+curveBank,-.58,.58);
s.roll=mix(s.roll,targetRoll,ease(10.5,dt));
const targetSlip=driftHeld?clamp(-s.steer*.34-s.laneVel*.022,-.42,.42):0;
s.driftSlip=mix(s.driftSlip,targetSlip,ease(11,dt));
// 3D Ramp Airborne Jump Physics + 360° Air Trick Spin + Super Landing Squash!
if(s.airSpin>0){s.airSpin+=dt*11.5;if(s.airSpin>=tau)s.airSpin=0;}
if(s.jumpY>0||s.jumpVel>0){
 s.jumpVel-=19.5*dt;
 s.jumpY+=s.jumpVel*dt;
 if(s.jumpY<=0){
  const trickLand=s.airTrickDone;
  s.jumpY=0;s.jumpVel=0;s.airSpin=0;s.airTrickDone=false;s.landSquash=1.0;s.suspVel-=4.6;
  if(trickLand){s.wheelie=.12;triggerTurbo(1.65,"完美落地喷射",69);}
  else s.turboTimer=Math.max(s.turboTimer,.75);
  stampKick=Math.max(stampKick,.68);
  triggerStampBurst();
  if(sound.jump)sound.jump(true);
 }
}
// Forza-style 2-wheel spring-damper suspension + brake fork-dive + CWW wheelie lift!
const roadBump=(s.jumpY<=.04&&s.speed>10)?Math.sin(s.distance*1.9)*Math.cos(s.distance*.73)*(s.onShoulder?3.4:.55):0;
s.suspVel+=(-78*s.suspY-10.2*s.suspVel+roadBump)*dt;
s.suspY=clamp(s.suspY+s.suspVel*dt,-.11,.09);
s.wheelie*=Math.exp(-4.2*dt);
s.landSquash*=Math.exp(-9.5*dt);
s.bumpShake*=Math.exp(-8.0*dt);
stampKick*=Math.exp(-5.5*dt);
chronoWarpKick*=Math.exp(-2.8*dt);if(chronoWarpKick<.005)chronoWarpKick=0;
// Interactive Gameplay Checks: Jump Ramps, Wind Boost Rings (Ground & Aerial), Road Hazards & Near-Misses!
if(!touring&&tourExit<0){
 const baseSlot=Math.floor(s.distance/56);
 for(let idx=Math.max(3,baseSlot-1);idx<=baseSlot+2;idx++){
  const item=gameplaySlot(idx);if(!item)continue;
  if(item.type==='ramp'){
   if(Math.abs(s.distance-item.s)<2.9&&Math.abs(s.lane-item.lane)<1.45&&s.jumpY<.25&&!hitSlots.has('r'+idx)){
    hitSlots.add('r'+idx);
    s.jumpVel=8.6+s.speed*.065;s.jumpY=.12;
    s.turboCharge=Math.min(1,s.turboCharge+.35);
    const g=addPoints(30);
    if(sound.jump)sound.jump(false);
    showToast("坡道飞跃 · +"+g+" · 空中按空格特技",1.3);
   }
   if(Math.abs(s.distance-item.ringS)<3.6&&!hitSlots.has('a'+idx)){
    if(Math.abs(s.lane-item.lane)<1.95&&Math.abs((s.jumpY+1.0)-item.ringY)<1.75){
     hitSlots.add('a'+idx);
     const g=addPoints(60,'空中穿环');addTime(3.2);s.streak+=2;checkFever();s.turboCharge=1;
     triggerTurbo(2.4,"空中穿环 · +"+g+" · 计时 +3.2s",70);
     triggerStampBurst();if(sound.windRing)sound.windRing(true);
    }
   }
  }else if(item.type==='ring'){
   if(Math.abs(s.distance-item.s)<3.2&&!hitSlots.has('w'+idx)){
    if(Math.abs(s.lane-item.lane)<1.85&&s.jumpY<2.2){
     hitSlots.add('w'+idx);
     const perfectRing=s.drift>.25||s.turboTimer>.2;
     const g=addPoints(perfectRing?45:25,perfectRing?'完美穿环':'顺风气环');addTime(perfectRing?3.5:2.5);s.streak++;checkFever();s.turboCharge=perfectRing?1:Math.min(1,s.turboCharge+.40);
     triggerTurbo(perfectRing?2.0:1.55,(perfectRing?"完美漂移穿环 · 满格涡轮 +":"顺风气环 · +")+g+" · 计时 +"+(perfectRing?"3.5s":"2.5s"),perfectRing?70:66);
     triggerStampBurst();if(sound.windRing)sound.windRing(perfectRing);
    }
   }
  }else if(item.type==='hazard'||item.type==='chicane'||item.type==='roller'){
   if(Math.abs(s.distance-item.s)<2.2&&!hitSlots.has('h'+idx)){
    hitSlots.add('h'+idx);
    const hLanes=item.type==='chicane'?item.lanes:[item.type==='roller'?(Math.sin(s.time*curDiff().rollerSpd+item.phase)*item.amp):item.lane];
    let minLat=99;for(const hl of hLanes)minLat=Math.min(minLat,Math.abs(s.lane-hl));
    if(s.jumpY>.72){
     const g=addPoints(25,'凌空飞越');addTime(1.0);showToast("凌空飞越路障 · +"+g,1.2);
    }else if(minLat<.95){
     if(s.feverTimer>0){
      s.feverSmashes++;s.suspVel-=2.4;
      const g=addPoints(40,'狂热碾碎');s.bumpShake=.45;triggerStampBurst();if(sound.windRing)sound.windRing(false);
      showToast("狂热撞碎路障 · +"+g,1.1);
     }else{
      const pen=curDiff().hitPen;s.hits++;s.suspVel-=3.6;
      s.speed=Math.max(C.slow,s.speed*.66);s.bumpShake=1.15;s.hitFlash=1.0;s.streak=0;s.comboTimer=0;s.turboTimer=0;s.cwwWindow=0;
      if(s.mode==='race')s.timeLeft=Math.max(0,s.timeLeft-pen);
      if(sound.hazardBump)sound.hazardBump();
      showToast("撞击路障 · 扣时 -"+pen.toFixed(1)+"s",1.4);
     }
    }else if(minLat<2.15){
     const g=addPoints(30,'极限擦肩');addTime(1.5);s.streak++;checkFever();s.turboCharge=Math.min(1,s.turboCharge+.35);
     s.turboTimer=Math.max(s.turboTimer,.75);
     if(sound.nearMiss)sound.nearMiss();
     showToast("极限擦肩 · +"+g+" · 氮气+35% · 计时 +1.5s",1.2);
     progBounty('nearmiss',1);
    }
   }
  }
 }
 // Risk-Reward Outer-Apex Glowing Road Boost Pads (Mario Kart / Burnout surge!)
 if(typeof activeBoostPads!=='undefined'&&s.jumpY<.35){
  for(const bp of activeBoostPads){
   if(hitSlots.has(bp.id))continue;
   if(Math.abs(s.distance-bp.s)<3.0&&Math.abs(s.lane-bp.lane)<1.25){
    hitSlots.add(bp.id);
    const g=addPoints(40,'涡轮加速带');addTime(1.2);s.streak++;checkFever();
    s.turboCharge=Math.min(1,s.turboCharge+.35);state.landSquash=Math.max(state.landSquash,.62);
    triggerTurbo(1.45,"涡轮加速带 · +"+g+" · 计时 +1.2s",72);
    progBounty('pad',1);
   }
  }
 }
 // Collect Apex-Guide Floating Wind Chimes!
 if(typeof activeChimes!=='undefined'){
  let chimeDirty=false;
  for(const ch of activeChimes){
   if(collectedChimes.has(ch.id))continue;
   if(Math.abs(s.distance-ch.s)<2.4&&Math.abs(s.lane-ch.lane)<1.42&&s.jumpY<2.4){
    collectedChimes.add(ch.id);
    s.chimes++;addPoints(10);s.turboCharge=Math.min(1,s.turboCharge+.08);
    put(windChimes,ch.idx,0,-80,0,.0001,.0001,.0001,0,0,0);chimeDirty=true;
    if(sound.chimePickup)sound.chimePickup(s.chimes);
    progBounty('chime',1);
   }
  }
  if(chimeDirty)windChimes.instanceMatrix.needsUpdate=true;
 }
 if(s.streak>s.maxStreak)s.maxStreak=s.streak;
 if(hitSlots.size>80)hitSlots.clear();
 if(collectedChimes.size>180)collectedChimes.clear();
 if(s.mode==='race'&&s.running&&!s.finished&&!sprintNotified&&s.distance>=1800){
  sprintNotified=true;chronoWarpKick=Math.max(chronoWarpKick,.45);
  showToast("终点钟楼 · 最后 360 米全力冲刺！",2.0);
 }
 if(s.mode==='race'&&s.running&&!s.finished&&s.climaxTimer<=0&&s.distance>=2160){
  s.climaxTimer=.55;s.confettiTimer=1.6;chronoWarpKick=.85;
  if(sound.terminusBell)sound.terminusBell();
  showToast("抵达风邮总站 · 钟楼凯旋",1.6);
  return;
 }
}
// Advance 3D parabolic flying express mail parcel animation
if(parcelAnim.active){
 parcelAnim.t+=dt/.52;
 if(parcelAnim.t>=1){parcelAnim.active=false;}
}
changeLens((Number(keys.has("e"))-Number(keys.has("q")))*dt*.86);s.w=mix(s.w,s.target,ease(8,dt));if(Math.abs(s.target-s.w)<.0001)s.w=s.target;
if(!pointers.size){const decay=Math.exp(-5.2*dt);s.yaw*=decay;s.pitch*=decay;if(Math.abs(s.yaw)+Math.abs(s.pitch)<.0005){s.yaw=0;s.pitch=0;}}
if(touring){tourTime+=dt;if(tourTime>=15)setTour(false);}else if(tourExit>=0){tourExit+=dt;if(tourExit>=.65)tourExit=-1;}
if(s.distance>=s.next){s.next+=72;}}
function sealLane(){return (Math.floor((state.next-65)/72)%2===0?-1:1)*1.65;}
function shift(now,prev,val,reset){dustU[prev].value=reset?val:dustU[now].value;dustU[now].value=val;}
function draw(dt,reset=false){const s=state,c=Math.floor(s.distance/20);if(c!==chunkId){restock(c);chunkId=c;}strip.position.z=mod(s.distance,20);showWaypoints(strip.position.z);
// 2160 m 3-Chapter Grand Tour: (1) Windmill & Gothic Citadel -> (2) Roman Stone Aqueduct & Pine Campanile -> (3) Cliff Lighthouse & Turquoise Lake Village.
bike.position.set(center(s.distance)+s.lane,.035+(reset?0:(s.jumpY+s.suspY-s.landSquash*.055)),0);
const airPitch=reset?0:clamp(s.jumpVel*.024+s.wheelie+s.pitchBike-s.brake*.048,-.16,.28);
bike.rotation.set(airPitch,-Math.atan(slope(s.distance))-(reset?0:((s.laneVel||0)*.022+s.driftSlip+s.airSpin)),s.roll,"YXZ");
// Sync Twin Multi-Layer Turbo Afterburner Flames, Continuous Twin Tailpipe Exhaust Puffs, Backfire Pop Glow & 28-Spark Drift Trails!
turboFlames.visible=!reset&&s.turboTimer>.02;
if(turboFlames.visible){
 turboFlames.position.copy(bike.position);turboFlames.rotation.copy(bike.rotation);
 const fl=.84+.34*Math.sin(s.time*58)+.18*Math.cos(s.time*89);
 const fCol=s.feverTimer>0||s.turboPower>=80?'#d86cff':s.turboPower>=70?'#4ceeff':'#ffbc42';
 turboFlameMat.color.set(fCol);if(typeof turboHaloMat!=='undefined')turboHaloMat.color.set(fCol);
 turboFlames.scale.set(1,1,fl*Math.min(1.48,s.turboTimer*1.5+.52));
}
if(typeof tailpipePuffs!=='undefined'){
 tailpipePuffs.visible=!reset&&s.running;
 if(tailpipePuffs.visible){
  const spdN=clamp(s.speed/55,0,1),accBoost=clamp((s.accel||0)/16,0,1);
  const coldAir=weather.rain>.3||mountainU.mChapter.value.z>.4;
  exhaustPuffMat.color.set(s.turboTimer>0?'#d8f6ff':coldAir?'#e4eef4':'#f2ece0');
  exhaustPuffMat.opacity=(.24+spdN*.18+accBoost*.16)*(s.turboTimer>0?.75:1);
  for(let i=0;i<24;i++){
   const pipe=(i%2===0)?-.205:.205;
   const age=mod(s.time*(2.8+spdN*2.4+hash(i*13)*1.1)+i*.0417,1);
   const spread=(hash(i*19)-.5)*(.08+age*.44);
   const ex=bike.position.x+pipe+spread-s.roll*.12;
   const ey=bike.position.y+.50+age*(.34+.26*hash(i*23));
   const ez=bike.position.z+1.06+age*(1.35+spdN*2.4);
   const sc=(.32+age*1.35)*(1-age*.48);
   put(tailpipePuffs,i,ex,ey,ez,sc,sc,1,0,0,age*1.8+i);
  }
  tailpipePuffs.instanceMatrix.needsUpdate=true;
 }
}
if(typeof backfireGlow!=='undefined'){
 const bfOn=!reset&&s.running&&s.speed>36&&(s.accel||0)<-6&&Math.sin(s.time*38)>.45;
 backfireGlow.visible=bfOn;
 if(bfOn){
  backfireGlow.position.copy(bike.position);backfireGlow.rotation.copy(bike.rotation);
  backfireMat.opacity=.72+.25*Math.sin(s.time*62);
  const bSc=.85+.45*Math.random();backfireGlow.scale.set(bSc,bSc,1);
 }
}
driftSparks.visible=!reset&&s.drift>.25&&s.jumpY<=.08&&s.speed>18;
if(driftSparks.visible){
 driftSparkMat.color.set(s.turboCharge>=.90?'#ff66f4':s.turboCharge>=.55?'#4ceeff':'#ffcf52');
 for(let i=0;i<28;i++){
  const age=mod(s.time*(2.6+hash(i*17)*1.9)+i*.113,1);
  const sideBias=-Math.sign(s.driftSlip||s.steer||1);
  const sx=bike.position.x+sideBias*(.20+age*(1.05+hash(i*29)*1.15))+(hash(i*13)-.5)*.34;
  const sy=bike.position.y+.12+age*(.62+hash(i*23)*.72)-age*age*.62;
  const sz=bike.position.z+.82+age*(2.1+hash(i*31)*1.9);
  const sc=(1-age)*(.78+.58*hash(i*41));
  put(driftSparks,i,sx,Math.max(.05,sy),sz,sc,sc,sc*(1.2+age*1.6),0,sideBias*.35,0);
 }
 driftSparks.instanceMatrix.needsUpdate=true;
}
// Sync QQ-Speed Ground Drift Skid Marks, Billowing Tire Smoke, Rolling Cross-Boulder & Fever Overdrive Aura!
const activeDrift=!reset&&s.drift>.28&&s.jumpY<=.08&&s.speed>18;
if(activeDrift){
 const yawB=bike.rotation.y;
 for(const off of [-.14,.14]){
  skidRing[skidCursor]={s:s.distance-.65,x:bike.position.x+off,yaw:yawB};
  skidCursor=(skidCursor+1)%36;
 }
}
let skCnt=0;
for(let i=0;i<skidRing.length;i++){
 const sk=skidRing[i];if(!sk)continue;
 const dz=s.distance-sk.s;
 if(dz>-.5&&dz<28){put(driftSkids,skCnt++,sk.x,.045,dz,1,1,1,0,sk.yaw,0);}
}
driftSkids.visible=!reset&&skCnt>0;driftSkids.count=skCnt;if(skCnt>0)driftSkids.instanceMatrix.needsUpdate=true;
driftSmoke.visible=activeDrift;
if(driftSmoke.visible){
 const chD=mod(s.distance,2160);
 driftSmokeMat.color.set(chD<620?'#f6eedb':chD<1300?'#f09662':'#cceeff');
 for(let i=0;i<20;i++){
  const age=mod(s.time*(2.2+hash(i*19)*1.4)+i*.05,1);
  const sideBias=-Math.sign(s.driftSlip||s.steer||1);
  const sx=bike.position.x+sideBias*(.18+age*1.35)+(hash(i*37)-.5)*.52;
  const sy=bike.position.y+.24+age*1.05;
  const sz=bike.position.z+.95+age*3.1;
  const sc=(.48+age*1.65)*(1-age*.42);
  put(driftSmoke,i,sx,sy,sz,sc,sc,1,0,0,age*2.2+i);
 }
 driftSmoke.instanceMatrix.needsUpdate=true;
}
tailRibbons.visible=!reset&&s.speed>44;
if(tailRibbons.visible){
 tailRibbons.position.copy(bike.position);tailRibbons.rotation.copy(bike.rotation);
 const spF=clamp((s.speed-44)/32,0,1);
 tailRibbonMat.opacity=.26+.52*spF;
 tailRibbons.scale.set(1,1,.65+spF*1.35);
}
brakeBloom.visible=!reset&&(s.brake>.2||s.drift>.45);
if(brakeBloom.visible){
 brakeBloom.position.set(bike.position.x,bike.position.y+.76,bike.position.z+.96);
 brakeBloomMat.opacity=.45+s.brake*.48+s.drift*.22;
}
feverHalo.visible=!reset&&s.feverTimer>0;
if(feverHalo.visible){
 feverHalo.position.set(bike.position.x,bike.position.y+.35,bike.position.z);
 feverHalo.rotation.y=s.time*4.5;
 const fp=1+.08*Math.sin(s.time*14);feverHalo.scale.set(fp,1,fp);
}
// Sync nearest active Rolling Cross-Boulder hazard + ground caution halo!
{
 let foundR=null;
 const bSlot=Math.floor(s.distance/56);
 for(let idx=Math.max(6,bSlot);idx<=bSlot+4;idx++){
  const it=gameplaySlot(idx);
  if(it&&it.type==='roller'&&it.s>s.distance-6&&it.s<s.distance+165){foundR=it;break;}
 }
 rollingBoulder.visible=!reset&&!!foundR;
 rollerHalo.visible=rollingBoulder.visible;
 if(rollingBoulder.visible){
  const rLane=Math.sin(s.time*curDiff().rollerSpd+foundR.phase)*foundR.amp;
  const rx=center(foundR.s)+rLane,ry=surface(rx,foundR.s)+.74;
  rollingBoulder.position.set(rx,ry,s.distance-foundR.s);
  rollingBoulder.rotation.z=-rLane*1.8;rollingBoulder.rotation.x=s.time*2.2;
  rollerHalo.position.set(rx,surface(rx,foundR.s)+.05,s.distance-foundR.s);
  const hp=.92+.14*Math.sin(s.time*9);rollerHalo.scale.set(hp,hp,1);
 }
}
// Sync Landing Impact Shockwave Ring & Parabolic Parcel Golden Trail!
landRing.visible=!reset&&s.landSquash>.06;
if(landRing.visible){
 const prog=1-s.landSquash;
 landRing.position.set(bike.position.x,.06,bike.position.z);
 const lrSc=.65+prog*2.8;landRing.scale.set(lrSc,lrSc,1);
 landRingMat.opacity=s.landSquash*.68;
}
// Sync 2160m Grand Postal Terminus Clocktower Archway & 3D Fluttering Wax-Sealed Letter Confetti!
terminusArch.visible=s.mode==='race'&&s.distance>1955&&s.distance<2210;
if(terminusArch.visible){
 const tx=center(2160),ty=surface(tx,2160);
 terminusArch.position.set(tx,ty-.04,s.distance-2160);
 terminusArch.rotation.y=-Math.atan(slope(2160));
 if(terminusBell)terminusBell.rotation.z=Math.sin(s.time*(s.climaxTimer>0?11:2.4))*(s.climaxTimer>0?.38:.08);
}
confettiLetters.visible=!reset&&s.confettiTimer>0;
if(confettiLetters.visible){
 const prog=1-clamp(s.confettiTimer/1.6,0,1);
 for(let i=0;i<22;i++){
  const ang=i*2.399+prog*3.2,rad=.45+prog*(2.2+hash(i*17)*2.6);
  const lx=bike.position.x+Math.cos(ang)*rad;
  const ly=bike.position.y+1.1+Math.sin(prog*Math.PI)*2.4+hash(i*23)*1.6-prog*1.1;
  const lz=bike.position.z+Math.sin(ang)*rad*.8-prog*1.8;
  const sc=Math.max(.05,1-prog*.65);
  put(confettiLetters,i,lx,Math.max(.12,ly),lz,sc,sc,sc,prog*7+i,prog*5+i*2,prog*6);
 }
 confettiLetters.instanceMatrix.needsUpdate=true;
}
if(typeof airWisps!=='undefined'){
 airWisps.visible=!reset&&s.speed>46;
 if(airWisps.visible){
  const wF=clamp((s.speed-46)/32,0,1);
  airWispMat.opacity=.18+.34*wF;
  for(let i=0;i<14;i++){
   const p=mod(s.time*(3.6+hash(i*17)*2.2)+i*.21,1);
   const side=(i%2?1:-1)*(.78+hash(i*23)*1.55);
   const wy=.35+hash(i*29)*1.35;
   const wz=-3.8+p*11.5;
   put(airWisps,i,bike.position.x+side,bike.position.y+wy,bike.position.z+wz,1,1,.65+wF*1.2,0,0,0);
  }
  airWisps.instanceMatrix.needsUpdate=true;
 }
}
// Animate Ghost of Tsushima Guiding Wind Streamers curving toward upcoming Postal Depot & 3-World Rear-Tire Road Dust!
if(typeof depotWindRibbons!=='undefined'){
 const dNext=nextDepotDist(),dRemW=dNext-s.distance,wDepId=Math.round((dNext-63)/266);
 const windGuideOn=!reset&&s.running&&!touring&&dRemW>8&&dRemW<115&&!deliveredDepots.has(wDepId);
 depotWindRibbons.visible=windGuideOn;
 if(windGuideOn){
  if(wDepId!==lastWindDepotId&&dRemW<88){lastWindDepotId=wDepId;if(sound.guidingWind)sound.guidingWind();}
  guideWindMat.opacity=.22+.18*Math.sin(s.time*4.5);
  for(let i=0;i<10;i++){
   const p=mod(s.time*(.85+hash(i*13)*.45)+i*.1,1);
   const gz=-2.5-p*26;
   const gx=center(s.distance-gz)+T.MathUtils.lerp(s.lane,3.4,p*p)+Math.sin(p*6+i)*.55;
   const gy=surface(gx,s.distance-gz)+.45+Math.sin(p*Math.PI)*.95+hash(i*19)*.4;
   put(depotWindRibbons,i,gx,gy,gz,1,1,.75+p*.65,0,-Math.atan(slope(s.distance-gz))-.18*p,0);
  }
  depotWindRibbons.instanceMatrix.needsUpdate=true;
 }
}
if(typeof roadDust!=='undefined'){
 const dustOn=!reset&&s.jumpY<=.08&&s.speed>22;
 roadDust.visible=dustOn;
 if(dustOn){
  const chD=mod(s.distance,2160),wetMist=weather.rain>.30;
  roadDustMat.color.set(wetMist?'#d8eef8':chD<620?'#ecd6aa':chD<1300?'#e68852':'#b4d4de');
  roadDustMat.opacity=(.24+clamp((s.speed-22)/45,0,1)*.26)*(wetMist?1.25:1);
  for(let i=0;i<18;i++){
   const age=mod(s.time*(2.4+hash(i*17)*1.5)+i*.0555,1);
   const dx=bike.position.x+(hash(i*23)-.5)*(.36+age*1.35);
   const dy=bike.position.y+.20+age*(wetMist?1.15:.85);
   const dz=bike.position.z+1.05+age*(wetMist?4.4:3.8);
   const sc=(.45+age*1.55)*(1-age*.45);
   put(roadDust,i,dx,dy,dz,sc,sc,1,0,0,age*1.8+i);
  }
  roadDust.instanceMatrix.needsUpdate=true;
 }
}
thrownParcel.visible=!reset&&parcelAnim.active;
parcelTrail.visible=thrownParcel.visible;
if(thrownParcel.visible){
 const pt=clamp(parcelAnim.t,0,1);
 const px=T.MathUtils.lerp(parcelAnim.sx,parcelAnim.tx,pt);
 const pz=T.MathUtils.lerp(parcelAnim.sz,parcelAnim.tz,pt);
 const py=T.MathUtils.lerp(parcelAnim.sy,parcelAnim.ty,pt)+Math.sin(pt*Math.PI)*3.8;
 thrownParcel.position.set(px,py,pz);
 thrownParcel.rotation.set(pt*8.5,pt*6.2,pt*4.4);
 for(let i=0;i<10;i++){
  const tp=clamp(pt-i*.035,0,1);
  const tx=T.MathUtils.lerp(parcelAnim.sx,parcelAnim.tx,tp);
  const tz=T.MathUtils.lerp(parcelAnim.sz,parcelAnim.tz,tp);
  const ty=T.MathUtils.lerp(parcelAnim.sy,parcelAnim.ty,tp)+Math.sin(tp*Math.PI)*3.8;
  const sc=Math.max(.01,(1-i/10)*(pt>0?1:0));
  put(parcelTrail,i,tx,ty,tz,sc,sc,sc,0,0,0);
 }
 parcelTrail.instanceMatrix.needsUpdate=true;
}
const depRem=nextDepotDist()-s.distance,depId=Math.round((nextDepotDist()-63)/266);
const inDeliv=!reset&&s.running&&!touring&&depRem>=-10&&depRem<=58&&!deliveredDepots.has(depId);
mailBeaconMat.uniforms.uPulse.value=inDeliv?(depRem>=4&&depRem<=36?1.0:.55):0;
if(typeof mailGroundRing!=='undefined'&&mailGroundRing.visible){
 const grP=1+.14*Math.sin(s.time*6.2)+(inDeliv?.22:0);
 mailGroundRing.scale.set(grP,grP,1);
 mailGroundRingMat.opacity=inDeliv?.88:.48;
}
if(typeof mailFloatSign!=='undefined'&&mailFloatSign.visible){
 mailFloatSign.rotation.y=s.time*2.2;
 mailFloatSign.position.y=surface(mailFloatSign.position.x,nextDepotDist())+4.25+Math.sin(s.time*4.2)*.26;
}
bikeWake.value.set(bike.position.x,bike.position.z,clamp((s.speed-8)/26,0,1.35)*(s.jumpY>.4?.2:1),strip.position.z);
land.position.set(bike.position.x*.92,0,0);
if(farAlpsMesh)farAlpsMesh.position.x=bike.position.x*.065;
const tourCycle=2160;
const chPos=mod(s.distance,tourCycle);
const wCh2=T.MathUtils.smoothstep(chPos,540,700)*(1-T.MathUtils.smoothstep(chPos,1220,1380));
const wCh3=T.MathUtils.smoothstep(chPos,1220,1380)*(1-T.MathUtils.smoothstep(chPos,1980,2140));
const wCh1=Math.max(0,1-wCh2-wCh3);
mountainU.mChapter.value.set(wCh1,wCh2,wCh3);
const castleZ=mod(s.distance+318,tourCycle)-368;
castleEstate.position.set(0,0,castleZ);
castleEstate.userData.horizonFade.value=T.MathUtils.smoothstep(castleZ,-165,-125);
castleEstate.visible=castleZ>-165&&castleZ<312;
castleEstate.updateMatrixWorld(true);
const millZ=mod(s.distance+435,tourCycle)-485;
millEstate.position.set(0,0,millZ);
millEstate.userData.horizonFade.value=T.MathUtils.smoothstep(millZ,-240,-195);
millEstate.visible=millZ>-240&&millZ<195;
millEstate.updateMatrixWorld(true);
const aqZ=mod(s.distance-780+380,tourCycle)-380;
aqueductEstate.position.set(0,0,aqZ);
aqueductEstate.userData.horizonFade.value=T.MathUtils.smoothstep(aqZ,-200,-158);
aqueductEstate.visible=aqZ>-200&&aqZ<235;
aqueductEstate.updateMatrixWorld(true);
const lhZ=mod(s.distance-1500+380,tourCycle)-380;
lighthouseEstate.position.set(0,0,lhZ);
const lhFade=T.MathUtils.smoothstep(lhZ,-200,-158);
lighthouseEstate.userData.horizonFade.value=lhFade;
lighthouseEstate.visible=lhZ>-200&&lhZ<235;
lighthouseEstate.updateMatrixWorld(true);
arm.rotation.y=s.time*.46;sails.rotation.z=.35+s.time*.51;grassClock.value=s.time;
if(lighthouseRotor)lighthouseRotor.rotation.y=s.time*.55;
if(typeof bridgesRadar!=='undefined'&&bridgesRadar)bridgesRadar.rotation.y=-s.time*.95;
if(lakeSailboat){lakeSailboat.position.y=2.58+.10*Math.sin(s.time*1.35);lakeSailboat.rotation.z=.045*Math.sin(s.time*1.12);lakeSailboat.rotation.x=.025*Math.cos(s.time*.92);}
// Animate Chapter 1 Hot-Air Balloons (strictly Windmill Valley sky!), Chapter 2 Maple Leaves & Wish Sky-Lanterns, Chapter 3 Chiral Motes & Ethereal BT Strands!
ch1Balloons.visible=wCh1>.62;
if(ch1Balloons.visible){
 const bFade=T.MathUtils.smoothstep(wCh1,.62,.92);
 for(const bg of ch1Balloons.children){
  const u=bg.userData;
  bg.position.set(bike.position.x*.72+u.baseX+Math.sin(s.time*.18+u.phase)*6.5,u.baseY+Math.sin(s.time*.42+u.phase)*3.2,u.baseZ);
  bg.rotation.y=s.time*.08+u.phase;
  bg.scale.setScalar(u.baseSc*bFade);
 }
}
ch1SakuraPetals.visible=wCh1>.04;
if(ch1SakuraPetals.visible){
 const pSc=.92*Math.min(1,wCh1*2.2)*Math.max(0,1-weather.night*1.1);
 for(let i=0;i<44;i++){
  const ph=s.time*(.75+hash(i*19)*.65)+i*2.3;
  const pz=-mod(s.distance*.75+i*2.6+s.time*2.6,46)+3.5;
  const px=bike.position.x+(hash(i*29)-.5)*18+Math.sin(ph*1.3)*2.2;
  const py=.55+mod(5.2-s.time*(.34+hash(i*37)*.28)+i*.8,5.4);
  put(ch1SakuraPetals,i,px,py,pz,pSc,pSc,pSc,ph*1.6,ph*1.2,ph*2.0);
 }
 ch1SakuraPetals.instanceMatrix.needsUpdate=true;
}
ch2MapleLeaves.visible=wCh2>.04;
if(ch2MapleLeaves.visible){
 const lSc=.85*Math.min(1,wCh2*2.2);
 for(let i=0;i<48;i++){
  const ph=s.time*(.9+hash(i*17)*.8)+i*2.1;
  const lz=-mod(s.distance*.85+i*2.4+s.time*3.2,44)+4;
  const lx=bike.position.x+(hash(i*23)-.5)*16+Math.sin(ph*1.4)*2.8;
  const ly=.6+mod(4.8-s.time*(.45+hash(i*31)*.35)+i*.7,5.2);
  put(ch2MapleLeaves,i,lx,ly,lz,lSc,lSc,lSc,ph*1.8,ph*1.3,ph*2.1);
 }
 ch2MapleLeaves.instanceMatrix.needsUpdate=true;
}
ch2SkyLanterns.visible=wCh2>.05;
if(ch2SkyLanterns.visible){
 ch2LanternSkyMat.opacity=.88*Math.min(1,wCh2*1.8);
 for(let i=0;i<28;i++){
  const seed=i*41+7,lx=bike.position.x+(hash(seed)-.5)*95+Math.sin(s.time*.35+i)*2.4;
  const ly=7.5+mod(s.time*(.62+hash(seed+3)*.45)+hash(seed+5)*38,38);
  const lz=-34-hash(seed+9)*125;
  const sc=.85+hash(seed+13)*.55;
  put(ch2SkyLanterns,i,lx,ly,lz,sc,sc,sc,0,s.time*.4+i,0);
 }
 ch2SkyLanterns.instanceMatrix.needsUpdate=true;
}
ch3ChiralMotes.visible=wCh3>.04;
if(ch3ChiralMotes.visible){
 chiralMat.opacity=.72*Math.min(1,wCh3*2.2);
 for(let i=0;i<42;i++){
  const ph=s.time*(.6+hash(i*19)*.5)+i*1.7;
  const mz=-5.5-mod(s.distance*.55+i*2.8,46);
  const mx=bike.position.x+(hash(i*29)-.5)*18+Math.cos(ph)*.9;
  const my=.55+mod(s.time*(.28+hash(i*41)*.25)+i*.8,4.2);
  const sc=.65+.45*Math.sin(ph*2.2);
  put(ch3ChiralMotes,i,mx,my,mz,sc,sc*1.5,sc,0,ph,0);
 }
 ch3ChiralMotes.instanceMatrix.needsUpdate=true;
}
ch3Strands.visible=wCh3>.05;
if(ch3Strands.visible){ch3StrandMat.uniforms.uAlpha.value=.38*Math.min(1,wCh3*1.6)*(1.-weather.night*.45);}
// === CHRONO-RIFT DIMENSIONAL ARCH PORTAL TRACKING (at 616m / 1300m / 2050m era boundaries) ===
{
 const portalStations=[[616,'#ffaa38','#ff4824','时空跃迁 · 云岚古道'],[1300,'#1ee8ff','#7e52ff','时空跃迁 · 布里吉斯湾'],[2050,'#3cf0b8','#ffd254','时空跃迁 · 风车谷']];
 let bestDz=9999,bestIdx=-1,bestS=0;
 for(let pi=0;pi<3;pi++){
  let dz=chPos-portalStations[pi][0];
  if(dz>tourCycle*.5)dz-=tourCycle;if(dz<-tourCycle*.5)dz+=tourCycle;
  if(Math.abs(dz)<Math.abs(bestDz)){bestDz=dz;bestIdx=pi;bestS=portalStations[pi][0];}
 }
 // dz < 0 means portal is ahead (-Z = bestDz); dz > 0 means portal just passed behind!
 const visRange=bestDz>-185&&bestDz<36;
 chronoPortal.visible=visRange;
 let portalProx=0;
 if(visRange){
  const [ps,cHexA,cHexB,pMsg]=portalStations[bestIdx];
  const worldS=s.distance-bestDz;
  chronoPortal.position.set(center(worldS),0,bestDz);
  chronoPortal.rotation.y=-Math.atan(slope(worldS));
  portalRingOuter.rotation.z=s.time*.42;
  portalRingInner.rotation.z=-s.time*.88;
  portalShards.rotation.z=s.time*.28;
  const pFade=T.MathUtils.smoothstep(bestDz,-185,-125)*(1.-T.MathUtils.smoothstep(bestDz,16,36));
  portalProx=Math.exp(-(bestDz*bestDz)/260.);
  portalCurtainU.uColA.value.set(cHexA);portalCurtainU.uColB.value.set(cHexB);
  portalCurtainU.uProx.value=portalProx;portalCurtainU.uFade.value=pFade;
  portalGlowMat.emissive.set(cHexA);portalGlowMat.emissiveIntensity=1.25+portalProx*1.35;
  portalLight.color.set(cHexA);portalLight.intensity=(14+portalProx*28)*pFade;
  // Trigger exhilaration warp pulse when physically flying through the portal center during live riding!
  if(s.running&&Math.abs(bestDz)<4.5&&lastPortalIdx!==bestIdx){
   lastPortalIdx=bestIdx;chronoWarpKick=1.0;addTime(8.0);
   if(typeof triggerOdradekPulse==='function')triggerOdradekPulse(true);
   if(s.mode==='race'&&(bestIdx===0||bestIdx===1)){
    const prevSplit=career.splits[bestIdx];
    const pd=el('paceDelta');
    if(prevSplit>0&&pd){
     const diffT=s.raceTime-prevSplit;
     pd.textContent=(diffT<=0?('▲ 领先纪录 '+Math.abs(diffT).toFixed(1)+'s'):('▼ 落后纪录 +'+diffT.toFixed(1)+'s'));
     pd.className='show '+(diffT<=0?'fast':'slow');
     paceUntil=s.time+2.6;
    }
    if(!prevSplit||s.raceTime<prevSplit){career.splits[bestIdx]=+s.raceTime.toFixed(2);saveCareer();}
   }
   showToast(pMsg+(s.mode==='race'?" · 检查点计时 +8s！":""),2.0);
  }
 }else if(Math.abs(bestDz)>45)lastPortalIdx=-1;
 const speedWarp=clamp((s.speed-45)/14,0,1)*.32;
 const liveWarp=clamp(Math.max(chronoWarpKick,portalProx*.85,speedWarp),0,1);
 lensU.chronoWarp.value=liveWarp;
 warpStarU.t.value=s.time;warpStarU.bikeX.value=bike.position.x;
 warpStarU.strength.value=clamp(Math.max(chronoWarpKick,portalProx*.95,clamp((s.speed-40)/18,0,1)*.65),0,1);
 warpStars.visible=warpStarU.strength.value>.02;
}
for(const wheel of wheels)wheel.rotation.x=-mod(s.distance/C.radius,tau);atmosphere(s.time);paintWeather();lightGroves();flagBreeze(s.time);
if(typeof skySwallows!=='undefined'){
 const bFade=(1-T.MathUtils.smoothstep(weather.night,.45,.82))*(1-T.MathUtils.smoothstep(weather.rain,.45,.82));
 skySwallows.visible=bFade>.01;
 if(skySwallows.visible){
  for(let i=0;i<14;i++){
   const tB=s.time*(.28+hash(i*13)*.16)+i*1.7;
   const bx=bike.position.x+(i%2?1:-1)*(14+hash(i*19)*36)+Math.sin(tB)*16;
   const by=14+hash(i*23)*18+Math.sin(tB*2.1+i)*2.4;
   const bz=-28-hash(i*29)*95+Math.cos(tB)*14;
   const flap=.45+.55*Math.sin(s.time*(7.5+hash(i*31)*3)+i*2.2);
   const bSc=(.95+hash(i*37)*.55)*bFade;
   put(skySwallows,i,bx,by,bz,bSc,bSc*flap,bSc,0,Math.atan2(Math.cos(tB)*16,-Math.sin(tB)*14),Math.cos(tB)*.28);
  }
  skySwallows.instanceMatrix.needsUpdate=true;
 }
}
if(typeof headlampCone!=='undefined'){
 const hGlow=clamp(weather.night*.95+weather.dusk*.48+weather.rain*.42+(mountainU.mChapter.value.z*.28),0,1);
 const hOp=T.MathUtils.smoothstep(hGlow,.06,.40)*.34;
 headlampCone.visible=hOp>.003;
 if(headlampCone.visible){
  headlampConeMat.opacity=hOp;
  const fwdX=-Math.sin(bike.rotation.y)*7.6,fwdZ=-Math.cos(bike.rotation.y)*7.6;
  headlampCone.position.set(bike.position.x+fwdX,bike.position.y+.44,bike.position.z+fwdZ);
  headlampCone.rotation.set(Math.PI/2-.11,bike.rotation.y,0,"YXZ");
 }
}
if(typeof valleyFireflies!=='undefined'){
 const isNightF=weather.night>.32,ffFade=isNightF?T.MathUtils.smoothstep(weather.night,.32,.68):(1-T.MathUtils.smoothstep(weather.rain,.35,.72))*.55;
 valleyFireflies.visible=ffFade>.02;
 if(valleyFireflies.visible){
  fireflyMat.color.set(isNightF?'#c6ff72':'#fff6d2');
  fireflyMat.opacity=(isNightF?.88:.42)*ffFade;
  for(let i=0;i<24;i++){
   const ph=s.time*(.8+hash(i*17)*.7)+i*1.9;
   const fz=-mod(s.distance*.55+i*2.1,34)+2;
   const fx=center(s.distance-fz)+(i%2?1:-1)*(3.8+hash(i*23)*8.5)+Math.sin(ph)*1.4;
   const fy=surface(fx,s.distance-fz)+.55+hash(i*29)*2.4+Math.cos(ph*1.4)*.45;
   const blink=isNightF?(.35+.65*Math.pow(.5+.5*Math.sin(s.time*(2.8+hash(i*31)*2.5)+i*3.1),2)):.75;
   const sc=(isNightF?1.25:.65)*blink;
   put(valleyFireflies,i,fx,fy,fz,sc,sc,sc,ph,ph*.7,0);
  }
  valleyFireflies.instanceMatrix.needsUpdate=true;
 }
}
if(lighthouseBeamMat)lighthouseBeamMat.uniforms.opacity.value=lhFade*(.05+weather.dusk*.22+weather.rain*.18+weather.night*.32);
alpineMaterial.color.setRGB(1,1,1);
shadow.position.set(bike.position.x,.039,.09);shadow.scale.y=1+(.8-weather.dir.y)*.25;
seal.visible=false;courierMotion(s.time,s.speed,s.roll);
skyUniforms.rainCover.value=weather.rain;skyUniforms.night.value=weather.night;skyUniforms.dusk.value=weather.dusk;rainFrame();
target.copy(bike.position);target.y+=1.2;if(reset)follow.copy(target);else follow.lerp(target,ease(5.2,dt));
// Forza Drift Camera Apex Swivel + slowroads.io Spring-Damped Speed G-Force Pull-Back!
driftCamYaw=reset?0:mix(driftCamYaw,s.driftSlip*.42,ease(6.5,dt));
camSpeedLag=reset?0:mix(camSpeedLag,clamp((s.speed-34)/44,0,1)*.58-s.brake*.32,ease(5.5,dt));
let yaw=s.yaw+bike.rotation.y-driftCamYaw,alt=.235+s.pitch;const len=Math.hypot(7.5+camSpeedLag,1.8);baseCam.set(Math.sin(yaw)*len*Math.cos(alt),len*Math.sin(alt),Math.cos(yaw)*len*Math.cos(alt)).add(follow);
const camStation=s.distance-baseCam.z;baseCam.y=Math.max(.65,baseCam.y,surface(baseCam.x,camStation)+.85);
const curvePeek=(reset||touring)?0:clamp(s.aheadCurv*140,-1.15,1.15);
aim.set(center(s.distance+10)+s.lane-1.40+curvePeek,1.93,-10);aim.lerp(target,Math.min(1,Math.abs(s.yaw)*.84+Math.abs(s.pitch)*.55));const vista=touring?T.MathUtils.smoothstep(tourTime,0,1.8)*(1-T.MathUtils.smoothstep(tourTime,3.6,6.6)):tourExit>=0?exitZoom*(1-T.MathUtils.smoothstep(tourExit,0,.65)):0;
 scenicZoom=vista;
 if(touring){
 const t=Math.min(1,tourTime/15);tourEye.getPoint(t,tourOffset);tourFocus.getPoint(t,tourLook);
 const blend=T.MathUtils.smoothstep(tourTime,0,1.05);
 baseCam.set(center(s.distance-tourOffset.z)+s.lane*.32+tourOffset.x,tourOffset.y,tourOffset.z).lerp(tourStart,1-blend);
 aim.set(center(s.distance-tourLook.z)+tourLook.x,tourLook.y,tourLook.z);
 const fortWorldZ=fort.position.z+14+castleEstate.position.z;
 if(castleEstate.visible&&fortWorldZ<-30)aim.lerp(tempV.set(fort.position.x-15,40,fortWorldZ),vista);
 else aim.lerp(tempV.set(bike.position.x-18,28,-220),vista);
 const portrait=T.MathUtils.smoothstep(tourTime,5.5,8.2)*(1-T.MathUtils.smoothstep(tourTime,10.7,13.3));
 aim.lerp(tempV.set(bike.position.x,.98,-2.8),portrait*.88).lerp(tourStartAim,1-blend);
 }else if(tourExit>=0){const blend=T.MathUtils.smoothstep(tourExit,0,.65);baseCam.lerp(exitFrom,1-blend);aim.lerp(exitAim,1-blend);}
 else if(!reset&&s.introTimer>0){
  const ib=clamp(s.introTimer/2.25,0,1),sw=ib*ib*(3-2*ib);
  tempV.set(bike.position.x-2.35,bike.position.y+1.32,bike.position.z-3.15);
  baseCam.lerp(tempV,sw);
  tempV.set(bike.position.x,bike.position.y+1.18,bike.position.z+.15);
  aim.lerp(tempV,sw*.92);
 }
 // Keep the whole view to the rider inside the central arch on both approaches.
 const roadAtEye=center(s.distance-baseCam.z), bridgeZ=trailBridge.position.z+strip.position.z;
 const approach=1-T.MathUtils.smoothstep(Math.abs(bridgeZ-baseCam.z*.5),13,39);
 const halfWidth=mix(3.50,2.75,approach),side=baseCam.x-roadAtEye;
 baseCam.x=roadAtEye+clamp(side,-halfWidth,halfWidth);
 baseCam.y=mix(baseCam.y,Math.min(baseCam.y,3.65),approach);
 reset=reset||resetTrail;resetTrail=false;
 const dynZoom=reset?0:(stampKick*1.8+(s.turboTimer>0?4.8:0)+clamp((s.accel||0)*.14,-1.4,2.4));
 const shakeX=reset?0:(Math.sin(s.time*58)*s.bumpShake*.16+Math.sin(s.time*42)*(s.turboTimer>0?.026:0)+(s.onShoulder?Math.sin(s.time*78)*.035:0));
 const shakeY=reset?0:(Math.cos(s.time*49)*s.bumpShake*.12-s.landSquash*.11+(s.onShoulder?Math.cos(s.time*66)*.025:0));
 cam.up.set((reset||touring)?0:clamp(-s.roll*.10,-.05,.05),1,0).normalize();
 cam.position.copy(baseCam);cam.position.x+=shakeX;cam.position.y+=shakeY;cam.lookAt(aim);cam.fov=62-29*vista+11.5*clamp((s.speed-32)/26,0,1)+dynZoom;cam.updateProjectionMatrix();cam.updateMatrixWorld();anchor.copy(target).project(cam);const ax=anchor.x,ay=anchor.y;
const tourLens=touring?1-T.MathUtils.smoothstep(tourTime,0,1):tourExit>=0?T.MathUtils.smoothstep(tourExit,0,.65):1;
const width=s.w*tourLens,spread=1+.72*width,curve=.30*width*width;cam.position.sub(target).multiplyScalar(1/spread).add(target);cam.position.y=Math.max(.60,cam.position.y);cam.fov=T.MathUtils.radToDeg(2*Math.atan(Math.tan(T.MathUtils.degToRad(cam.fov*.5))*spread*(1+curve)));cam.updateProjectionMatrix();cam.updateMatrixWorld();tempV.copy(target).project(cam);cam.projectionMatrix.elements[8]+=tempV.x-ax;cam.projectionMatrix.elements[9]+=tempV.y-ay;cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();lensU.anchor.value.set(ax*.5+.5,ay*.5+.5);lensU.curve.value=curve;
sky.position.copy(cam.position);dustU.prior.value.copy(previousPV);previousPV.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);if(reset)dustU.prior.value.copy(previousPV);
shift("travel","oldTravel",mod(s.distance,34),reset);
shift("cycle","oldCycle",mod(Math.floor(s.distance/34)*.618034,1),reset);
shift("time","oldTime",s.time,reset);
shift("phase66","old66",mod(s.distance/66,tau),reset);
shift("phase39","old39",mod(s.distance/39,tau),reset);
shift("h1","oldH1",mod(s.distance*.065,tau),reset);
shift("h2","oldH2",mod(s.distance*.035,tau),reset);
shared.clock.value=s.time;shared.storm.value=weather.rain;renderPost(width);
if(!reset&&s.running){
 const shelterZ=shelter.position.z+strip.position.z,lap=Math.floor(s.distance/tourCycle);
 const millNear=millEstate.visible?(1-T.MathUtils.smoothstep(Math.abs(millZ-35),35,140)):0;
 const aqNear=aqueductEstate.visible?(1-T.MathUtils.smoothstep(Math.abs(aqZ+35),30,130)):0;
 const lhNear=lighthouseEstate.visible?(1-T.MathUtils.smoothstep(Math.abs(lhZ+35),30,140)):0;
 sound.update(dt,s,weather,{bridgeZ,shelterNear:shelter.visible&&Math.abs(shelterZ)<10,depotId:Math.floor((s.distance+80)/266),millNear,aqNear,lhNear,abbeyCue:aqueductEstate.visible&&aqZ>-55&&aqZ<-25,lighthouseCue:lighthouseEstate.visible&&lhZ>-60&&lhZ<-30,lap});
}
if(s.time-hudTime>.08||reset){const kmh=Math.round(s.speed*3.6),vEl=el("v");if(vEl){vEl.textContent=kmh;vEl.classList.toggle("hot",kmh>=210);}const gb=el("gearBadge");if(gb)gb.textContent=kmh>=235?"MAX":kmh>=185?"G5":kmh>=140?"G4":kmh>=95?"G3":kmh>=55?"G2":"G1";const rTicks=el("rpmTicks");if(rTicks){const lit=Math.round(clamp(kmh/275,0,1)*12);const cs=rTicks.children;for(let i=0;i<cs.length;i++){cs[i].className='rpmTick'+(i<lit?(i>=10?' red':i>=8?' hi':' on'):'');}}el("km").textContent=(s.distance/1000).toFixed(2)+" km";el("score").textContent=s.points+" 分 · 邮包 "+s.delivered+(s.feverTimer>0?" · 狂热×2":"");const inTutor=s.mode==='tutor'&&s.running&&!touring;const paceOn=!inTutor&&s.time<=paceUntil;const windOn=!inTutor&&!paceOn&&s.windDir!==0;const sharp=!inTutor&&!paceOn&&!windOn&&s.running&&!touring&&s.speed>26&&Math.abs(s.aheadCurv)>.0052;const cc=el("cornerCue");if(cc){cc.classList.toggle("show",sharp);if(sharp)cc.textContent=s.aheadCurv>0?"前方急右弯 · 准备起漂":"前方急左弯 · 准备起漂";}const tb=el("turboBar");if(tb){tb.value=s.turboTimer>0?1:s.turboCharge;tb.classList.toggle("t2",s.turboCharge>=.55&&s.turboCharge<.90);tb.classList.toggle("t3",s.turboCharge>=.90||s.turboPower>=70);}const sb=el("streakBadge");if(sb)sb.textContent=s.drift>.25?(s.driftTier>=3?"三段满格！":s.driftTier===2?"二段涡轮":s.driftTier===1?"一段蓄气":"甩尾中…"):(s.streak>1?("×"+s.streak):"");const cw=el("comboWrap"),cf=el("comboFill");if(cw&&cf){cw.classList.toggle("show",s.streak>1&&s.comboTimer>0);cf.style.width=(clamp(s.comboTimer/6,0,1)*100).toFixed(0)+"%";}const rm=el("routeMap"),rd=el("routeDot");if(rm&&rd){rm.classList.toggle("show",s.mode==='race'&&s.running&&!touring);rd.style.left=(clamp(s.distance/2160,0,1)*100).toFixed(1)+"%";}const pd=el("paceDelta");if(pd&&!paceOn)pd.className="";const rt=el("raceTimer");if(rt){rt.style.display=(s.mode==='race'||s.mode==='tutor')?'inline':'none';if(s.mode==='race'){rt.textContent=s.timeLeft.toFixed(1)+"s";rt.classList.toggle("low",s.timeLeft<8);}else if(s.mode==='tutor'){rt.textContent="实操教学";rt.classList.remove("low");}}const rb=el("raceBar");if(rb)rb.value=clamp(s.distance/2160,0,1);const bp=el("bountyPill"),bt=el("bountyTxt"),bf=el("bountyFill");if(bp){bp.classList.toggle("show",s.running&&!touring&&!inTutor);if(bt)bt.textContent="悬赏 · "+activeBounty.label+" ("+activeBounty.cur+"/"+activeBounty.goal+")";if(bf)bf.style.width=(clamp(activeBounty.cur/Math.max(1,activeBounty.goal),0,1)*100).toFixed(0)+"%";}const wb=el("windBanner");if(wb){wb.classList.toggle("show",windOn);if(windOn)wb.textContent=s.windDir>0?"左侧强阵风 · 反打方向稳住":"右侧强阵风 · 反打方向稳住";}const cb=el("cwwBtn");if(cb)cb.classList.toggle("show",s.running&&!touring&&s.cwwWindow>0);const gc=el("guideCue");if(gc){gc.classList.remove("show");}const tc=el("tutorCard");if(tc){tc.classList.toggle("show",inTutor);if(inTutor){const step=s.tutorStep,dots=el("tutorDots")?.children;if(dots)for(let i=0;i<dots.length;i++)dots[i].className='tutorDot'+(i<step?' done':i===step?' cur':'');const tag=el("tutorStepTag"),tit=el("tutorTitle"),dsc=el("tutorDesc"),fil=el("tutorFill"),doneR=el("tutorDoneRow"),skp=el("tutorSkip");if(tag)tag.textContent=step<5?('风邮驾校 '+(step+1)+' / 5'):'风邮驾校 · 全科通关';if(skp)skp.style.display=step<5?'inline-block':'none';if(doneR)doneR.classList.toggle("show",step>=5);let title="",desc="",prog=0,urgent=false;const mob=isTouchDev;if(step===0){title="第 1 步 · 轻松压弯转向";desc=mob?'点击下方 <span class="kbd">左</span> <span class="kbd">右</span> 体验压弯转向（已开启自动巡航）':'车辆已自动巡航！轻按 <span class="kbd">A</span> <span class="kbd">D</span> 左右压弯感受顺滑转向（按住 <span class="kbd">W</span> 可额外提速）';prog=s.tutorProg;}else if(step===1){title="第 2 步 · 甩尾漂移与松漂小喷";if(s.turboCharge>=.22){desc=mob?'听见叮声、火花已满！立刻<b>松开「漂移」</b>触发小喷！':'听见叮声、火花已满！立刻<b>松开 <span class="kbd">空格</span></b> 触发漂移小喷！';urgent=true;}else{desc=mob?'长按 <span class="kbd">漂移</span> + 左右转向擦出火花蓄满一段气槽':'按住 <span class="kbd">空格</span> + <span class="kbd">A / D</span> 甩尾蓄气，听见清脆「叮」声后松开';}prog=clamp(s.turboCharge/.24,0,1);}else if(step===2){title="第 3 步 · 王牌技巧 CWW 超级双喷";if(s.cwwWindow>0){desc=mob?'就是现在！立刻点击 <span class="kbd">双喷</span> 触发 284 KM/H 超级双喷！':'就是现在（已放慢时间）！再轻点一下 <span class="kbd">空格</span>（或 <span class="kbd">Shift</span>）触发 284 KM/H 双喷！';urgent=true;prog=1;}else if(s.turboCharge>=.22){desc='火花已满！松开 <span class="kbd">空格</span> 后，马上再点一下 <span class="kbd">空格</span> 接双喷！';urgent=true;prog=.75;}else{desc='按住 <span class="kbd">空格</span> + <span class="kbd">A / D</span> 甩尾蓄气，松开后紧接着再点一下 <span class="kbd">空格</span>';prog=clamp(s.turboCharge/.24,0,1)*.65;}}else if(step===3){title="第 4 步 · 坡道飞跃与空中 360° 特技";if(s.jumpY>.42&&!s.airTrickDone){desc='腾空时刻（已放慢时间）！立刻按一下 <span class="kbd">空格</span> 施展空中 360° 特技！';urgent=true;prog=.85;}else{desc='正前方路中央已生成专属练习坡道！对准冲上坡道腾空后按 <span class="kbd">空格</span>';prog=s.jumpY>.1?.5:.25;}}else if(step===4){title="第 5 步 · 驿站精准抛投派件";if(inDeliv){desc='已进入右侧金色驿站光环！按 <span class="kbd">J</span>（或点屏幕）抛投邮包拆封首封信笺！';urgent=true;prog=.92;}else{desc='右侧前方 <b>'+Math.max(0,Math.round(depRem))+' m</b> 处亮起金色驿站光环，靠近后按 <span class="kbd">J</span> 抛投邮包';prog=clamp(1-depRem/90,0,1)*.7;}}else{title="风邮使考核通关 · 奖励 +200 生涯积分";desc='只需 A/D、空格、J 三键即可畅玩全关卡！随时开启 2.16km 三世界限时竞速。';prog=1;}if(tit)tit.textContent=title;if(dsc)dsc.innerHTML=desc;if(fil)fil.style.width=(clamp(prog,0,1)*100).toFixed(0)+'%';tc.classList.toggle("action",urgent&&s.tutorPassTimer<=0);tc.classList.toggle("pass",s.tutorPassTimer>0||step>=5);}}const klS=el("klSteer"),klSp=el("klSpace"),klT=el("klThrow"),klG=el("klGas");if(klS)klS.className='klItem'+((keys.has('a')||keys.has('d')||keys.has('arrowleft')||keys.has('arrowright'))?' on':'');if(klSp)klSp.className='klItem'+(keys.has(' ')?' on':(s.cwwWindow>0||s.jumpY>.42)?' hot':'');if(klT)klT.className='klItem'+(keys.has('j')?' on':inDeliv?' hot':'');if(klG)klG.className='klItem'+((keys.has('w')||keys.has('arrowup'))?' on':'');const dv=el("dangerVignette");if(dv){dv.classList.toggle("hit",s.hitFlash>.15);dv.classList.toggle("coach",!!s.coachSlow&&s.hitFlash<=.15);dv.classList.toggle("fever",s.feverTimer>0&&s.hitFlash<=.15&&!s.coachSlow);dv.classList.toggle("sonic",kmh>=250&&s.hitFlash<=.15&&s.feverTimer<=0&&!s.coachSlow);}const db=el("deliverBtn");if(db){db.classList.toggle("show",inDeliv);if(inDeliv)db.textContent=(depRem>=4&&depRem<=36)?"精准抛投 +5s [J]":"抛投邮包 +3s [J]";}const chEl=el("chapterLabel");const chD=mod(s.distance,2160),chIdxNow=chD<620?0:chD<1300?1:2;if(chEl)chEl.textContent=chIdxNow===0?"风车谷":chIdxNow===1?"云岚古道":"布里吉斯湾";syncChapterTheme(chIdxNow,!reset);const cbBan=el("chapterBanner");if(cbBan&&s.time>bannerUntil)cbBan.classList.remove("show");el("gauge").value=s.w;if(s.time>noticeUntil)el("toast").textContent="";hudTime=s.time;}
// Per-frame 60/144 FPS crisp updates for Center Slow-Mo Coach & 3D Screen-Projected Mailbox Waypoint Marker!
const smc=el("slowMoCoach");if(smc){const on=!!s.coachSlow&&s.running&&!touring;smc.classList.toggle("show",on);if(on){if(el("smcKey"))el("smcKey").textContent=s.coachKey;if(el("smcMsg"))el("smcMsg").textContent=s.coachMsg;}}
const dm=el("depotMarker");if(dm){const dS=nextDepotDist(),remM=dS-s.distance,showM=s.running&&!touring&&remM>2&&remM<145&&!deliveredDepots.has(depId);if(showM){const bx=center(dS)+5.65,by=surface(bx,dS)+3.6;tempV.set(bx,by,s.distance-dS).project(cam);if(tempV.z<1){const sx=clamp((tempV.x*.5+.5)*innerWidth,95,innerWidth-95),sy=clamp((-.5*tempV.y+.5)*innerHeight,92,innerHeight-110);dm.style.left=sx.toFixed(0)+'px';dm.style.top=sy.toFixed(0)+'px';dm.className='show'+(remM<=36?' hot':remM<=58?' near':'');const dp=el('dmPill');if(dp)dp.textContent=remM<=36?'★ 按 [J] 精准抛投 +5s！':remM<=58?('右侧邮筒 '+Math.round(remM)+'m · 准备按 [J]'):('右侧驿站邮筒 · '+Math.round(remM)+'m');}else dm.className='';}else dm.className='';}}
function frame(now){if(!state.running)return;let dt=Math.min((now-last)/1000,.2);last=now;avgDt=avgDt*.94+dt*.06;drsCool-=dt;if(drsCool<=0&&qualityMode!=='high'&&avgDt>.028&&dynScale>.74){dynScale=Math.max(.72,+(dynScale-.14).toFixed(2));resize();drsCool=4.5;}update(dt);draw(dt);raf=requestAnimationFrame(frame);}
applyLivery(career.livery);resize();draw(0,true);
canvas.classList.add("ready");
el("go").textContent="出发";el("go").disabled=false;addEventListener("resize",()=>{resize();draw(0,true);});
setTimeout(()=>{if(state.running)return;try{const gl=R.getContext(),dbg=gl.getExtension('WEBGL_debug_renderer_info'),rend=dbg?String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)):String(gl.getParameter(gl.RENDERER));if(/swiftshader|software|llvmpipe/i.test(rend))return;const warm=[turboFlames,driftSparks,driftSkids,driftSmoke,tailRibbons,brakeBloom,feverHalo,landRing,parcelTrail,thrownParcel,rollingBoulder,rollerHalo,confettiLetters,terminusArch,chronoPortal,warpStars].filter(Boolean);const prev=warm.map(o=>o.visible);for(const o of warm)o.visible=true;R.compile(scene,cam);for(let i=0;i<warm.length;i++)warm[i].visible=prev[i];}catch{}},450);
// QA_HOOK
}


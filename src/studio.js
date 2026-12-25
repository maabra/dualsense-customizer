// The WebGL studio: scene, lighting, camera, model loading, part picking and capture.
// It knows nothing about Vue. The viewport component owns its lifetime.
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RectAreaLightUniformsLib} from 'three/addons/lights/RectAreaLightUniformsLib.js';
import {assetUrl} from './asset-url.js';
import {targetsFor,parentPart} from './catalog.js';
import {transferProgress} from './loading.js';
import {createSurfaceCanvas} from './surface-artwork.js';
import {createNativeUvBaker,disposeBakedArtwork} from './native-uv-baker.js';
import {tracedEditions,createEditionReliefCanvas} from './catalog-artwork.js';
import {tracesReady} from './trace-store.js';
import {loadTraces} from './trace-loader.js';
import {createEditionCanvas,createControlCanvas} from './edition-artwork.js';
import {applySelection,emptyArtwork,isControl,markClearCaps,preparePartMaterial} from './part-material.js';
import {paintBackdrop} from './backdrops.js';

const DEFAULT_DISTANCE=4.9;
const VIEWS={
  front:{direction:[0,.06,1],tilt:[0,0,0]},
  back:{direction:[0,.06,-1],tilt:[0,0,0]},
  angle:{direction:[1,.6,1.6],tilt:[-.08,0,-.09]},
};
// Menu thumbnails share one close, mostly frontal framing so designs compare easily.
const THUMBNAIL={direction:[.16,.2,1],tilt:[0,0,0],distance:3.05};
// A portrait frame widens the lens so the full controller stays in view.
const fieldOfView=aspect=>Math.min(75,THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(THREE.MathUtils.degToRad(33)/2)/Math.min(aspect,1))));

export function createStudio(container, report) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(33, 1, .01, 100);
  camera.position.set(0, .55, 4.9);
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.transmissionResolutionScale=matchMedia('(max-width:760px)').matches ? .5 : 1;
  renderer.setClearColor(0, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = .95;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.VSMShadowMap;
  renderer.shadowMap.autoUpdate = false;
  container.appendChild(renderer.domElement);
  renderer.domElement.setAttribute('role','img');
  renderer.domElement.setAttribute('aria-label', '3D DualSense controller. Drag to rotate, right drag to move, scroll to zoom, click a part to edit it. On touch screens use two fingers to move and zoom.');
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.enablePan = true;
  controls.screenSpacePanning = true;
  controls.panSpeed = .75;
  controls.zoomSpeed = 1.5;
  controls.mouseButtons = {LEFT:THREE.MOUSE.ROTATE,MIDDLE:THREE.MOUSE.DOLLY,RIGHT:THREE.MOUSE.PAN};
  controls.touches = {ONE:THREE.TOUCH.ROTATE,TWO:THREE.TOUCH.DOLLY_PAN};
  controls.minDistance = .75;
  controls.maxDistance = 24;
  controls.autoRotateSpeed = .7;
  controls.target.set(0, -.05, 0);
  let transition=null;
  // OrbitControls boosts ctrl+wheel (trackpad pinch) by 10x; normalize all wheel input here.
  function handleWheel(event) {
    if(!controls.enabled||!controls.enableZoom)return;
    event.preventDefault();
    event.stopImmediatePropagation();
    transition=null;
    const delta=THREE.MathUtils.clamp(event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?100:1),-120,120);
    const offset=camera.position.clone().sub(controls.target);
    const distance=THREE.MathUtils.clamp(offset.length()*Math.exp(delta*.0008),controls.minDistance,controls.maxDistance);
    camera.position.copy(controls.target).add(offset.setLength(distance));
    controls.update();
    needsRender=true;
  }
  renderer.domElement.addEventListener('wheel',handleWheel,{passive:false,capture:true});
  let needsRender=true;
  let environment=null;
  scene.environmentIntensity = .8;
  function buildEnvironment() {
    const pmrem = new THREE.PMREMGenerator(renderer);
    // Large photographic softboxes give plastic broad highlights and metal crisp reflections.
    const room = new THREE.Scene();
    const enclosure = new THREE.Mesh(new THREE.BoxGeometry(20,16,20),new THREE.MeshBasicMaterial({color:0x15171b,side:THREE.BackSide}));
    room.add(enclosure);
    function softbox(x,y,z,w,h,color,intensity) {
      const panel=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(color).multiplyScalar(intensity)}));
      panel.position.set(x,y,z);panel.lookAt(0,0,0);room.add(panel);
    }
    softbox(-3,4,4,4,5,0xf4f7ff,5);
    softbox(4,1,3,1.5,5,0xddeaff,3);
    softbox(0,4,-3,5,1.5,0xffffff,5);
    softbox(-4,-1,0,1,3,0xffffff,1.2);
    environment?.dispose();
    environment = pmrem.fromScene(room, .025);
    scene.environment = environment.texture;
    room.traverse(obj=>{if(obj.isMesh){obj.geometry.dispose();obj.material.dispose();}});pmrem.dispose();
  }
  buildEnvironment();
  RectAreaLightUniformsLib.init();
  function area(x,y,z,w,h,color,intensity) {
    const light=new THREE.RectAreaLight(color,intensity,w,h);light.position.set(x,y,z);light.lookAt(0,0,0);scene.add(light);
  }
  area(-3,4,4,4,5,0xf4f7ff,4);
  area(4,1,3,2,4,0xddeaff,1.8);
  area(0,4,-3,4,2,0xffffff,4);
  scene.add(new THREE.HemisphereLight(0xdce7f2,0x171c28,.45));
  const key = new THREE.DirectionalLight(0xf5f8ff,1.1);key.position.set(-3,6,3);
  const mobile=container.clientWidth<700;
  key.castShadow=true;key.shadow.mapSize.set(mobile?512:1024,mobile?512:1024);key.shadow.camera.left=-2.2;key.shadow.camera.right=2.2;
  key.shadow.camera.top=2.2;key.shadow.camera.bottom=-2.2;key.shadow.camera.near=.1;key.shadow.camera.far=15;
  key.shadow.normalBias=.008;key.shadow.bias=-.0001;key.shadow.radius=mobile?6:10;key.shadow.blurSamples=mobile?8:16;scene.add(key);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.ShadowMaterial({opacity:.2,depthWrite:false}));
  shadow.receiveShadow=true;
  shadow.rotation.x = -Math.PI/2; shadow.position.set(0,-.79,0); scene.add(shadow);
  const pivot = new THREE.Group(); pivot.rotation.set(-.12, -.16, -.09); scene.add(pivot);
  // Local light spill follows the controller and is naturally occluded from the rear.
  const barLights=[];
  for(const x of [-.405,.405]) {
    const lamp=new THREE.PointLight(0x0072ff,.045,.65,2);lamp.position.set(x,.42,.36);pivot.add(lamp);barLights.push(lamp);
  }
  const glowCanvas=document.createElement('canvas');glowCanvas.width=glowCanvas.height=64;
  const glowContext=glowCanvas.getContext('2d');const glowGradient=glowContext.createRadialGradient(32,32,0,32,32,32);
  glowGradient.addColorStop(0,'rgba(255,255,255,.7)');glowGradient.addColorStop(.25,'rgba(255,255,255,.25)');glowGradient.addColorStop(1,'rgba(255,255,255,0)');
  glowContext.fillStyle=glowGradient;glowContext.fillRect(0,0,64,64);
  const glowMap=new THREE.CanvasTexture(glowCanvas),barHalos=[];
  for(const side of [-1,1])for(const y of [.29,.4,.51]) {
    const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:glowMap,color:0x0072ff,blending:THREE.AdditiveBlending,transparent:true,opacity:.16,depthWrite:false,toneMapped:false}));
    halo.position.set(side*(.35+(y-.29)*.24),y,.325);halo.scale.set(.15,.21,1);pivot.add(halo);barHalos.push(halo);
  }
  const loader = new GLTFLoader();
  let model=null, frame, dead = false, contextLost = false, activeParts, activeLight = '#0072ff', busy = false, quality = 'low';
  const uploads = new Map();
  const artworkCache = new Map();
  const failedTraces = new Set();
  let uvBaker, traceRequests = 0;
  const meshes=[];

  // ---- Edition artwork ----------------------------------------------------
  function requestTraces(parts) {
    const missing=new Set(Object.values(parts).map(selection=>selection.id).filter(id=>tracedEditions.has(id)&&!tracesReady(id)&&!failedTraces.has(id)));
    for(const id of missing) {
      failedTraces.add(id); // Cleared again by the next explicit choice, so a failure can't loop.
      if(++traceRequests===1)report({artworkLoading:true});
      loadTraces(id).then(()=>{failedTraces.delete(id);if(!dead&&activeParts)apply(activeParts);}).catch(error=>{
        if(!dead)report({error:'Edition artwork could not be loaded. Check your connection and choose it again.'});
        console.error(error);
      }).finally(()=>{if(--traceRequests===0&&!dead)report({artworkLoading:false});});
    }
  }
  const artworkId=selection=>selection.id==='custom'?'custom:'+selection.hex:selection.id;
  const artworkKey=(id,part)=>quality+'|'+id+'|'+(isControl(parentPart(part))?part:parentPart(part));
  function artworkFor(entry,part,group) {
    if(entry.artwork!=='recreated'&&!isControl(group))return null;
    if(tracedEditions.has(entry.id)&&!tracesReady(entry.id))return null;
    const key=artworkKey(entry.id,part);
    if(!artworkCache.has(key))artworkCache.set(key,createArtwork(entry,part,group));
    return artworkCache.get(key);
  }
  function createArtwork(entry,part,group) {
    const detail=quality!=='low'&&mobile?quality+'-mobile':quality;
    const canvas=entry.artwork==='recreated'?createEditionCanvas(entry.id,part,group,detail):createControlCanvas(entry.hex,part,group,detail);
    if(!canvas)return null;
    const followCurves=['shell','rear','trim','touchpad'].includes(group);
    const toTexture=(source,colorSpace,anisotropy)=>{
      const texture=new THREE.CanvasTexture(source);
      texture.colorSpace=colorSpace;texture.anisotropy=anisotropy;texture.userData.followCurves=followCurves;
      return texture;
    };
    const maxAnisotropy=renderer.capabilities.getMaxAnisotropy();
    const texture=toTexture(canvas,THREE.SRGBColorSpace,maxAnisotropy);
    const surface=toTexture(createSurfaceCanvas(canvas,entry.id,group),THREE.NoColorSpace,Math.min(4,maxAnisotropy));
    const reliefCanvas=createEditionReliefCanvas(canvas,entry.id,group);
    const relief=reliefCanvas?toTexture(reliefCanvas,THREE.NoColorSpace,1):null;
    const baked=uvBaker?.bake(texture,surface,part,group,relief);
    if(baked){texture.dispose();surface.dispose();relief?.dispose();return baked;}
    texture.userData.surface=surface;texture.userData.relief=relief;
    return texture;
  }
  function clearArtwork(){artworkCache.forEach(disposeBakedArtwork);artworkCache.clear();}

  // ---- Applying a design --------------------------------------------------
  function setLight(light) {
    activeLight=light;needsRender=true;
    barLights.forEach(lamp=>lamp.color.set(light));barHalos.forEach(halo=>halo.material.color.set(light));
    for(const {material} of meshes)if(material.name==='light'){material.emissive.set(light);material.emissiveIntensity=1.5;material.color.set('#03050a');}
  }
  function apply(parts) {
    activeParts=parts;needsRender=true;
    requestTraces(parts);
    // Release obsolete high-resolution targets before allocating the next
    // edition, so changing designs does not temporarily double GPU memory.
    const needed=new Set(Object.entries(parts).filter(([part])=>!uploads.has(part)).map(([part,selection])=>artworkKey(artworkId(selection),part)));
    for(const [key,texture] of artworkCache)if(!needed.has(key)){disposeBakedArtwork(texture);artworkCache.delete(key);}
    for(const mesh of meshes) {
      const part=mesh.material.name;
      if(parts[part])applySelection(mesh,parts[part],uploads.get(part),artworkFor);
    }
    renderer.shadowMap.needsUpdate=true;
  }

  // ---- Model loading ------------------------------------------------------
  function release(root) {
    const textures=new Set(),kept=new Set(uploads.values());
    root.traverse(obj=>{
      if(!obj.isMesh)return;
      obj.geometry.dispose();
      for(const material of Array.isArray(obj.material)?obj.material:[obj.material]) {
        // Source maps are detached while a part is painted, so collect both sets.
        for(const value of [...Object.values(material),...Object.values(material.userData)])if(value?.isTexture&&!kept.has(value))textures.add(value);
        material.dispose();
      }
    });
    textures.forEach(texture=>texture.dispose());
  }
  async function load(level) {
    if (busy || (model && level === quality)) return;
    busy = true; report({loading:true,level});
    let lastProgress=0;
    try {
      const gltf = await loader.loadAsync(assetUrl(`models/dualsense-${level}.glb`), event => {
        const progress=transferProgress(event.loaded,event.total,lastProgress);
        if(progress!==null) {lastProgress=progress;report({progress,level});}
      });
      if(dead) {release(gltf.scene); return;}
      report({phase:'preparing',level});
      const next = gltf.scene, nextMeshes=[];
      next.traverse(obj=>{if(obj.isMesh)nextMeshes.push(obj);});
      nextMeshes.forEach(preparePartMaterial);
      markClearCaps(next);
      if(model) {pivot.remove(model); release(model);}
      uvBaker?.dispose();clearArtwork();
      setHover(null);highlighted=new Set();
      model = next;meshes.splice(0,meshes.length,...nextMeshes);pivot.add(model);
      quality = level;uvBaker=createNativeUvBaker(renderer,model);
      if(activeParts)apply(activeParts);
      setLight(activeLight);
      report({loading:false,quality:level});
    } catch(error) {
      const missing = error.response?.status === 404 || /\b404\b/.test(error.message || '');
      const name = {original:'Original',low:'Low Definition'}[level] || 'Controller';
      const message = missing
        ? `${name} model file was not found (404). The site may be updating. Retry or choose another model.`
        : `${name} could not be downloaded or opened. Retry, or try Low Definition for a smaller download.`;
      report({loading:false,error:message+(model?' Your current model is still available.':''),quality});
      console.error(error);
    } finally {busy = false;}
  }

  // ---- Picking and hover --------------------------------------------------
  const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();
  let hovered=null,press=null,hoverEvent=null;
  const customizable=part=>Boolean(activeParts&&Object.hasOwn(activeParts,part));
  function partAt(event) {
    if(!model)return null;
    const box=renderer.domElement.getBoundingClientRect();
    pointer.set((event.clientX-box.left)/box.width*2-1,1-(event.clientY-box.top)/box.height*2);
    raycaster.setFromCamera(pointer,camera);
    const part=raycaster.intersectObjects(meshes,false)[0]?.object.material.name;
    return part==='light'||customizable(part)?part:null;
  }
  let highlighted=new Set();
  function highlight(parts) {
    const next=new Set(parts);
    for(const {material} of meshes) {
      const part=material.name;
      if(part==='light'||next.has(part)===highlighted.has(part))continue;
      material.emissive.set(next.has(part)?'#1d5fae':'#000000');material.emissiveIntensity=next.has(part)?.42:0;
    }
    highlighted=next;needsRender=true;
  }
  function setHover(part) {
    if(part===hovered)return;
    hovered=part;
    renderer.domElement.style.cursor=part?'pointer':'';
    report({hover:part});
  }
  const onPointerDown=event=>{press=event.isPrimary?{x:event.clientX,y:event.clientY,button:event.button,time:performance.now()}:null;};
  const onPointerMove=event=>{
    if(press&&Math.hypot(event.clientX-press.x,event.clientY-press.y)>6){press=null;report({moved:true});}
    // Raycast at most once per frame, and never while the camera is being dragged.
    if(event.pointerType==='mouse')hoverEvent=event.buttons?null:event;
  };
  const onPointerUp=event=>{
    const click=press&&press.button===0&&performance.now()-press.time<600;
    press=null;
    if(click&&event.isPrimary){const part=partAt(event);if(part)report({picked:part});}
  };
  const onPointerLeave=()=>{hoverEvent=null;press=null;setHover(null);};
  const pointerEvents={pointerdown:onPointerDown,pointermove:onPointerMove,pointerup:onPointerUp,pointerleave:onPointerLeave};
  for(const [name,handler] of Object.entries(pointerEvents))renderer.domElement.addEventListener(name,handler);

  // ---- Lost GPU context ---------------------------------------------------
  function onContextLost(event){event.preventDefault();contextLost=true;report({contextLost:true});}
  function onContextRestored(){
    contextLost=false;
    // Three re-uploads ordinary textures, but baked artwork and reflections only existed on the GPU.
    clearArtwork();buildEnvironment();
    if(activeParts)apply(activeParts);
    report({contextLost:false});
  }
  renderer.domElement.addEventListener('webglcontextlost',onContextLost);
  renderer.domElement.addEventListener('webglcontextrestored',onContextRestored);

  // ---- Camera and frame loop ----------------------------------------------
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const render=()=>{if(!contextLost){renderer.render(scene,camera);needsRender=false;}};
  function resize() {
    const w = container.clientWidth, h = container.clientHeight;
    if(!w||!h)return;
    renderer.setSize(w,h); camera.aspect = w / h;
    camera.fov=fieldOfView(camera.aspect);
    renderer.transmissionResolutionScale=w<600 ? .5 : 1;
    camera.updateProjectionMatrix();
    // Resizing clears the canvas. Draw now so dragging the drawer never flashes.
    render();
  }
  const viewport = new ResizeObserver(resize);
  viewport.observe(container);
  function view(name, resetDistance = false) {
    const {direction,tilt}=VIEWS[name];
    const distance = resetDistance ? DEFAULT_DISTANCE : camera.position.distanceTo(controls.target);
    controls.target.set(0,-.05,0);
    const from=new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
    const to=new THREE.Spherical().setFromVector3(new THREE.Vector3(...direction).setLength(distance));
    // Orbit around the controller, taking the shorter way, rather than flying through it.
    to.theta=from.theta+Math.atan2(Math.sin(to.theta-from.theta),Math.cos(to.theta-from.theta));
    transition={from,to,tiltFrom:pivot.rotation.toArray().slice(0,3),tiltTo:tilt,start:performance.now()};
    needsRender=true;
  }
  controls.addEventListener('start',()=>{transition=null;});
  function step(now) {
    const t=reducedMotion.matches?1:Math.min((now-transition.start)/600,1),ease=1-(1-Math.max(t,0))**3;
    const {from,to,tiltFrom,tiltTo}=transition,mix=THREE.MathUtils.lerp;
    camera.position.setFromSpherical(new THREE.Spherical(mix(from.radius,to.radius,ease),mix(from.phi,to.phi,ease),mix(from.theta,to.theta,ease))).add(controls.target);
    pivot.rotation.set(...tiltFrom.map((value,i)=>mix(value,tiltTo[i],ease)));
    renderer.shadowMap.needsUpdate=true;needsRender=true;
    if(t===1)transition=null;
  }
  function loop(now) {
    frame = requestAnimationFrame(loop);
    if(document.hidden||contextLost) return;
    if(transition)step(now);
    const changed=controls.update();
    if(hoverEvent&&!transition){setHover(partAt(hoverEvent));hoverEvent=null;}
    if(needsRender||changed||controls.autoRotate)render();
  }
  frame = requestAnimationFrame(loop);

  // ---- Image capture ------------------------------------------------------
  /** Shows only some parts, seen from one direction, and returns a camera that fits them. */
  function isolate({parts,direction}) {
    const wanted=meshes.filter(mesh=>parts.includes(mesh.material.name)),hidden=[];
    for(const object of [...meshes.filter(mesh=>!wanted.includes(mesh)),shadow,...barHalos,...barLights])if(object.visible){object.visible=false;hidden.push(object);}
    pivot.rotation.set(0,0,0);pivot.updateMatrixWorld(true);
    // Parts share vertex buffers, so measure only the vertices each one draws.
    const bounds=new THREE.Box3(),vertex=new THREE.Vector3();
    for(const {geometry:{index,attributes:{position}},matrixWorld} of wanted)for(let i=0;i<(index||position).count;i++)
      bounds.expandByPoint(vertex.fromBufferAttribute(position,index?index.getX(i):i).applyMatrix4(matrixWorld));
    const {center,radius}=bounds.getBoundingSphere(new THREE.Sphere());
    const shot=new THREE.OrthographicCamera(-radius,radius,radius,-radius,.01,20);
    shot.position.set(...direction).setLength(8).add(center);shot.lookAt(center);
    return {shot,restore(){hidden.forEach(object=>{object.visible=true;});}};
  }
  /** Draws the controller at any size, independent of the window. Returns a 2D canvas. */
  function capture({width,height,backdrop=null,thumbnail=false,only=null}={}) {
    const size=renderer.getSize(new THREE.Vector2()),ratio=renderer.getPixelRatio();
    if(!width){width=Math.round(size.x*ratio);height=Math.round(size.y*ratio);}
    const limit=Math.min(1,renderer.capabilities.maxTextureSize/Math.max(width,height));
    width=Math.round(width*limit);height=Math.round(height*limit);
    const tilt=pivot.rotation.clone(),lit=highlighted;
    const isolated=only&&isolate(only),shot=isolated?isolated.shot:camera.clone();
    if(isolated)renderer.shadowMap.needsUpdate=true;
    else if(thumbnail) {
      shot.position.set(...THUMBNAIL.direction).setLength(THUMBNAIL.distance).add(new THREE.Vector3(0,-.05,0));
      shot.lookAt(0,-.05,0);pivot.rotation.set(...THUMBNAIL.tilt);renderer.shadowMap.needsUpdate=true;
    }
    // Wide images would leave the controller small, so move in unless it's already close.
    else if(camera.position.distanceTo(controls.target)>=3.6)shot.zoom=THREE.MathUtils.clamp(width/height/1.2,1,1.4);
    if(!isolated){shot.aspect=width/height;shot.fov=fieldOfView(shot.aspect);}
    shot.updateProjectionMatrix();
    const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
    const ctx=canvas.getContext('2d');
    if(backdrop)paintBackdrop(ctx,backdrop,width,height);
    try{
      highlight([]);
      renderer.setPixelRatio(1);renderer.setSize(width,height,false);
      renderer.render(scene,shot);
      ctx.drawImage(renderer.domElement,0,0,width,height);
    }finally{
      highlight(lit);isolated?.restore();
      pivot.rotation.copy(tilt);if(thumbnail||isolated)renderer.shadowMap.needsUpdate=true;
      renderer.setPixelRatio(ratio);renderer.setSize(size.x,size.y);
      render();
    }
    return canvas;
  }

  return {
    load, apply, setLight, view, highlight, capture,
    /** Lets editions whose download failed be requested again. */
    retryArtwork() {if(!traceRequests)failedTraces.clear();},
    facing() {return camera.position.z>=controls.target.z?'front':'back';},
    zoom(direction) {
      transition=null;needsRender=true;
      const offset=camera.position.clone().sub(controls.target);
      const distance=THREE.MathUtils.clamp(offset.length()*(direction==='in'?.8:1.25),controls.minDistance,controls.maxDistance);
      camera.position.copy(controls.target).add(offset.setLength(distance));controls.update();
    },
    rotate(value) {controls.autoRotate = value && !reducedMotion.matches;needsRender=true;},
    async texture(part,file) {
      const url = URL.createObjectURL(file);
      try {
        const texture = await new THREE.TextureLoader().loadAsync(url);
        texture.colorSpace = THREE.SRGBColorSpace; texture.flipY=false;
        texture.anisotropy=renderer.capabilities.getMaxAnisotropy();
        const old=targetsFor(part).map(key=>uploads.get(key));
        for(const key of targetsFor(part))uploads.set(key,texture);
        disposeUnused(old);
        if(activeParts)apply(activeParts);
      } finally {URL.revokeObjectURL(url);}
    },
    /** Forgets imported textures. The caller applies the next design afterwards. */
    clearTextures(parts) {
      const old=parts.map(key=>uploads.get(key));
      parts.forEach(key=>uploads.delete(key));
      disposeUnused(old);
    },
    dispose() {
      dead=true;cancelAnimationFrame(frame);viewport.disconnect();
      const canvas=renderer.domElement;
      canvas.removeEventListener('wheel',handleWheel,true);
      canvas.removeEventListener('webglcontextlost',onContextLost);canvas.removeEventListener('webglcontextrestored',onContextRestored);
      for(const [name,handler] of Object.entries(pointerEvents))canvas.removeEventListener(name,handler);
      controls.dispose();
      uploads.forEach(texture=>texture.dispose());uploads.clear();
      if(model)release(model);
      clearArtwork();uvBaker?.dispose();
      barHalos.forEach(halo=>halo.material.dispose());glowMap.dispose();
      environment.dispose();shadow.geometry.dispose();shadow.material.dispose();key.shadow.map?.dispose();
      renderer.dispose();canvas.remove();
    },
  };
  function disposeUnused(textures) {
    const kept=new Set(uploads.values());
    new Set(textures).forEach(texture=>{if(texture&&!kept.has(texture))texture.dispose();});
  }
}

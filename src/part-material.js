// Physical materials for each controller part: shader setup when a model loads, and
// the mapping from a design selection to material properties.
import * as THREE from 'three';
import {byId,paletteColor,defaultId,parentPart} from './catalog.js';
import {artworkUVs,editionPartColor,editionSurface} from './edition-artwork.js';

export const isControl=group=>['buttons','dpad'].includes(group);
export const emptyArtwork=new THREE.DataTexture(new Uint8Array([255,255,255,0]),1,1);
emptyArtwork.needsUpdate=true;

/** Replaces a loaded mesh's material with one that can blend paint, print and relief. */
export function preparePartMaterial(obj) {
  const material = new THREE.MeshPhysicalMaterial();
  THREE.MeshStandardMaterial.prototype.copy.call(material,obj.material);
  // StandardMaterial.copy resets defines. Restore PHYSICAL so clear
  // polymer transmission and IOR use the full physical shader.
  material.defines={STANDARD:'',PHYSICAL:''};obj.material = material;
  obj.castShadow=true;obj.receiveShadow=true;
  material.userData.originalRoughness=material.roughness;
  material.userData.originalMetalness=material.metalness;
  material.userData.originalNormalScale=material.normalScale.clone();
  const part = material.name;
  const group = parentPart(part);
  obj.geometry.setAttribute('studioArtworkUv',new THREE.BufferAttribute(artworkUVs(obj.geometry,group),2));
  material.userData.originalMap = material.map;
  material.userData.originalRoughnessMap = material.roughnessMap;
  material.userData.originalMetalnessMap = material.metalnessMap;
  material.userData.tint = {value:new THREE.Color('#ffffff')};
  material.userData.blend = {value:0};
  material.userData.hyperpop = {value:0};
  material.userData.artwork={value:emptyArtwork};material.userData.artworkEnabled={value:0};
  material.userData.surface={value:emptyArtwork};material.userData.surfaceEnabled={value:0};
  material.userData.uvBounds={value:new THREE.Vector4(0,0,1,1)};
  material.userData.relief={value:emptyArtwork};material.userData.reliefScale={value:0};
  material.userData.printOverride={value:new THREE.Vector2(-1,-1)};
  // Facing direction changes generated shader source. Three's default key
  // only sees the callback text, so closures need distinct program keys.
  material.customProgramCacheKey=()=>part==='light'?'studio-led-v2':group==='rear'?'studio-rear-surface-v2':'studio-front-surface-v2';
  // Clear button caps need their original alpha to reveal the symbols below.
  material.transparent = ['buttons','dpad','details'].includes(group);
  material.depthWrite = !['buttons','dpad'].includes(group);
  if(['buttons','dpad'].includes(group)) {
    obj.castShadow=false;
    const index=obj.geometry.index, positions=obj.geometry.attributes.position;
    let depth=0;
    for(let i=0;i<index.count;i++)depth+=positions.getZ(index.getX(i));
    // Render internal button faces before the clear caps in front of them.
    obj.renderOrder=10+depth/index.count;
    material.side=THREE.FrontSide;
  }
  if(part !== 'light') {material.emissive.set(0); material.emissiveMap = null;}
  else {material.map=null;material.emissiveMap=null;material.toneMapped=false;material.roughness=.35;}
  material.onBeforeCompile = shader => {
    if(part==='light') {
      shader.vertexShader='varying vec3 vBarPosition;\n'+shader.vertexShader;
      shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvBarPosition = position;');
      shader.fragmentShader='varying vec3 vBarPosition;\n'+shader.fragmentShader;
      shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
        float ledMask = smoothstep(0.32, 0.36, abs(vBarPosition.x));
        totalEmissiveRadiance *= ledMask;
        diffuseColor.rgb = mix(vec3(0.015), diffuseColor.rgb, ledMask);
      `);
      return;
    }
    shader.uniforms.studioTint = material.userData.tint;
    shader.uniforms.studioBlend = material.userData.blend;
    shader.uniforms.studioHyperpop = material.userData.hyperpop;
    shader.uniforms.studioArtwork=material.userData.artwork;shader.uniforms.studioArtworkEnabled=material.userData.artworkEnabled;
    shader.uniforms.studioUvBounds=material.userData.uvBounds;
    shader.vertexShader='varying float vStudioHeight;\nuniform vec4 studioUvBounds;\nvarying vec2 vEditionUV;\nvarying float vEditionFacing;\n'+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>\nvStudioHeight=position.y;\nvEditionUV=(uv-studioUvBounds.xy)/studioUvBounds.zw;\nvEditionFacing=max(0.0,${group==='rear'?'-normal.z':'normal.z'});`);
    shader.fragmentShader = 'uniform float studioHyperpop;\nvarying float vStudioHeight;\nuniform vec3 studioTint;\nuniform float studioBlend;\nuniform sampler2D studioArtwork;\nuniform float studioArtworkEnabled;\nvarying vec2 vEditionUV;\nvarying float vEditionFacing;\n' + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
      #include <map_fragment>
      ${['buttons','dpad','ps'].includes(group)?'diffuseColor.a=1.0;':''}
      // Normal and roughness maps retain molded detail without baking
      // the source controller's albedo into replacement paint colors.
      float detail = 1.0;
      vec3 paint = mix(studioTint, mix(vec3(0.003), studioTint, (1.0-smoothstep(-0.40, 0.38, vStudioHeight))), studioHyperpop);
      diffuseColor.rgb = mix(diffuseColor.rgb, paint * detail, studioBlend);
      vec4 editionArt=texture2D(studioArtwork,vEditionUV);
      editionArt.rgb/=max(editionArt.a,0.0001);
      // Registered print maps describe the visible front plate. Fade
      // them out as the shell rolls into its side wall so ink and
      // texture contours stay on the molded face instead of smearing
      // across the controller edge.
      float artworkFacing=smoothstep(0.08,0.62,vEditionFacing);
      float artMask=studioArtworkEnabled*editionArt.a*artworkFacing;
      diffuseColor.rgb=mix(diffuseColor.rgb,editionArt.rgb*(0.9+detail*0.1),artMask);
    `);
    // Explicit data maps keep metallic ink and clearcoat separate from albedo.
    shader.uniforms.studioSurface=material.userData.surface;
    shader.uniforms.studioSurfaceEnabled=material.userData.surfaceEnabled;
    shader.uniforms.studioPrintOverride=material.userData.printOverride;
    shader.fragmentShader='uniform sampler2D studioSurface;\nuniform float studioSurfaceEnabled;\nuniform vec2 studioPrintOverride;\n'+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      vec4 surfaceTexel=texture2D(studioSurface,vEditionUV);
      vec3 editionSurface=surfaceTexel.rgb/max(surfaceTexel.a,0.0001);
      float printedRegion=step(0.45,editionSurface.b);
      float finishFacing=studioArtworkEnabled*editionArt.a;
      float finishMask=finishFacing*artworkFacing*max(studioSurfaceEnabled,printedRegion);
      float printRough=editionSurface.r;
      float printMetal=editionSurface.g;
      if(studioPrintOverride.x>=0.0){
        printRough=mix(printRough,studioPrintOverride.x,printedRegion);
        printMetal=mix(printMetal,studioPrintOverride.y,printedRegion);
      }
      roughnessFactor=mix(roughnessFactor,printRough,finishMask);
    `);
    shader.fragmentShader=shader.fragmentShader.replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
      metalnessFactor=mix(metalnessFactor,printMetal,finishMask);
    `);
    shader.fragmentShader=shader.fragmentShader.replace('#include <lights_physical_fragment>',`#include <lights_physical_fragment>
      #ifdef USE_CLEARCOAT
        float editionCoat=clamp((editionSurface.b-printedRegion*0.5)/0.45,0.0,1.0);
        material.clearcoat=mix(material.clearcoat,editionCoat,finishMask);
      #endif
    `);
    shader.uniforms.studioRelief=material.userData.relief;shader.uniforms.studioReliefScale=material.userData.reliefScale;
    shader.vertexShader='uniform sampler2D studioRelief;uniform float studioReliefScale;\n'+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      if(studioReliefScale>0.0){
        vec2 reliefUv=(uv-studioUvBounds.xy)/studioUvBounds.zw;
        vec4 reliefSample=texture2D(studioRelief,reliefUv);
        float reliefHeight=reliefSample.a>0.5?reliefSample.r/reliefSample.a:0.5;
        transformed+=normal*(reliefHeight-0.5)*studioReliefScale*smoothstep(0.08,0.62,vEditionFacing);
      }
    `);
    shader.fragmentShader=`uniform sampler2D studioRelief;uniform float studioReliefScale;
      float studioHeight(vec2 uv){vec4 value=texture2D(studioRelief,uv);return value.a>0.5?value.r/value.a:0.5;}
    `+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      if(studioReliefScale>0.0){
        vec2 uvDx=dFdx(vEditionUV),uvDy=dFdy(vEditionUV);float height=studioHeight(vEditionUV);
        vec2 dh=vec2(studioHeight(vEditionUV+uvDx)-height,studioHeight(vEditionUV+uvDy)-height)*studioReliefScale*smoothstep(0.08,0.62,vEditionFacing);
        // Keep screen-space derivative lengths. Normalizing these vectors
        // erased almost all physical depth from the molded artwork.
        vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
        vec3 rx=cross(dy,normal),ry=cross(normal,dx);float determinant=dot(dx,rx)*faceDirection;
        normal=normalize(abs(determinant)*normal-sign(determinant)*(dh.x*rx+dh.y*ry));
      }
    `);
  };
}

/** Marks the outer clear caps so button artwork can render on the inserts below. */
export function markClearCaps(root) {
  const buttonLayers=new Map();
  root.traverse(obj=>{
    if(!obj.isMesh||!['buttons','dpad'].includes(parentPart(obj.material.name)))return;
    const index=obj.geometry.index,p=obj.geometry.attributes.position;
    let z=0;const count=index?.count||p.count;
    for(let i=0;i<count;i++){
      const vertex=index?index.getX(i):i;
      z+=p.getZ(vertex);
    }
    const layers=buttonLayers.get(obj.material.name)||[];
    layers.push({obj,z:z/count});buttonLayers.set(obj.material.name,layers);
  });
  for(const [part,layers] of buttonLayers){
    const far=Math.max(...layers.map(layer=>layer.z)),near=Math.min(...layers.map(layer=>layer.z));
    for(const {obj,z} of layers){
      obj.material.userData.clearCap=layers.length>1&&far-near>.0005&&z>(far+near)/2;
      obj.renderOrder=obj.material.userData.clearCap?20:10;
    }
  }
}

/** Applies one design selection. `artworkFor` returns the baked print for a part, if any. */
export function applySelection(obj,selection,upload,artworkFor) {
  const m=obj.material,part=m.name;
  const entry=byId[selection.id];
  if(!entry && selection.id !== 'custom') return;
  const factoryWhite=['factory-white','white'].includes(selection.id);
  const native = factoryWhite || selection.id === defaultId(part);
  const group=parentPart(part),appearance=entry||{id:'custom:'+selection.hex,hex:selection.hex,type:'standard'};
  // Original parts keep their own textures, except the button caps, which carry the symbols.
  const artwork=upload||factoryWhite&&!isControl(group)?null:artworkFor(appearance,part,group);
  m.userData.hyperpop.value=!upload&&['techno','remix','rhythm'].includes(selection.id)?1:0;
  m.userData.artwork.value=artwork||emptyArtwork;m.userData.artworkEnabled.value=artwork?1:0;
  m.userData.surface.value=artwork?.userData.surface||emptyArtwork;
  m.userData.relief.value=artwork?.userData.relief||emptyArtwork;
  m.userData.reliefScale.value=artwork?.userData.relief?(entry?.id.startsWith('gta')?(group==='touchpad'?.02:.026):(group==='touchpad'?.005:.009)):0;
  m.userData.uvBounds.value.fromArray(artwork?.userData.uvBounds||[0,0,1,1]);
  m.userData.surfaceEnabled.value=artwork&&selection.finish==='original'?1:0;
  m.map = upload || m.userData.originalMap;
  m.userData.blend.value = upload||native||(group==='ps'&&selection.id==='anniversary') ? 0 : 1;
  m.userData.tint.value.set(selection.id === 'custom' ? selection.hex : editionPartColor(entry,part,group)||paletteColor(entry,part));
  const finish = selection.finish === 'original' ? entry?.finish || 'matte' : selection.finish;
  const original=native && selection.finish==='original' && !upload;
  m.roughness = original ? m.userData.originalRoughness : {matte:.68,satin:.4,metallic:.26,gloss:.14}[finish] || .7;
  m.metalness = original ? m.userData.originalMetalness : finish === 'metallic' ? .75 : 0;
  const surface=selection.finish==='original'&&!upload?editionSurface(entry?.id,group):null;
  m.clearcoat=surface?.clearcoat||(finish==='gloss'?.55:0);
  if(artwork)m.clearcoat=Math.max(m.clearcoat,.001);
  m.clearcoatRoughness=.25;
  if(surface){m.roughness=surface.roughness;m.metalness=surface.metalness;}
  const printFinish={matte:[.8,0],satin:[.4,0],metallic:[.23,.8],gloss:[.14,0]}[selection.printFinish];
  m.userData.printOverride.value.set(...(printFinish||[-1,-1]));
  const coated=selection.finish==='original'&&['shell','trim','rear','touchpad'].includes(group);
  m.iridescence=coated?(entry?.id.startsWith('gta')?(group==='trim'?.75:.32):entry?.id==='lisa'?.35:0):0;
  m.iridescenceIOR=1.3;m.iridescenceThicknessRange=[140,360];
  const chromaId=selection.id==='lisa'?'pearl':selection.id;
  const chroma=['pearl','indigo','teal'].includes(chromaId)&&selection.finish==='original'&&!upload;
  m.normalScale.copy(m.userData.originalNormalScale);
  if(entry?.id.startsWith('gta')&&!upload)m.normalScale.multiplyScalar(.35);
  if(entry?.id==='yotei-gold'&&!upload&&['shell','touchpad','trim'].includes(group))m.normalScale.multiplyScalar(group==='trim'?.25:.12);
  if(entry?.id==='helldivers'&&!upload&&['shell','touchpad','trim'].includes(group))m.normalScale.multiplyScalar(group==='trim'?.3:.20);
  if(entry?.id==='concord'&&!upload&&['shell','touchpad','trim'].includes(group))m.normalScale.multiplyScalar(group==='touchpad'?.12:.22);
  if(entry?.id==='ff16'&&!upload&&['shell','touchpad','trim'].includes(group))m.normalScale.multiplyScalar(group==='touchpad'?.12:.25);
  if(entry?.id.startsWith('astro')&&!upload&&['shell','touchpad','trim','triggers'].includes(group))m.normalScale.multiplyScalar(group==='touchpad'?.035:.12);
  if(chroma){
    const polished=['shell','rear','trim'].includes(group);
    if(polished){
      m.roughness=chromaId==='pearl'?.38:.13;m.metalness=chromaId==='pearl'?.015:.4;
      m.clearcoat=chromaId==='pearl'?.48:1;m.clearcoatRoughness=chromaId==='pearl'?.2:.065;
      m.iridescence=chromaId==='pearl'?.1:.85;
      m.iridescenceIOR=1.35;
      m.iridescenceThicknessRange={pearl:[210,300],indigo:[320,480],teal:[180,300]}[chromaId];
      m.normalScale.multiplyScalar(.3);
    }else{
      m.metalness=0;m.roughness=group==='sticks'?.88:group==='touchpad'?.36:.23;
      m.clearcoat=group==='sticks'?0:.3;m.clearcoatRoughness=.14;
    }
  }
  // The source maps describe unpainted plastic, with metalness zero across the shell.
  // Keeping them on other finishes would cancel every metallic color.
  m.roughnessMap = original ? m.userData.originalRoughnessMap : null;
  m.metalnessMap = original ? m.userData.originalMetalnessMap : null;
  if(group==='buttons'||group==='dpad'){
    m.transparent=false;m.opacity=1;m.depthWrite=true;
    if(m.userData.clearCap){
      // Smooth glossy cap. The symbol is printed on it directly: looking through a
      // refractive cap samples a blurred copy of the scene and washes the ink out.
      m.map=null;m.roughnessMap=null;m.metalnessMap=null;
      m.metalness=0;m.iridescence=0;
      m.normalScale.copy(m.userData.originalNormalScale).multiplyScalar(.04);
      m.transmission=upload?1:0;
      if(upload){
        // An imported texture sits on the insert below, so it keeps a clear cap.
        m.color.set('#ffffff');m.userData.tint.value.set('#ffffff');m.userData.blend.value=0;
        m.thickness=.014;m.ior=1.49;m.attenuationColor.set('#f4f8ff');m.attenuationDistance=.6;
        m.roughness=.035;m.clearcoat=1;m.clearcoatRoughness=.025;
      }else{
        m.roughness={matte:.6,satin:.35,gloss:.08,metallic:.2}[selection.finish]||.3;
        m.clearcoat=.5;m.clearcoatRoughness=.2;
      }
    }
  }
  m.needsUpdate=true;
}

<template>
  <header>
    <a class="brand" href="./" aria-label="DualSense Studio home"><StudioLogo /><span>DualSense <span>Studio</span></span></a>
    <div class="header-actions">
      <button class="icon-button" :disabled="!canUndo" title="Undo" aria-label="Undo" @click="undo"><AppIcon name="undo" /></button>
      <button class="icon-button" :disabled="!canRedo" title="Redo" aria-label="Redo" @click="redo"><AppIcon name="redo" /></button>
      <button id="randomize-header" class="outline" title="Randomize" aria-label="Randomize" @click="shuffle('palette')"><AppIcon name="shuffle" /><span>Randomize</span></button>
      <button id="share" class="outline" title="Share design" aria-label="Share design" @click="share"><AppIcon name="share" /><span>Share</span></button>
    </div>
  </header>

  <ModelDialog ref="modelDialog" :required="!studioReady&&!fatalError" @choose="chooseModel" />
  <ImageDialog ref="imageDialog" />
  <ShortcutsDialog ref="shortcutsDialog" />

  <main :class="{'panel-collapsed':panelCollapsed}" :style="drawerStyle">
    <section id="stage" :class="{'light-stage':activeBackdrop.light}" :style="{background:backdropCss(activeBackdrop)}" aria-label="Interactive 3D controller preview">
      <h1 class="visually-hidden">DualSense Studio: design a controller in 3D</h1>
      <ControllerViewport v-if="viewportStarted" ref="viewport" @status="report" />
      <button v-if="!viewportStarted&&!fatalError" class="outline load-model" @click="openModelChooser"><AppIcon name="controller" /> Choose a 3D model</button>
      <button v-if="panelCollapsed" class="panel-reopen outline" aria-controls="panel" aria-expanded="false" @click="panelCollapsed=false">Show menu <AppIcon name="left" /></button>
      <div v-if="hoverLabel" class="hover-label" aria-hidden="true">{{hoverLabel}}</div>
      <div v-if="loading||artworkBusy" id="loading" role="status" :class="{subtle:!loading}"><span class="spinner"></span><span>{{loading?loadingLabel:'Loading artwork…'}}</span></div>
      <div v-if="fatalError||contextLost" class="model-error" role="alert"><strong>{{contextLost?'3D preview paused':'Model unavailable'}}</strong><p>{{contextLost?'Your device took back graphics memory. The preview returns by itself when it can. Your design is safe.':fatalError}}</p>
        <div v-if="contextLost"><button class="outline" @click="reloadPage">Reload</button></div><div v-else><button class="outline" @click="retry">Try again</button><button class="outline" @click="openModelChooser">Choose another model</button></div></div>
      <div class="zoom-controls" role="group" aria-label="Zoom"><button aria-label="Zoom in" title="Zoom in" @click="studio?.zoom('in')"><AppIcon name="plus" /></button><button aria-label="Zoom out" title="Zoom out" @click="studio?.zoom('out')"><AppIcon name="minus" /></button><button aria-label="Reset view" title="Reset view" @click="resetCamera"><AppIcon name="fit" /></button></div>
      <div class="view-controls" role="group" aria-label="Camera"><button v-for="[key,name] in views" :key="key" :aria-pressed="activeView===key" @click="setView(key)">{{name}}</button><span></span><button :aria-pressed="rotating" aria-label="Rotate automatically" title="Rotate automatically" @click="toggleRotate"><AppIcon name="rotate" /></button></div>
      <p class="gesture"><span class="desktop-gesture">Drag to rotate · Scroll to zoom · Click a part to edit it</span><span class="mobile-gesture">Drag to rotate · Pinch to zoom · Tap a part to edit it</span></p>
    </section>

    <MobileDrawer v-model:expanded="expanded" @position="drawerPosition=$event">
      <div class="panel-navigation">
        <div class="studio-nav" role="tablist" aria-label="Studio sections"><button v-for="([key,name],index) in sections" :id="'nav-'+key" :key="key" role="tab" :aria-selected="section===key" :tabindex="section===key?0:-1" :aria-controls="'section-'+key" @click="selectSection(key)" @keydown="moveTab($event,index)">{{name}}</button></div>
        <button class="icon-button panel-collapse" aria-label="Hide menu" title="Hide menu" aria-controls="panel" aria-expanded="true" @click="panelCollapsed=true"><AppIcon name="right" /></button>
      </div>
      <div ref="panelScroll" class="panel-scroll">
        <section v-show="section==='customize'" id="section-customize" role="tabpanel" aria-labelledby="nav-customize">
          <PartLibrary v-show="!appearanceOpen" @select="selectPart" @preview="previewPart=$event" />
          <AppearanceEditor v-show="appearanceOpen" ref="editor" :busy="artworkBusy" @back="backToParts" @choose="choose" @choose-everywhere="chooseEverywhere" @upload="importTexture" @remove-texture="removeTexture" />
        </section>
        <section v-show="section==='lighting'" id="section-lighting" role="tabpanel" aria-labelledby="nav-lighting"><LightBarPanel :link="link" @toggle-link="toggleLink" /></section>
        <section v-show="section==='designs'" id="section-designs" role="tabpanel" aria-labelledby="nav-designs"><DesignsPanel :ready="studioReady&&!loading&&!contextLost" :backdrop="preferences.backdrop" @randomize="shuffle" @image="openImageDialog" /></section>
        <section v-show="section==='settings'" id="section-settings" role="tabpanel" aria-labelledby="nav-settings"><SettingsPanel v-model:backdrop="preferences.backdrop" v-model:skip-chooser="preferences.skipChooser" :model-name="modelById(quality).name" :loading="loading" @change-model="openModelChooser" @shortcuts="shortcutsDialog.open()" /></section>
      </div>
      <div v-show="section==='customize'&&appearanceOpen" class="panel-footer"><button class="primary" @click="finishEditing">Done</button><span>Changes save as you go</span></div>
    </MobileDrawer>
  </main>

  <div id="toast" :class="{show:toast.text}" @pointerenter="holdToast" @pointerleave="resumeToast" @focusin="holdToast" @focusout="resumeToast"><span role="status">{{toast.text}}</span><button v-if="toast.action" class="text-button" @click="toast.action.run()">{{toast.action.label}}</button></div>
</template>

<script setup>
import {computed,defineAsyncComponent,nextTick,onBeforeUnmount,onMounted,reactive,ref,watch} from 'vue';
import {backdropById,backdropCss} from './backdrops.js';
import {advancedParts,parentPart,targetsFor} from './catalog.js';
import {createControllerLink} from './controller-link.js';
import {designFromHash,designHash,isDesignHash} from './design.js';
import {modelById} from './models.js';
import {storage} from './storage.js';
import {readPreferences,writePreferences} from './preferences.js';
import {advanced,applyDesign,build,canRedo,canUndo,choosePalette,commit,currentDesign,forgetUploads,holdToast,light,notify,partLabel,randomize,redo,resumeToast,selectableKey,selectedPart,setAdvanced,startSession,studio,toast,undo,undoAction,uploads} from './store.js';
import AppIcon from './components/AppIcon.vue';
import AppearanceEditor from './components/AppearanceEditor.vue';
import DesignsPanel from './components/DesignsPanel.vue';
import ImageDialog from './components/ImageDialog.vue';
import LightBarPanel from './components/LightBarPanel.vue';
import MobileDrawer from './components/MobileDrawer.vue';
import ModelDialog from './components/ModelDialog.vue';
import PartLibrary from './components/PartLibrary.vue';
import SettingsPanel from './components/SettingsPanel.vue';
import ShortcutsDialog from './components/ShortcutsDialog.vue';
import StudioLogo from './components/StudioLogo.vue';

const loadViewport=()=>import('./components/ControllerViewport.vue');
const ControllerViewport=defineAsyncComponent(loadViewport);

// ---- Preferences ----------------------------------------------------------------
const preferences=reactive(readPreferences(storage));
watch(preferences,value=>writePreferences(storage,value));
const activeBackdrop=computed(()=>backdropById(preferences.backdrop));

// ---- Menus ----------------------------------------------------------------------
const sections=[['customize','Customize'],['lighting','Light bar'],['designs','Designs'],['settings','Settings']];
const section=ref('customize'),appearanceOpen=ref(false),expanded=ref(false),panelCollapsed=ref(false);
const panelScroll=ref(null),editor=ref(null),modelDialog=ref(null),imageDialog=ref(null),shortcutsDialog=ref(null);
const scrollMenuTop=()=>nextTick(()=>panelScroll.value?.scrollTo({top:0}));
function selectSection(key){section.value=key;expanded.value=true;scrollMenuTop();}
function moveTab(event,index){
  const last=sections.length-1;
  const next={ArrowRight:index===last?0:index+1,ArrowLeft:index?index-1:last,Home:0,End:last}[event.key];
  if(next===undefined)return;
  event.preventDefault();selectSection(sections[next][0]);
  nextTick(()=>document.getElementById('nav-'+sections[next][0])?.focus());
}
function openPart(key){
  selectedPart.value=key;section.value='customize';appearanceOpen.value=true;previewPart.value=null;
  expanded.value=true;panelCollapsed.value=false;scrollMenuTop();
}
function selectPart(key){
  openPart(key);editor.value.focus();
  // Turn the controller when the chosen part is on the side facing away.
  const wanted=parentPart(key)==='rear'?'back':['all','triggers'].includes(parentPart(key))?null:'front';
  if(wanted&&studio.value&&studio.value.facing()!==wanted)setView(wanted);
}
function backToParts(){
  appearanceOpen.value=false;scrollMenuTop();
  nextTick(()=>document.querySelector(`[data-part="${selectedPart.value}"]`)?.focus({preventScroll:false}));
}
function finishEditing(){backToParts();expanded.value=false;}
const drawerPosition=ref(null);
const drawerStyle=computed(()=>drawerPosition.value?.mobile?{'--preview-height':drawerPosition.value.top+'px','--preview-transition':drawerPosition.value.dragging?'none':undefined}:{});

// ---- 3D preview -------------------------------------------------------------------
const viewport=ref(null),viewportStarted=ref(false),studioReady=ref(false);
const quality=ref(preferences.model||'original'),loading=ref(false),loadingLabel=ref(''),fatalError=ref(''),contextLost=ref(false);
let pendingModel=null;
const openModelChooser=()=>modelDialog.value.open(studioReady.value?quality.value:preferences.model,preferences.skipChooser);
function chooseModel({model,remember}){
  preferences.model=model;preferences.skipChooser=remember;
  startModel(model);
}
async function startModel(model){
  fatalError.value='';
  if(studio.value){pendingModel=model;studio.value.load(model);return;}
  loading.value=true;loadingLabel.value='Starting 3D preview…';
  pendingModel=model;viewportStarted.value=true;
  try{await loadViewport();}
  catch(error){
    viewportStarted.value=false;loading.value=false;
    fatalError.value='The 3D preview could not be loaded. Check your connection and try again.';
    console.error(error);
  }
}
async function retry(){viewportStarted.value=Boolean(studio.value);await nextTick();startModel(pendingModel||quality.value);}
watch(viewport,component=>{
  if(!component)return;
  try{
    const instance=component.initialize();
    studio.value=instance;
    instance.apply(build);instance.setLight(light.value);instance.load(pendingModel);
  }catch(error){
    loading.value=false;fatalError.value='Your browser could not start the 3D preview. Enable WebGL or try a different browser.';
    console.error(error);
  }
},{flush:'post'});
function report(status){
  if('artworkLoading' in status)downloadingArtwork.value=status.artworkLoading;
  if('hover' in status)hovered.value=status.hover;
  if('contextLost' in status)contextLost.value=status.contextLost;
  if(status.moved)activeView.value='';
  if(status.picked)pickPart(status.picked);
  if(status.loading!==undefined)loading.value=status.loading;
  const name=modelById(status.level).name;
  if(status.loading)loadingLabel.value=`Loading ${name}…`;
  if(status.progress!==undefined)loadingLabel.value=`Loading ${name} · ${status.progress}%`;
  if(status.phase==='preparing')loadingLabel.value=`Preparing ${name}…`;
  if(status.quality)quality.value=status.quality;
  if(status.error){if(studioReady.value)notify(status.error);else fatalError.value=status.error;}
  else if(status.loading===false){fatalError.value='';studioReady.value=true;}
}
const reloadPage=()=>location.reload();

// ---- Camera -----------------------------------------------------------------------
const views=[['front','Front'],['back','Rear'],['angle','Perspective']];
const activeView=ref('angle'),rotating=ref(false);
function setView(view,resetDistance=false){activeView.value=view;studio.value?.view(view,resetDistance);}
const resetCamera=()=>setView('angle',true);
function toggleRotate(){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){notify('Automatic rotation is off because your device asks for reduced motion.');return;}
  rotating.value=!rotating.value;studio.value?.rotate(rotating.value);
}

// ---- Pointing at parts --------------------------------------------------------------
const hovered=ref(null),previewPart=ref(null);
const hoverLabel=computed(()=>!hovered.value||loading.value?'':hovered.value==='light'?'Light bar':partLabel(selectableKey(hovered.value)));
watch([hovered,previewPart,advanced],()=>{
  const key=previewPart.value||(hovered.value&&hovered.value!=='light'?selectableKey(hovered.value):null);
  studio.value?.highlight(key?targetsFor(key):[]);
});
function pickPart(piece){
  if(piece==='light'){selectSection('lighting');panelCollapsed.value=false;return;}
  // Create, Options, PS and Mute have no group, so picking one switches to single pieces.
  const key=selectableKey(piece);
  if(key===piece&&targetsFor(key).length===1&&key!=='touchpad')setAdvanced(true);
  openPart(key);
}

// ---- Changing the design --------------------------------------------------------------
const applyingArtwork=ref(false),downloadingArtwork=ref(false);
const artworkBusy=computed(()=>applyingArtwork.value||downloadingArtwork.value);
const paintFrame=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
/** Drawing artwork blocks the page briefly, so show the spinner before starting. */
async function withArtworkLoading(change){
  if(artworkBusy.value)return;
  applyingArtwork.value=true;
  try{await nextTick();await paintFrame();await change();await nextTick();await paintFrame();}
  finally{applyingArtwork.value=false;}
}
function choose(entry){
  if(entry.type==='edition')return withArtworkLoading(()=>choosePalette(entry));
  choosePalette(entry);
}
const chooseEverywhere=entry=>withArtworkLoading(()=>{
  choosePalette(entry,advancedParts.map(([key])=>key));
  notify(`${entry.name} is on the whole controller.`,undoAction);
});
const shuffle=style=>withArtworkLoading(()=>{commit();randomize(style);});
async function importTexture(file){
  const target=selectedPart.value;
  if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>20*1024*1024){notify('Choose a PNG, JPG or WebP under 20 MB.');return;}
  if(!studio.value){notify('Wait for the controller to load first.');return;}
  try{
    await withArtworkLoading(()=>studio.value.texture(target,file));
    targetsFor(target).forEach(key=>uploads[key]=file.name);
    notify(`Texture added to ${partLabel(target).toLowerCase()}.`);
  }catch{notify('That image could not be read. Try another one.');}
}
function removeTexture(){forgetUploads(targetsFor(selectedPart.value));studio.value?.apply(build);}

// ---- Sharing ----------------------------------------------------------------------------
async function share(){
  const url=new URL(location.href);url.hash=designHash(currentDesign());
  const note=Object.keys(uploads).length?' Imported textures aren’t included.':'';
  if(navigator.share&&matchMedia('(pointer:coarse)').matches){
    try{await navigator.share({title:'My DualSense design',url:url.href});return;}
    catch(error){if(error.name==='AbortError')return;}
  }
  try{await navigator.clipboard.writeText(url.href);notify('Link copied.'+note);}
  catch{history.replaceState(null,'',url);notify('Copy the link from the address bar.'+note);}
}
function openSharedLink(){
  if(!isDesignHash(location.hash))return;
  const design=designFromHash(location.hash);
  // Drop the link once it's open. Otherwise a reload would discard every later edit.
  history.replaceState(null,'',location.pathname+location.search);
  if(!design){notify('That design link is incomplete or damaged. Your own design is unchanged.');return;}
  commit();applyDesign(design);commit();
  notify(`Opened ${design.name?`“${design.name}”`:'a shared design'}.`,canUndo.value?{...undoAction,label:'Back to mine'}:null);
}
function openImageDialog(){
  if(studioReady.value&&!loading.value&&!contextLost.value)imageDialog.value.open(preferences.backdrop);
  else notify('Wait for the controller to load first.');
}

// ---- Real controller ------------------------------------------------------------------------
const link=reactive({connected:false,busy:false,name:''});
const controller=createControllerLink(({connected,name,message})=>{link.connected=connected;link.name=name;if(message)notify(message);});
watch(light,value=>controller.setColor(value));
async function toggleLink(){
  if(link.connected){controller.disconnect();return;}
  link.busy=true;
  try{await controller.connect(light.value);}
  catch(error){console.error(error);notify('That controller could not be opened. Close other apps that use it and try again.');}
  finally{link.busy=false;}
}

// ---- Keyboard -------------------------------------------------------------------------------
const shortcuts={
  1:()=>setView('front'),2:()=>setView('back'),3:()=>setView('angle'),0:resetCamera,
  '+':()=>studio.value?.zoom('in'),'=':()=>studio.value?.zoom('in'),'-':()=>studio.value?.zoom('out'),
  r:()=>shuffle('palette'),s:openImageDialog,'?':()=>shortcutsDialog.value.open(),
};
function onKeydown(event){
  if(event.defaultPrevented||event.altKey||document.querySelector('dialog[open]'))return;
  const field=event.target.closest?.('input:not([type=checkbox],[type=radio],[type=color],[type=file]),select,textarea');
  const key=event.key.toLowerCase();
  if(event.ctrlKey||event.metaKey){
    if(field||!['z','y'].includes(key))return;
    event.preventDefault();
    if(key==='y'||event.shiftKey)redo();else undo();
    return;
  }
  if(field)return;
  if(key==='escape'&&appearanceOpen.value&&section.value==='customize')backToParts();
  else if(Object.hasOwn(shortcuts,key)&&!event.repeat){event.preventDefault();shortcuts[key]();}
}

startSession();
onMounted(()=>{
  addEventListener('hashchange',openSharedLink);addEventListener('keydown',onKeydown);
  openSharedLink();
  if(preferences.skipChooser)startModel(preferences.model);else openModelChooser();
});
onBeforeUnmount(()=>{removeEventListener('hashchange',openSharedLink);removeEventListener('keydown',onKeydown);controller.dispose();});
</script>

<template>
  <dialog ref="dialog" class="dialog" aria-labelledby="image-title" @close="preview=''">
    <form @submit.prevent="save">
      <h2 id="image-title">Save an image</h2>
      <div class="image-preview" :class="{checkered:background==='transparent'}" :style="{aspectRatio:`${size.width}/${size.height}`}"><img v-if="preview" :src="preview" alt="Preview of the exported image"></div>
      <fieldset class="choices"><legend>Size</legend><label v-for="item in sizes" :key="item.id"><input v-model="sizeId" type="radio" name="image-size" :value="item.id"><span>{{item.name}}<small>{{item.width}} × {{item.height}}</small></span></label></fieldset>
      <fieldset class="backdrops"><legend>Background</legend>
        <label v-for="item in backdrops" :key="item.id"><input v-model="background" type="radio" name="image-background" class="visually-hidden" :value="item.id"><span :style="{background:backdropCss(item)}"></span>{{item.name}}</label>
        <label><input v-model="background" type="radio" name="image-background" class="visually-hidden" value="transparent"><span class="checkered"></span>None</label></fieldset>
      <p class="hint">Uses the angle and zoom you have now.</p>
      <div class="dialog-actions"><button type="button" class="outline" @click="dialog.close()">Cancel</button><button class="primary" type="submit" :disabled="saving">{{saving?'Saving…':'Save PNG'}}</button></div>
    </form>
  </dialog>
</template>

<script setup>
import {computed,nextTick,ref,watch} from 'vue';
import {backdropById,backdropCss,backdrops} from '../backdrops.js';
import {downloadBlob} from '../files.js';
import {notify,studio} from '../store.js';

const sizes=[
  {id:'wide',name:'Wide',width:1920,height:1080},{id:'square',name:'Square',width:1600,height:1600},
  {id:'phone',name:'Phone',width:1080,height:1920},{id:'large',name:'4K',width:3840,height:2160},
];
const dialog=ref(null),sizeId=ref('wide'),background=ref('studio'),preview=ref(''),saving=ref(false);
const size=computed(()=>sizes.find(item=>item.id===sizeId.value));
const backdrop=computed(()=>background.value==='transparent'?null:backdropById(background.value));
function draw(){
  const scale=440/Math.max(size.value.width,size.value.height);
  preview.value=studio.value.capture({width:Math.round(size.value.width*scale),height:Math.round(size.value.height*scale),backdrop:backdrop.value}).toDataURL('image/png');
}
watch([sizeId,background],()=>{if(dialog.value?.open)draw();});
function open(current){background.value=current;dialog.value.showModal();nextTick(draw);}
async function save(){
  saving.value=true;
  try{
    await nextTick();
    const canvas=studio.value.capture({width:size.value.width,height:size.value.height,backdrop:backdrop.value});
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
    if(!blob)throw new Error('The browser could not encode the image');
    downloadBlob(blob,`dualsense-${sizeId.value}.png`);
    dialog.value.close();
  }catch(error){console.error(error);notify('This device couldn’t create an image that large. Try a smaller size.');}
  finally{saving.value=false;}
}
defineExpose({open});
</script>

<template>
  <dialog ref="dialog" class="dialog" aria-labelledby="model-title" @cancel="required&&$event.preventDefault()">
    <form @submit.prevent="submit">
      <StudioLogo />
      <h2 id="model-title">Choose a 3D model</h2>
      <p class="hint">Both work with every design, and you can switch at any time.</p>
      <label v-for="model in models" :key="model.id" class="model-option"><input v-model="chosen" type="radio" :value="model.id" name="model">
        <span><strong>{{model.name}} <small v-if="model.id===suggested">Suggested</small></strong><span>{{model.description}}</span><em>{{model.megabytes}} MB download</em></span></label>
      <label class="check"><input v-model="remember" type="checkbox"> Remember this and skip the question next time</label>
      <div class="dialog-actions"><button v-if="!required" type="button" class="outline" @click="dialog.close()">Cancel</button><button class="primary" type="submit" autofocus>Continue</button></div>
    </form>
  </dialog>
</template>

<script setup>
import {ref} from 'vue';
import {models,suggestedModel} from '../models.js';
import StudioLogo from './StudioLogo.vue';

defineProps({required:Boolean});
const emit=defineEmits(['choose']);
const dialog=ref(null),suggested=suggestedModel(),chosen=ref(suggested),remember=ref(false);
function open(current,skipping=false){chosen.value=current||suggested;remember.value=skipping;if(!dialog.value.open)dialog.value.showModal();}
function submit(){dialog.value.close();emit('choose',{model:chosen.value,remember:remember.value});}
defineExpose({open});
</script>

<template>
  <h2>Settings</h2>
  <h3>Preview</h3>
  <div class="row"><span><b>Controller model</b><small>{{modelName}}</small></span><button class="outline" :disabled="loading" @click="$emit('change-model')">Change</button></div>
  <label class="row"><span><b>Ask which model to load</b><small>Show the model chooser each time you open the studio.</small></span><input type="checkbox" class="switch" role="switch" :checked="!skipChooser" @change="$emit('update:skipChooser',!$event.target.checked)"></label>
  <fieldset class="backdrops"><legend>Background</legend>
    <label v-for="item in backdrops" :key="item.id"><input type="radio" name="backdrop" class="visually-hidden" :value="item.id" :checked="backdrop===item.id" @change="$emit('update:backdrop',item.id)"><span :style="{background:backdropCss(item)}"></span>{{item.name}}</label></fieldset>
  <h3>Help</h3>
  <button class="action" @click="$emit('shortcuts')"><span>Keyboard shortcuts<small>Move faster without the menus.</small></span><AppIcon name="keyboard" /></button>
  <p class="hint">An unofficial fan project, not affiliated with Sony. 3D model by <a href="https://sketchfab.com/3d-models/playstation-5-dualsense-878c1f882808477ab81c2fe86d5a3936" target="_blank" rel="noreferrer">AHarmlessPotato, CC BY 4.0</a>. <a href="./ASSETS.md" target="_blank">About the assets</a> · <a href="./RIGHTS.md" target="_blank">Rights notice</a></p>
</template>

<script setup>
import {backdropCss,backdrops} from '../backdrops.js';
import AppIcon from './AppIcon.vue';

defineProps({modelName:{type:String,required:true},loading:Boolean,backdrop:{type:String,required:true},skipChooser:Boolean});
defineEmits(['change-model','shortcuts','update:backdrop','update:skipChooser']);
</script>

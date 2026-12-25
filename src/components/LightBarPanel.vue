<template>
  <h2>Light bar</h2>
  <p class="hint">Choose a player color, or pick your own.</p>
  <div class="player-colors">
    <button v-for="preset in presets" :key="preset.name" :aria-pressed="light===preset.color" :style="{'--player-color':preset.color}" @click="light=preset.color"><span class="player-dot"></span>{{preset.name}}</button>
  </div>
  <label class="row"><span><b>Custom color</b><small>{{light.toUpperCase()}}</small></span><input v-model="light" type="color" aria-label="Custom light bar color"></label>
  <div v-if="hidSupported()" class="row">
    <span><b>Your controller</b><small>{{link.connected?`${link.name} now follows this color.`:'Connect a DualSense by USB or Bluetooth to show this color on its real light bar. Experimental.'}}</small></span>
    <button class="outline" :disabled="link.busy" @click="$emit('toggle-link')">{{link.connected?'Disconnect':link.busy?'Connecting…':'Connect'}}</button>
  </div>
</template>

<script setup>
import {hidSupported} from '../controller-link.js';
import {light} from '../store.js';

defineProps({link:{type:Object,required:true}});
defineEmits(['toggle-link']);
const presets=[{name:'Player 1',color:'#0072ff'},{name:'Player 2',color:'#ff334f'},{name:'Player 3',color:'#32d16d'},{name:'Player 4',color:'#ed69bb'},{name:'White',color:'#ffffff'}];
</script>

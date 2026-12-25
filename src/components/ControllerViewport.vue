<template><div id="canvas-wrap" ref="container"></div></template>

<script setup>
import {ref,onBeforeUnmount} from 'vue';
import {createStudio} from '../studio.js';

const container=ref(null),emit=defineEmits(['status']);
let studio;
function initialize(){
  studio??=createStudio(container.value,status=>emit('status',status));
  return studio;
}
defineExpose({initialize});
onBeforeUnmount(()=>studio?.dispose());
</script>

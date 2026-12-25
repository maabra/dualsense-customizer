<template>
  <dialog ref="dialog" class="dialog" aria-labelledby="shortcuts-title">
    <h2 id="shortcuts-title">Keyboard shortcuts</h2>
    <dl class="shortcuts"><div v-for="[keys,label] in shortcuts" :key="label"><dt>{{label}}</dt><dd><kbd v-for="key in keys" :key="key">{{key}}</kbd></dd></div></dl>
    <form method="dialog" class="dialog-actions"><button class="primary" autofocus>Close</button></form>
  </dialog>
</template>

<script setup>
import {ref} from 'vue';
const dialog=ref(null),mod=/Mac|iPhone|iPad/.test(navigator.platform)?'⌘':'Ctrl';
const shortcuts=[[[mod,'Z'],'Undo'],[[mod,'Shift','Z'],'Redo'],[['1'],'Front view'],[['2'],'Rear view'],[['3'],'Perspective view'],[['0'],'Reset view'],[['+','−'],'Zoom'],[['R'],'Randomize'],[['S'],'Save an image'],[['Esc'],'Back to all parts'],[['?'],'Show this list']];
defineExpose({open:()=>dialog.value.showModal()});
</script>

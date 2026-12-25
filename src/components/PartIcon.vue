<template><span class="part-icon" aria-hidden="true" :style="style"></span></template>
<script setup>
import { computed } from 'vue';
import { iconColumns, iconPosition, iconRows, iconSheet } from '../part-icons.js';
import { assetUrl } from '../asset-url.js';
const props=defineProps({part:{type:String,required:true}});
const sheet=`url(${assetUrl(iconSheet)})`;
const style=computed(()=>({backgroundImage:sheet,backgroundPosition:iconPosition(props.part),backgroundSize:`${iconColumns*100}% ${iconRows*100}%`}));
</script>
<style scoped>
/* Pictures are 4:3. The width sets the size, so they can never be stretched. */
.part-icon{display:block;width:56px;aspect-ratio:4/3;flex-shrink:0;background-repeat:no-repeat;filter:drop-shadow(0 1px 2px #0008)}
</style>

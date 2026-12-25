<template>
  <svg class="app-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path :d="paths[name]"/></svg>
</template>

<script setup>
defineProps({name:{type:String,required:true}});
const paths={
  undo:'M8 5 4 9l4 4M4 9h10a5.5 5.5 0 0 1 0 11h-3',
  redo:'m16 5 4 4-4 4M20 9H10a5.5 5.5 0 0 0 0 11h3',
  shuffle:'M3 7h3.5c5 0 6 10 11 10H21m0 0-3-3m3 3-3 3M3 17h3.5c1.6 0 2.8-1 3.8-2.4M13.700 9.400C14.700 8 15.900 7 17.500 7H21m0 0-3-3m3 3-3 3',
  share:'M12 15V3.500M8 7l4-4 4 4M5 12v7a1.500 1.500 0 0 0 1.500 1.500h11A1.500 1.500 0 0 0 19 19v-7',
  fit:'M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5',
  plus:'M12 5v14M5 12h14',
  minus:'M5 12h14',
  rotate:'M20 12a8 8 0 1 1-2.300-5.600M20 3.500V8h-4.500',
  left:'m14.500 5-7 7 7 7',
  right:'m9.500 5 7 7-7 7',
  lock:'M7 10.500V8a5 5 0 0 1 10 0v2.500M6 10.500h12v9H6z',
  unlock:'M7 10.500V8a5 5 0 0 1 9.600-2M6 10.500h12v9H6z',
  mirror:'M12 4v16M8.500 8 4 12l4.500 4M15.500 8l4.500 4-4.500 4',
  check:'m5 12.500 4.500 4.500L19 7.500',
  search:'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14m5-2 4.500 4.500',
  close:'M6 6l12 12M18 6 6 18',
  image:'M4 5h16v14H4zM4 16l4.500-4.500 4 4 2.500-2.500 5 4M15.500 9h.01',
  save:'M6 4h12v16l-6-4-6 4z',
  download:'M12 4v11m-4-4 4 4 4-4M5 20h14',
  upload:'M12 15V4M8 8l4-4 4 4M5 20h14',
  trash:'M5 7h14M10 7V4.500h4V7M7 7l1 13h8l1-13',
  keyboard:'M3 7h18v11H3zM7 11h.01M11 11h.01M15 11h.01M8 14.500h8',
  controller:'M7.500 7h9c2.500 0 3.500 4 4 8 .3 3-2 3.500-3.500 1.500L15.500 15h-7L7 16.500C5.500 18.500 3.200 18 3.500 15c.5-4 1.500-8 4-8',
};
</script>

import { createApp } from 'vue';
import '@fontsource-variable/dm-sans/wght.css';
import './styles.css';
import App from './App.vue';
import { notify } from './store.js';
const app = createApp(App);
let started = false;
app.config.errorHandler = error => {
  console.error(error);
  // One failed action shouldn't replace a working studio with the startup error screen.
  if (started) notify('Something went wrong with that action. Your design is safe.');
  else window.studioBoot?.fail();
};
try {
  app.mount('#app');
  started = true;
  window.studioBoot?.ready();
} catch (error) {
  console.error(error);
  window.studioBoot?.fail();
}

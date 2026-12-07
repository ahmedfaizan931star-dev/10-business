import { mount } from 'svelte';
import App from './App.svelte';
import '../../src/templates/template.css';
const target = document.getElementById('app');
target.replaceChildren();
mount(App, { target });

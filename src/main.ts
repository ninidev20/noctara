import { mount } from 'svelte';
import './estilo.css';
import App from './interfaz/App.svelte';

mount(App, { target: document.getElementById('app')! });

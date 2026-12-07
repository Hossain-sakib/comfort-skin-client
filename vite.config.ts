import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const apiTarget = process.env.COMFORT_SKIN_API_TARGET ?? 'http://127.0.0.1:4000';
const proxy = { '/api': { target: apiTarget } };

export default defineConfig({ plugins: [react(), tailwindcss()], server: { proxy }, preview: { proxy } });

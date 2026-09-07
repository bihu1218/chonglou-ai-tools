import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({base:'/chonglou-ai-tools/',plugins:[react()],build:{outDir:"docs",rollupOptions:{input:{index:'index.html',chat:'chat/index.html',home:'home/index.html'}},sourcemap:false}});


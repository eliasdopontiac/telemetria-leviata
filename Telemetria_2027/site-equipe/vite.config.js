import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import editor from '@animatorkit/editor/vite';

export default defineConfig({
  plugins: [editor(), tailwindcss(), react()],
  build: {
    rolldownOptions: {
      output: {
        inlineDynamicImports: true
      }
    }
  }
});

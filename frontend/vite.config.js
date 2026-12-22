import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    host: true, // Permite acceso desde tablets en la misma red local (LAN)
    port: 5173,
    open: false,
    // En desarrollo la interfaz usa `/api` (misma origen) y Vite lo reenvía al backend.
    // Así funciona igual en localhost y desde una tablet vía http://IP-DE-LA-PC:5173.
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
    },
  },
});

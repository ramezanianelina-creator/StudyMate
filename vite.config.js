
import { defineConfig } from 'vite';
import { resolve } from 'node:path';

export default defineConfig({
    server: {
        port: 5174,

        proxy: {
            '/api': {
                target: 'http://localhost:3000',
                changeOrigin: true,
                secure: false
            }
        }
    },

    build: {
        rollupOptions: {
            input: {
                main: resolve(process.cwd(), 'index.html'),
                about: resolve(process.cwd(), 'about.html'),
                library: resolve(process.cwd(), 'library.html')
            }
        }
    }
});

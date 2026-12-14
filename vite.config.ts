import { defineConfig } from 'vite';
import { visualizer } from 'rollup-plugin-visualizer';
import viteCompression from 'vite-plugin-compression';

export default defineConfig({
    plugins: [
        viteCompression({ algorithm: 'gzip', ext: '.gz', threshold: 1024 }),
        visualizer({ filename: 'stats.html', gzipSize: true, brotliSize: true }),
    ],
    build: {
        target: 'es2022',
        sourcemap: false,
        rolldownOptions: {
            output: {
                codeSplitting: {
                    groups: [
                        {
                            name: 'scene',
                            test: /[\\/]node_modules[\\/]three[\\/]/,
                            priority: 20,
                        },
                        {
                            name: 'arrow',
                            test: /[\\/]node_modules[\\/]apache-arrow[\\/]/,
                            priority: 20,
                        },
                    ],
                },
            },
        },
        chunkSizeWarningLimit: 800,
    },
    server: {
        port: 5173,
        proxy: {
            '/api': {
                target: 'http://localhost:8080',
                changeOrigin: true,
            },
        },
    },
});
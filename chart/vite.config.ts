import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
    server: {
        port: 4000,
        host: "0.0.0.0",
        allowedHosts: ["dev1.deps.me"],
    },
    plugins: [
        tailwindcss(),
    ]
})

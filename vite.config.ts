import { readFileSync } from 'node:fs'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const hosting = JSON.parse(readFileSync('vercel.json', 'utf8')) as {
  headers: { headers: { key: string; value: string }[] }[]
}

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // `npm run preview` answers with the live headers, plus the local API.
  preview: {
    headers: Object.fromEntries(
      hosting.headers
        .flatMap((rule) => rule.headers)
        .map(({ key, value }) => [
          key,
          value.replace(
            "connect-src 'self'",
            "connect-src 'self' http://127.0.0.1:3000 http://localhost:3000",
          ),
        ]),
    ),
  },
})

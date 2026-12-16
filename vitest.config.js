import { defineConfig } from 'vitest/config'
import dotenv from 'dotenv'

const { parsed } = dotenv.config({ path: '.env.test' })

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.js'],
    env: {
      ...(parsed || {}),
      NODE_ENV: 'test'
    },
    fileParallelism: false
  }
})

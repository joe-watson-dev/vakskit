import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://kits.vakaks.com',
  output: 'static',
  markdown: {
    shikiConfig: {
      themes: {
        light: 'github-light',
        dark: 'github-dark-default',
      },
    },
  },
});

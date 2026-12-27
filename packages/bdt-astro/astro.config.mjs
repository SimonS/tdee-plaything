import react from '@astrojs/react';
import { defineConfig, fontProviders } from 'astro/config';

export default defineConfig ({
  root: ".", // Where to resolve all URLs relative to. Useful if you have a monorepo project.
  site: "https://playground.breakfastdinnertea.co.uk/", // Your public domain, e.g.: https://my-site.dev/. Used to generate sitemaps and canonical URLs.
  integrations: [react()],
  trailingSlash: 'always',
  build: {
    inlineStylesheets: 'auto',
  },
  fonts: [
    {
      provider: fontProviders.google(),
      name: 'League Gothic',
      cssVariable: '--font-league-gothic',
      styles: ['normal'],
    },
    {
      provider: fontProviders.google(),
      name: 'Archivo',
      cssVariable: '--font-archivo',
      weights: [400],
      styles: ['normal'],
    },
    {
      provider: fontProviders.google(),
      name: 'Archivo',
      cssVariable: '--font-archivo',
      weights: [700],
      styles: ['normal'],
    },
    {
      provider: fontProviders.google(),
      name: 'Archivo',
      cssVariable: '--font-archivo',
      weights: [700],
      styles: ['normal'],
      options: { experimental: { variableAxis: { wdth: ['125'] } } },
    },
    {
      provider: fontProviders.google(),
      name: 'Bodoni Moda',
      cssVariable: '--font-bodoni-moda',
      styles: ['italic'],
      fallbacks: ['serif'],
    },
  ],
});

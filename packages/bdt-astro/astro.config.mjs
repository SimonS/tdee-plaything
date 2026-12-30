import react from '@astrojs/react';
import { defineConfig, fontProviders } from 'astro/config';

const archivo = {
  provider: fontProviders.google(),
  name: 'Archivo',
  cssVariable: '--font-archivo',
  styles: ['normal'],
};

const sourceSerif = {
  provider: fontProviders.google(),
  name: 'Source Serif 4',
  cssVariable: '--font-source-serif',
  fallbacks: ['Georgia', 'serif'],
  options: { experimental: { variableAxis: { opsz: [['8', '60']] } } },
};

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
    { ...archivo, weights: [400] },
    { ...archivo, weights: [700] },
    {
      ...archivo,
      weights: [700],
      options: { experimental: { variableAxis: { wdth: ['125'] } } },
    },
    { ...sourceSerif, weights: [400], styles: ['normal', 'italic'] },
    { ...sourceSerif, weights: [700], styles: ['normal'] },
    {
      provider: fontProviders.google(),
      name: 'Bodoni Moda',
      cssVariable: '--font-bodoni-moda',
      styles: ['italic'],
      fallbacks: ['serif'],
    },
  ],
});

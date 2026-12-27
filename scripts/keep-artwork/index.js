// Netlify build plugin, named in netlify.toml: keeps the podcast artwork a build makes, so the next
// one only fetches new covers. Netlify keeps nothing of its own accord outside what it installs, and
// netlify-plugin-cache, which does the same job, has had no release since 2022.
const ARTWORK = "packages/bdt-astro/.cache/podcast-artwork";

const onPreBuild = async ({ utils }) => {
  const restored = await utils.cache.restore(ARTWORK);
  console.log(
    `keep-artwork: ${restored ? "restored podcast artwork" : "no podcast artwork to restore"}`,
  );
};

const onPostBuild = async ({ utils }) => {
  const saved = await utils.cache.save(ARTWORK);
  console.log(
    `keep-artwork: ${saved ? "saved podcast artwork" : "no podcast artwork to save"}`,
  );
};

module.exports = { onPreBuild, onPostBuild };

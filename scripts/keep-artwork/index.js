// Netlify build plugin, named in netlify.toml: keeps the podcast artwork a build makes, so the next
// one only fetches new covers. Netlify keeps installed dependencies between builds, but this folder
// only if a build saves it. netlify-plugin-cache would add a dependency for the same two calls, and
// a failed restore would stop the deploy.
const ARTWORK = "packages/bdt-astro/.cache/podcast-artwork";

const onPreBuild = async ({ utils }) => {
  try {
    const restored = await utils.cache.restore(ARTWORK);
    console.log(
      `keep-artwork: ${restored ? "restored podcast artwork" : "no podcast artwork to restore"}`,
    );
  } catch (error) {
    utils.build.failPlugin("Couldn't restore podcast artwork", { error });
  }
};

const onPostBuild = async ({ utils }) => {
  try {
    const saved = await utils.cache.save(ARTWORK);
    console.log(
      `keep-artwork: ${saved ? "saved podcast artwork" : "no podcast artwork to save"}`,
    );
  } catch (error) {
    utils.build.failPlugin("Couldn't save podcast artwork", { error });
  }
};

module.exports = { onPreBuild, onPostBuild };

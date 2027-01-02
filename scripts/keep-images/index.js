// Netlify build plugin, named in netlify.toml: keeps the copies of podcast artwork and of Posts'
// images that a build makes, so the next one only fetches new ones. Netlify keeps installed
// dependencies between builds, but these folders only if a build saves them. netlify-plugin-cache
// would add a dependency for the same two calls, and a failed restore would stop the deploy.
const KEPT = [
  ["podcast artwork", "packages/bdt-astro/.cache/podcast-artwork"],
  ["Post images", "packages/bdt-astro/.cache/post-images"],
];

const forEachKept = async (utils, { action, done }) => {
  for (const [name, folder] of KEPT) {
    try {
      const found = await utils.cache[action](folder);
      console.log(
        `keep-images: ${found ? `${done} ${name}` : `no ${name} to ${action}`}`,
      );
    } catch (error) {
      utils.build.failPlugin(`Couldn't ${action} ${name}`, { error });
    }
  }
};

const onPreBuild = ({ utils }) =>
  forEachKept(utils, { action: "restore", done: "restored" });

const onPostBuild = ({ utils }) =>
  forEachKept(utils, { action: "save", done: "saved" });

module.exports = { onPreBuild, onPostBuild };

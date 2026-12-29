// Load only the selected language's walkthroughs when a learner requests them.
// Static JSON imports in the language modules work in Node and Vite's dev server.
const loaders = {
  javascript: () => import("./javascript-walkthrough.js"),
  php: () => import("./php-walkthrough.js"),
  python: () => import("./python-walkthrough.js"),
  go: () => import("./go-walkthrough.js"),
};

export async function walkthroughFor(missionId, language) {
  if (!Object.hasOwn(loaders, language)) return null;
  const { default: walkthroughs } = await loaders[language]();
  return Object.hasOwn(walkthroughs, missionId)
    ? walkthroughs[missionId]
    : null;
}

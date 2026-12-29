// Load only the selected language's walkthroughs when a learner requests them.
const loaders = {
  javascript: () =>
    import("./javascript-walkthroughs.json", { with: { type: "json" } }),
  php: () => import("./php-walkthroughs.json", { with: { type: "json" } }),
  python: () =>
    import("./python-walkthroughs.json", { with: { type: "json" } }),
  go: () => import("./go-walkthroughs.json", { with: { type: "json" } }),
};

export async function walkthroughFor(missionId, language) {
  if (!Object.hasOwn(loaders, language)) return null;
  const { default: walkthroughs } = await loaders[language]();
  return Object.hasOwn(walkthroughs, missionId)
    ? walkthroughs[missionId]
    : null;
}

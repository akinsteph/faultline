import javascript from "./javascript.json" with { type: "json" };
import php from "./php.json" with { type: "json" };
import python from "./python.json" with { type: "json" };
import go from "./go.json" with { type: "json" };
import explanations from "./explanations.json" with { type: "json" };

export const sampleLanguages = { javascript, php, python, go };

export function sampleFor(missionId, language) {
  if (!Object.hasOwn(sampleLanguages, language)) return null;
  const examples = sampleLanguages[language];
  if (
    !Object.hasOwn(examples, missionId) ||
    !Object.hasOwn(explanations, missionId)
  )
    return null;
  return { code: examples[missionId], explanation: explanations[missionId] };
}

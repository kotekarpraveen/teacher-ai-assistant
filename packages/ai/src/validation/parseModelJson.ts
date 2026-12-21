/**
 * Shared parser for model-produced JSON.
 *
 * Accepts plain JSON and a single Markdown code fence. It deliberately does
 * not repair malformed JSON: callers must surface parse failures and never
 * treat partially recovered output as validated content.
 */
export function parseModelJson(rawOutput: string): unknown {
  const trimmed = rawOutput.trim();
  const fenced = trimmed.match(/^\x60\x60\x60(?:json)?\s*\n?([\s\S]*?)\n?\x60\x60\x60$/i);
  const candidate = (fenced ? fenced[1] : trimmed).trim();
  if (!candidate) {
    throw new SyntaxError("AI output is empty");
  }
  return JSON.parse(candidate) as unknown;
}

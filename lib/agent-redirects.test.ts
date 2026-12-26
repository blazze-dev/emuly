import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";
import { agentRedirects } from "./agent-redirects.ts";
import { SKILL_NAME, skillFile, skillNotFound } from "./agent-runbook.ts";

const base = "https://emuly.example";

/** True for an address that a route in app/ or the skill folder answers with 200. */
function exists(address: string) {
  const skill = /^\/\.well-known\/(?:skills|agent-skills)\/(.+)$/.exec(address)?.[1];
  if (skill === "index.json") return true;
  if (skill) return skill.startsWith(`${SKILL_NAME}/`) && skillFile(skill.slice(SKILL_NAME.length + 1), base) !== null;
  return existsSync(`app${address}/route.ts`);
}

test("each guessed address redirects once, for now, to an address that exists", () => {
  // Next.js matches sources without case, so compare them the same way.
  const sources = agentRedirects.map(({ source }) => source.toLowerCase());
  assert.equal(new Set(sources).size, sources.length);
  for (const { source, destination, permanent } of agentRedirects) {
    assert.equal(permanent, false, source);
    assert.ok(exists(destination), `${source} leads to ${destination}`);
    assert.ok(!exists(source), `${source} works without a redirect`);
    assert.ok(!sources.includes(destination.toLowerCase()), `${source} needs two redirects`);
  }
});

test("a wrong address in a skills folder lists addresses that exist", () => {
  for (const registry of ["skills", "agent-skills"]) {
    const links = skillNotFound(`${base}/`, registry).match(/https:\S+/g) ?? [];
    assert.equal(links.length, 3);
    for (const link of links) assert.ok(exists(link.slice(base.length)), link);
    assert.ok(links[0].includes(`/${registry}/`) && links[1].includes(`/${registry}/`));
  }
});

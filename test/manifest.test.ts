// Offline: the manifest is consistent with itself, with the ABIs, and with every guide.
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";
import { getAddress } from "viem";
import { buildEvents } from "../scripts/build-events.ts";

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const deployment = JSON.parse(read("deployment.json"));
const events = JSON.parse(read("events.json")) as { contract: string; emitter: string | null; event: string; topic0: string }[];

const addresses = (o: unknown): string[] =>
  typeof o === "string" ? (/^0x[0-9a-fA-F]{40}$/.test(o) ? [o] : []) : o && typeof o === "object" ? Object.values(o).flatMap(addresses) : [];

test("events.json is generated from the current ABIs", () => {
  assert.equal(read("events.json"), buildEvents(), "run npm run events");
});

test("topics of the core events, as indexers and the mopsy.family app know them", () => {
  const topic = (c: string, e: string) => events.find((x) => x.contract === c && x.event === e)?.topic0;
  assert.equal(topic("FairLaunchFactory", "Launched"), "0x993dfa6bd8fd740bc503cca5803f79921c73612b55234898e77598617cdd8bc0");
  assert.equal(topic("BondingCurve", "Trade"), "0x2c76e7a47fd53e2854856ac3f0a5f3ee40d15cfaa82266357ea9779c486ab9c3");
  assert.equal(topic("BondingCurve", "Graduated"), "0xcb64f2436060c9575db20c5dcf9cdc11657017ee5b0301949f531b3dd7da6b19");
  assert.equal(topic("FairLaunchHook", "PoolRegistered"), "0xfadf264ce9dd882e008af45dba125bc7659bd49b88da6b0a80ffc2f40e8b1d7f");
  assert.equal(topic("LaunchToken", "Transfer"), "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef");
});

test("every address is checksummed, and every ABI file exists", () => {
  for (const a of addresses(deployment)) assert.equal(a, getAddress(a));
  for (const c of Object.values<{ abi: string }>({ ...deployment.contracts, ...deployment.v3.contracts })) assert.ok(Array.isArray(JSON.parse(read(c.abi))));
});

test("every address in the guides and README is one the manifest knows", () => {
  const known = new Set(addresses(deployment).map((a) => a.toLowerCase()));
  const docs = ["README.md", ...readdirSync(new URL("../guides", import.meta.url)).map((f) => `guides/${f}`)];
  for (const doc of docs)
    for (const [a] of read(doc).matchAll(/0x[0-9a-fA-F]{40}(?![0-9a-fA-F])/g)) assert.ok(known.has(a.toLowerCase()), `${doc}: unknown address ${a}`);
});

test("every topic0 in the guides matches events.json", () => {
  const topics = new Map(events.map((e) => [e.event, e.topic0]));
  let checked = 0;
  for (const f of readdirSync(new URL("../guides", import.meta.url)))
    for (const [, name, topic] of read(`guides/${f}`).matchAll(/`(\w+)\([^`]*\)`[^|]*\|[^|]*`(0x[0-9a-f]{64})`/g))
      if (topics.has(name)) (assert.equal(topic, topics.get(name), `guides/${f}: ${name}`), checked++);
  assert.ok(checked >= 10, `only ${checked} topics found in the guides`);
});

test("V3 is not deployed: no address, every contract marked so", () => {
  assert.equal(deployment.v3.status, "not deployed");
  for (const [name, c] of Object.entries<{ address: unknown; status: string }>(deployment.v3.contracts)) {
    assert.equal(c.address, null, name);
    assert.equal(c.status, "not deployed", name);
  }
  assert.equal(deployment.v3.pool.hooks, null);
  // the hook is V2's code, so it shares V2's ABI file
  assert.equal(deployment.v3.contracts.FairLaunchHookV3.abi, deployment.contracts.FairLaunchHook.abi);
  assert.equal(deployment.v3.quote.address, "0xaFe6A9a6a55Bc0E8712d77414892422cB16DAC0F");
  assert.equal(deployment.v3.treasury, deployment.roles.guardian);
  assert.equal(deployment.v3.shared.TokenLocker, deployment.contracts.TokenLocker.address);
  assert.equal(deployment.v3.shared.ProtocolFeeVault, deployment.contracts.ProtocolFeeVault.address);
});

test("V3 events share V2's topics, so indexers must filter by emitter", () => {
  const v3 = events.filter((e) => e.contract in deployment.v3.contracts);
  assert.ok(v3.length > 0);
  for (const e of v3) {
    assert.equal(e.emitter, null, `${e.contract}.${e.event}`);
    const v2 = events.find((x) => x.contract === e.contract.replace(/V3$/, "") && x.event === e.event);
    assert.equal(e.topic0, v2?.topic0, `${e.contract}.${e.event}`);
  }
  const factoryV3 = v3.filter((e) => e.contract === "FairLaunchFactoryV3").map((e) => e.event);
  assert.deepEqual(factoryV3, ["BondingGraduated", "InitialBuy", "Launched"]);
});

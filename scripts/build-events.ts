// Every event of every MOPSY ABI, with its signature, topic0 and fields, as events.json holds them.
import { readFileSync } from "node:fs";
import { toEventSelector, toEventSignature, type AbiEvent } from "viem";

export function buildEvents() {
  const deployment = JSON.parse(readFileSync(new URL("../deployment.json", import.meta.url), "utf8"));
  const out: Record<string, unknown>[] = [];
  // V3 is not deployed: its contracts carry address null, so their events have emitter null.
  const contracts = { ...deployment.contracts, ...deployment.v3.contracts };
  for (const [contract, c] of Object.entries<{ address: string | null; abi: string }>(contracts)) {
    const abi = JSON.parse(readFileSync(new URL(`../${c.abi}`, import.meta.url), "utf8")) as AbiEvent[];
    for (const e of abi.filter((x) => x.type === "event").sort((a, b) => a.name.localeCompare(b.name)))
      out.push({
        contract,
        emitter: c.address,
        event: e.name,
        signature: toEventSignature(e),
        topic0: toEventSelector(e),
        fields: e.inputs.map((i) => `${i.type}${i.indexed ? " indexed" : ""} ${i.name}`),
      });
  }
  return `${JSON.stringify(out, null, 2)}\n`;
}


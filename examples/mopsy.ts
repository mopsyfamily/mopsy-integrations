// Shared setup for the examples: a viem client for Elysium, and this repository's ABIs and addresses.
import { readFileSync } from "node:fs";
import { createPublicClient, http, type Abi, type Address } from "viem";

const json = (path: string) => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), "utf8"));
export const deployment = json("deployment.json");
const contract = (name: string) => ({ address: deployment.contracts[name].address as Address, abi: json(deployment.contracts[name].abi) as Abi });

export const factory = contract("FairLaunchFactory");
export const curve = contract("BondingCurve");
export const launchTokenAbi = json("abis/LaunchToken.json") as Abi;
export const WHYPE = deployment.external.WHYPE as Address;
export const client = createPublicClient({ transport: http(process.env.ELYSIUM_RPC_URL ?? deployment.chain.rpc, { retryCount: 5 }) });

export function tokenArg(fallback: Address = deployment.testLaunches.QAD): Address {
  const a = process.argv.find((x) => /^0x[0-9a-fA-F]{40}$/.test(x));
  return (a ?? fallback) as Address;
}

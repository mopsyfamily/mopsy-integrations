// Read-only, against Elysium mainnet: the manifest describes the contracts that are actually deployed.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { createPublicClient, getAddress, http, keccak256, type Abi, type AbiFunction, type Address } from "viem";

const read = (p: string) => JSON.parse(readFileSync(new URL(`../${p}`, import.meta.url), "utf8"));
const deployment = read("deployment.json");
const client = createPublicClient({ transport: http(process.env.ELYSIUM_RPC_URL ?? deployment.chain.rpc, { retryCount: 5 }) });
const deployed = Object.entries<{ address: Address | null; abi: string; deployBlock?: number; codehash?: string }>(deployment.contracts).filter(([, c]) => c.address);

test("chain id", async () => assert.equal(await client.getChainId(), deployment.chain.chainId));

test("every contract has code, created in its deploy block, with the recorded code hash", async () => {
  for (const [name, c] of deployed) {
    const code = await client.getCode({ address: c.address! });
    assert.ok(code && code.length > 2, `${name} has code`);
    assert.equal(await client.getCode({ address: c.address!, blockNumber: BigInt(c.deployBlock! - 1) }), undefined, `${name} did not exist before block ${c.deployBlock}`);
    assert.ok((await client.getCode({ address: c.address!, blockNumber: BigInt(c.deployBlock!) }))!.length > 2, `${name} exists at block ${c.deployBlock}`);
    if (c.codehash) assert.equal(keccak256(code!), c.codehash, `${name} code hash`);
  }
  for (const [name, a] of Object.entries<Address>(deployment.external)) assert.ok(((await client.getCode({ address: a })) ?? "0x").length > 2, `${name} has code`);
});

test("the factory is wired to the manifest's contracts", async () => {
  const f = { address: deployment.contracts.FairLaunchFactory.address as Address, abi: read("abis/FairLaunchFactory.json") as Abi };
  const expect: Record<string, string> = {
    hook: deployment.contracts.FairLaunchHook.address,
    bonding: deployment.contracts.BondingCurve.address,
    locker: deployment.contracts.ProtocolLPLocker.address,
    vault: deployment.contracts.VestingVault.address,
    socialVault: deployment.contracts.SocialFeeVault.address,
    poolManager: deployment.external.PoolManager,
    positionManager: deployment.external.PositionManager,
    permit2: deployment.external.Permit2,
    owner: deployment.roles.owner,
  };
  for (const [fn, want] of Object.entries(expect)) assert.equal(getAddress((await client.readContract({ ...f, functionName: fn })) as string), want, fn);
  assert.equal(await client.readContract({ ...f, functionName: "isQuoteAsset", args: [deployment.external.WHYPE] }), true);
});

test("every no-argument view function in each ABI answers at its address", async () => {
  let calls = 0;
  for (const [name, c] of deployed) {
    const abi = read(c.abi) as Abi;
    const views = abi.filter((x): x is AbiFunction => x.type === "function" && x.inputs.length === 0 && x.stateMutability === "view");
    for (const v of views) {
      await assert.doesNotReject(client.readContract({ address: c.address!, abi: [v], functionName: v.name }), `${name}.${v.name}()`);
      calls++;
    }
  }
  assert.ok(calls > 40);
});

test("the test launches are MOPSY launches", async () => {
  const f = { address: deployment.contracts.FairLaunchFactory.address as Address, abi: read("abis/FairLaunchFactory.json") as Abi };
  assert.equal(await client.readContract({ ...f, functionName: "launchIdOf", args: [deployment.testLaunches.TIDE] }), 1n);
  assert.equal(await client.readContract({ ...f, functionName: "launchIdOf", args: [deployment.testLaunches.QAD] }), 2n);
});

test("rewardToken() is WHYPE on a launch with holder rewards and zero without", async () => {
  const abi = read("abis/LaunchToken.json") as Abi;
  assert.equal(await client.readContract({ address: deployment.testLaunches.QAD, abi, functionName: "rewardToken" }), deployment.external.WHYPE); // rewardBps 5000
  assert.equal(await client.readContract({ address: deployment.testLaunches.TIDE, abi, functionName: "rewardToken" }), "0x0000000000000000000000000000000000000000"); // rewardBps 0
});

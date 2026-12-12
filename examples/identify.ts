// Is this token a MOPSY launch? If so: its mode, fees, fee destinations and where it trades.
//   node examples/identify.ts 0x896F6351482b63c566e252bddae846A49DAbC03C
import { client, curve, factory, tokenArg } from "./mopsy.ts";

type Launch = { creator: string; poolId: string; buyFeeBps: number; sellFeeBps: number; rewardBps: number; shareBps: number; feeRecipient: string; shareRecipient: string; shareKind: number; launchedAt: bigint; bonding: boolean };
type Sale = { curve: { t0: bigint; tGrad: bigint }; q: bigint; t: bigint; state: number };

const token = tokenArg();
const idPlusOne = (await client.readContract({ ...factory, functionName: "launchIdOf", args: [token] })) as bigint;
if (idPlusOne === 0n) console.log(`${token} is not a MOPSY launch`);
else await describe(idPlusOne - 1n);

async function describe(id: bigint) {
  const l = (await client.readContract({ ...factory, functionName: "getLaunch", args: [id] })) as Launch;
  console.log(`MOPSY launch #${id}, ${l.bonding ? "bonding curve" : "Direct"} launch at ${new Date(Number(l.launchedAt) * 1000).toISOString()}`);
  console.log(`  creator ${l.creator}, Uniswap v4 pool id ${l.poolId}`);
  console.log(`  trading fee ${l.buyFeeBps / 100}% buy / ${l.sellFeeBps / 100}% sell, plus the pool's 1% LP fee on pool swaps`);
  // The creator side (trading fee minus the protocol's 0.4%) goes to one destination at 100%, or two that sum to 100%.
  const shareTo = l.shareKind === 0 ? l.shareRecipient : `a ${l.shareKind === 1 ? "GitHub" : "X"} account (paid through SocialFeeVault)`;
  const parts = [
    l.rewardBps && `${l.rewardBps / 100}% to holder rewards`,
    l.shareBps && `${l.shareBps / 100}% to ${shareTo}`,
    l.rewardBps + l.shareBps < 10_000 && `${(10_000 - l.rewardBps - l.shareBps) / 100}% to the creator wallet ${l.feeRecipient}`,
  ].filter(Boolean);
  console.log(`  creator side of the fee: ${parts.join(", ")}`);

  if (l.bonding) {
    const s = (await client.readContract({ ...curve, functionName: "saleOf", args: [token] })) as Sale;
    const progress = Number(s.curve.t0 - s.t) / Number(s.curve.t0 - s.curve.tGrad);
    const state = { 1: "trading on the curve", 2: "graduation pending", 3: "graduated: trades in its pool" }[s.state];
    console.log(`  ${state}; bonding progress ${(progress * 100).toFixed(2)}%; curve price ${(Number(s.q) / Number(s.t)).toExponential(4)} WHYPE per token`);
  } else {
    console.log("  trades in its Uniswap v4 pool from the first block");
  }
}

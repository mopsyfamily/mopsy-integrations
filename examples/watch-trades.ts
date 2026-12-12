// Prints every MOPSY trade: curve trades from the BondingCurve, pool trades as PoolManager Swap events on MOPSY pools.
// Pass --follow to keep watching new blocks.
//   node examples/watch-trades.ts --follow
import { formatEther, parseAbiItem, type Hex } from "viem";
import { client, curve, deployment, factory } from "./mopsy.ts";

const launched = parseAbiItem("event Launched(uint256 indexed id, address indexed token, address indexed creator, address quote, bytes32 poolId, uint256 positionId, uint256 totalSupply, uint256 liquidityTokens, int24 startTick, bool pureFair)");
const trade = parseAbiItem("event Trade(address indexed token, address indexed trader, bool isBuy, uint256 quote, uint256 tokens, uint256 fee, uint256 q, uint256 t)");
const swap = parseAbiItem("event Swap(bytes32 indexed id, address indexed sender, int128 amount0, int128 amount1, uint160 sqrtPriceX96, uint128 liquidity, int24 tick, uint24 fee)");

const pools = new Map<Hex, { token: string; tokenIs0: boolean }>();
const STEP = 50_000n;

async function scan(from: bigint, to: bigint) {
  for (let a = from; a <= to; a += STEP) {
    const b = a + STEP - 1n < to ? a + STEP - 1n : to;
    for (const l of await client.getLogs({ address: factory.address, event: launched, fromBlock: a, toBlock: b, strict: true }))
      pools.set(l.args.poolId, { token: l.args.token, tokenIs0: l.args.token.toLowerCase() < l.args.quote.toLowerCase() });
    const curveTrades = await client.getLogs({ address: curve.address, event: trade, fromBlock: a, toBlock: b, strict: true });
    const poolSwaps = pools.size ? await client.getLogs({ address: deployment.external.PoolManager, event: swap, args: { id: [...pools.keys()] }, fromBlock: a, toBlock: b, strict: true }) : [];
    for (const t of curveTrades)
      console.log(`${t.blockNumber} curve ${t.args.isBuy ? "buy " : "sell"} ${formatEther(t.args.tokens)} of ${t.args.token} for ${formatEther(t.args.quote)} WHYPE (fee ${formatEther(t.args.fee)}) by ${t.args.trader}`);
    for (const s of poolSwaps) {
      const p = pools.get(s.args.id)!;
      const [tokenDelta, quoteDelta] = p.tokenIs0 ? [s.args.amount0, s.args.amount1] : [s.args.amount1, s.args.amount0];
      const abs = (v: bigint) => (v < 0n ? -v : v);
      // Deltas are from the swapper's side: paying WHYPE in (negative) is a buy.
      console.log(`${s.blockNumber} pool  ${quoteDelta < 0n ? "buy " : "sell"} ${formatEther(abs(tokenDelta))} of ${p.token} for ${formatEther(abs(quoteDelta))} WHYPE in ${s.transactionHash}`);
    }
  }
}

let next = BigInt(deployment.firstLaunchBlock);
let head = await client.getBlockNumber();
await scan(next, head);
next = head + 1n;
while (process.argv.includes("--follow")) {
  await new Promise((r) => setTimeout(r, 4000));
  head = await client.getBlockNumber();
  if (head >= next) (await scan(next, head), (next = head + 1n));
}

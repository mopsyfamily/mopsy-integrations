// Quotes a buy of a MOPSY token for 0.1 WHYPE, on its bonding curve or in its Uniswap v4 pool. Sends nothing.
//   node examples/quote.ts 0x896F6351482b63c566e252bddae846A49DAbC03C
import { formatEther, parseAbi, parseEther, type Address } from "viem";
import { WHYPE, client, curve, deployment, factory, tokenArg } from "./mopsy.ts";

const quoterAbi = parseAbi([
  "struct PoolKey { address currency0; address currency1; uint24 fee; int24 tickSpacing; address hooks; }",
  "struct QuoteExactSingleParams { PoolKey poolKey; bool zeroForOne; uint128 exactAmount; bytes hookData; }",
  "function quoteExactInputSingle(QuoteExactSingleParams params) returns (uint256 amountOut, uint256 gasEstimate)",
]);

const token = tokenArg();
const amountIn = parseEther("0.1");
const id = ((await client.readContract({ ...factory, functionName: "launchIdOf", args: [token] })) as bigint) - 1n;
if (id < 0n) throw new Error(`${token} is not a MOPSY launch`);
const { bonding } = (await client.readContract({ ...factory, functionName: "getLaunch", args: [id] })) as { bonding: boolean };
const onCurve = bonding && ((await client.readContract({ ...curve, functionName: "saleOf", args: [token] })) as { state: number }).state !== 3;

if (onCurve) {
  // The curve's quote includes its trading fee. Buy with BondingCurve.buy(token, amountIn, minOut, deadline).
  const out = (await client.readContract({ ...curve, functionName: "quoteBuy", args: [token, amountIn] })) as readonly [bigint, ...unknown[]];
  console.log(`curve: 0.1 WHYPE buys ${formatEther(out[0])} tokens`);
} else {
  // Every MOPSY pool: WHYPE quote, 1% LP fee, tick spacing 200, the MOPSY hook. The hook's trading fee is included.
  const [currency0, currency1] = (token.toLowerCase() < WHYPE.toLowerCase() ? [token, WHYPE] : [WHYPE, token]) as [Address, Address];
  const poolKey = { currency0, currency1, fee: deployment.pool.lpFeePips, tickSpacing: deployment.pool.tickSpacing, hooks: deployment.pool.hooks };
  const { result } = await client.simulateContract({
    address: deployment.external.V4Quoter,
    abi: quoterAbi,
    functionName: "quoteExactInputSingle",
    args: [{ poolKey, zeroForOne: currency0 === WHYPE, exactAmount: amountIn, hookData: "0x" }],
  });
  console.log(`pool: 0.1 WHYPE buys ${formatEther(result[0])} tokens (Universal Router ${deployment.external.UniversalRouter})`);
}

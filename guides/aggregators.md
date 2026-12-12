# DEX aggregators and routers

MOPSY tokens trade in two places. Before graduation, a bonding launch trades only on the MOPSY bonding curve. A
graduated launch, and every Direct launch, trades in a Uniswap v4 pool with the MOPSY hook. This guide covers what a
router needs for each.

## Which venue a token is on

1. `FairLaunchFactory.launchIdOf(token)` returns 0 for a token that isn't a MOPSY launch, otherwise its id + 1.
2. `getLaunch(id).bonding` is false for a Direct launch: it trades in its pool only.
3. For a bonding launch, `BondingCurve.saleOf(token).state` is 1 (curve), 2 (graduation pending, no trading) or 3
   (graduated: pool only).

A token is never on both at once. A bonding launch's pool key is registered with the hook at launch, but the pool
is initialized and funded only at graduation, in the same transaction that closes the curve.

## The v4 pool

Every MOPSY pool has the same key:

| Field | Value |
|---|---|
| `currency0`, `currency1` | The token and WHYPE `0xbA876237B0F021A6c6D852d6c26E107997cC5E81`, sorted by address |
| `fee` | `10000` (1% LP fee) |
| `tickSpacing` | `200` |
| `hooks` | `0x957ce558D0A73CfbbDF928f1f75EFA45b303a0Cc` |

The pool id is `keccak256(abi.encode(poolKey))`. It is also in `Launched.poolId` and in the hook's `PoolRegistered`
event, which carries the fee configuration. New pools appear only through the factory, so following `Launched` (or
`PoolRegistered`) finds them all.

### The hook's trading fee

On top of the 1% LP fee, the hook charges the launch's trading fee: 1%, 2%, 3% or 5%, set per side at launch. It is
always charged in WHYPE: taken from the WHYPE going in on a buy, and from the WHYPE coming out on a sell. It uses v4's
return deltas (`beforeSwapReturnDelta` and `afterSwapReturnDelta`), so the amounts the PoolManager settles already
include it.

- **Quote with the hook.** Uniswap's V4Quoter `0x379F556c5a748BD7Cc9baF0F7A344094Ac1814f5` simulates the hook too, and
  its result already includes both fees. A local constant-product or concentrated-liquidity model that leaves out the
  hook will overquote by the trading fee.
- **Any sender may swap.** The hook doesn't restrict the caller, the router or multi-hop paths.
- **Fill exactly, or not at all.** When the WHYPE amount is the specified side (exact-in buys, exact-out sells), the
  hook takes its fee from it first, so the pool must swap exactly the rest. A `sqrtPriceLimitX96` that stops the swap
  partway makes the hook revert with `PartialFill()`. Use the limit of the swap direction (`MIN_SQRT_PRICE + 1` or
  `MAX_SQRT_PRICE - 1`) and enforce slippage with minimum-out or maximum-in.

### Liquidity

Each pool's MOPSY liquidity is one position, locked in `ProtocolLPLocker` forever. A Direct launch opens it
single-sided: the whole supply in tokens at the launch's starting price, and no WHYPE. Its WHYPE side is then exactly
what buyers have put in, so a sell larger than that reverts. A graduated launch opens it with the curve's tokens and
the WHYPE the curve raised. Expect thin depth on new tokens. Anyone can add their own liquidity
to a MOPSY pool; the hook doesn't prevent it.

## The bonding curve

The curve at `0x82Dfaf0230C7519cC3E956A77B1E43a252F35Af6` isn't an AMM pool. Route to it as its own venue:

| | Call |
|---|---|
| Quote a buy | `quoteBuy(token, quoteIn)`, a view |
| Quote a sell | `quoteSell(token, tokensIn)`, a view |
| Buy | `buy(token, amountIn, minOut, deadline)`: native HYPE as `msg.value` (`amountIn` 0 or equal to it), or WHYPE through `amountIn` with no value, after approving the curve |
| Sell | `sell(token, tokensIn, minOut, deadline, unwrap)`, after approving the curve for the token. `unwrap` pays native HYPE |

Quotes include the trading fee. The curve charges no LP fee. A buy that reaches graduation gets exactly the tokens
left, is refunded the unspent input in the same transaction, and graduates the token. It needs at least 1,500,000 gas
left at that point or it reverts with `GraduationGas()`: estimate gas on the real transaction, don't cap it low.

## Token behaviour

Launch tokens are plain fixed-supply ERC-20s, 18 decimals. They have no transfer tax, no mint, no blacklist and no
pause. Holder rewards accrue in WHYPE. Nothing is paid on transfer: holders claim with `claimRewards()` on the
token, or anyone can push them with `payout(holders, minAmount)`. Pool reserves, the locker and the vault are excluded
from rewards.

## Test launches

TIDE `0x896F6351482b63c566e252bddae846A49DAbC03C` and QAD `0x9e4a395653EA274B83A8b438Cc0aa222B0aC55F7` are internal
test launches. mopsy.family hides them; don't promote them in token lists.

## See also

- [`examples/quote.ts`](../examples/quote.ts): curve and V4Quoter quotes.
- [mopsy-sdk](https://github.com/mopsyfamily/mopsy-sdk): `quoteBuy`, `quoteSell` and Universal Router calldata,
  tested against mainnet.

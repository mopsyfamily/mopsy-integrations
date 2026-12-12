# Trading bots

How to find MOPSY launches as they happen and trade them safely, on the bonding curve or in the pool. Nothing here
needs an API key or an off-chain service. Everything is on chain.

## Find new launches

Every launch, in both modes, emits one `Launched` event from the factory `0xfB8DE533F6cc442803ff9C37187fc03cB15e07FF`:

```
Launched(uint256 indexed id, address indexed token, address indexed creator, address quote, bytes32 poolId,
         uint256 positionId, uint256 totalSupply, uint256 liquidityTokens, int24 startTick, bool pureFair)
topic0 0x993dfa6bd8fd740bc503cca5803f79921c73612b55234898e77598617cdd8bc0
```

`pureFair` is true for a Direct launch, which is tradable in its pool from the same block. A bonding launch is
tradable on the curve from the same block. If the creator bought at launch, `InitialBuy` follows in the same
transaction with the amount and any lock.

Before trading, read `getLaunch(id)`. It holds the buy and sell fee tiers, where the fees go, and the creator's
locked tokens (`lockedTokens`, `lockUntil`). The launch's links and image are in its transaction's calldata. See
[`examples/metadata.ts`](../examples/metadata.ts), and treat them as untrusted: anyone can write anything into their
own launch.

## Trade on the curve

```
BondingCurve 0x82Dfaf0230C7519cC3E956A77B1E43a252F35Af6
buy(address token, uint256 amountIn, uint256 minOut, uint256 deadline) payable
sell(address token, uint256 tokensIn, uint256 minOut, uint256 deadline, bool unwrap)
quoteBuy(address token, uint256 quoteIn)   view
quoteSell(address token, uint256 tokensIn) view
```

- **Pay** in native HYPE (`msg.value`, with `amountIn` 0 or equal to it), or in WHYPE (`amountIn`, no value, approve
  the curve first). Selling needs an approval of the curve for the token. `unwrap = true` pays out native HYPE.
- **Set `minOut` from a fresh quote**, and a short `deadline`. Both are checked on chain.
- **Graduation.** The buy that takes the curve's last tokens is refunded whatever it didn't spend, and graduates the
  token in the same transaction. It needs 1,500,000 gas left at that point, or it reverts with `GraduationGas()`.
  Use the node's gas estimate for the real transaction. If graduation fails anyway, the buy still stands, trading
  pauses, `GraduationPending` is emitted, and anyone can finish it with `graduate(token)`.
- **Progress** is `(t0 - t) / (t0 - tGrad)` from `saleOf(token)`, or from `t` in each `Trade` event. Graduation
  happens when about 80.3% of the supply has been sold on the curve.

## Trade in the pool

Direct launches and graduated launches trade in a Uniswap v4 pool. Use Universal Router 2.2.0
`0x1B341FDD55d56F8E08409A2C25DDFad93Eb03C1a` with Permit2 `0x000000000022D473030F116dDEE9F6B43aC78BA3`, as for any v4
pool. The pool key is the token and WHYPE (sorted), fee `10000`, tick spacing `200`, hooks
`0x957ce558D0A73CfbbDF928f1f75EFA45b303a0Cc`.

- **Two fees apply:** the launch's trading fee (in WHYPE, taken by the hook) and the 1% LP fee. Quote with V4Quoter
  `0x379F556c5a748BD7Cc9baF0F7A344094Ac1814f5`, which includes both.
- **Don't set a partial price limit.** For exact-in buys and exact-out sells, a `sqrtPriceLimitX96` that stops the
  swap partway reverts it with `PartialFill()`. Use minimum-out for slippage instead.
- **Selling early is limited by real buys.** A Direct launch's pool holds only the WHYPE buyers have put in. A sell
  larger than that reverts.

## Fees you pay

| Route | Trading fee | LP fee |
|---|---|---|
| Curve | The launch's tier: 1%, 2%, 3% or 5%, per side | None |
| Pool | The launch's tier | 1% |

The token itself has no transfer tax. Of the trading fee, 0.4% of the trade goes to the protocol. The rest goes to
the destinations fixed at launch: holder rewards, the creator wallet, or one recipient.

## Check before you send

Simulate every transaction with `eth_call` against the latest block before sending it. The contracts revert on stale
deadlines, too-small outputs, partial fills and paused graduations. A simulation catches these for free.

## See also

- [mopsy-sdk](https://github.com/mopsyfamily/mopsy-sdk): quotes and transaction builders for both venues. Its tests
  run them against mainnet and an Anvil fork.
- [`examples/watch-trades.ts`](../examples/watch-trades.ts): every curve trade and pool swap, with `--follow` to keep
  watching.

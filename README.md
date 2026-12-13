<p align="center">
  <a href="https://mopsy.family"><img src="assets/banner.png" width="100%" alt="MOPSY Integrations: ABIs, addresses, events and guides for MOPSY V2 on Elysium"></a>
</p>

<p align="center">
  <a href="https://mopsy.family"><b>mopsy.family</b></a>
  &nbsp;·&nbsp;
  <a href="https://github.com/mopsyfamily/mopsy-docs">Docs</a>
  &nbsp;·&nbsp;
  <a href="https://github.com/mopsyfamily/mopsy-sdk">SDK</a>
  &nbsp;·&nbsp;
  <a href="https://x.com/mopsyfamily">X</a>
  &nbsp;·&nbsp;
  <a href="https://t.me/mopsyfamily">Telegram</a>
</p>

<p align="center">
  <a href="https://github.com/mopsyfamily/mopsy-integrations/actions/workflows/ci.yml"><img alt="CI" src="https://img.shields.io/github/actions/workflow/status/mopsyfamily/mopsy-integrations/ci.yml?branch=main&style=flat-square&label=CI&labelColor=111113&color=3b3f46"></a>
  <img alt="Elysium chain 99901" src="https://img.shields.io/badge/Elysium-chain%2099901-3b3f46?style=flat-square&labelColor=111113">
  <img alt="Contracts source-verified" src="https://img.shields.io/badge/contracts-source--verified-3b3f46?style=flat-square&labelColor=111113">
</p>

Everything a third party needs to integrate the MOPSY V2 launchpad on Elysium (chain 99901): the verified ABIs,
the deployed addresses, every event topic, guides for trackers, aggregators, bots and apps, and runnable examples.

CI checks this repository against mainnet on every push. Every address has code from its recorded deploy block on.
The factory and hook code hashes match the deployment record. The factory is wired to these addresses, and every
view function in each ABI answers at its address.

## Contents

| | |
|---|---|
| [`deployment.json`](deployment.json) | Chain, contract addresses and deploy blocks, Uniswap v4 and Permit2 addresses, pool constants, fee tiers, roles, test launches |
| [`abis/`](abis) | ABIs of the deployed contracts, identical to their source-verified code on the [Elysium explorer](https://elysium.kinetiq.xyz), and of the V3 contracts, which are not deployed yet |
| [`events.json`](events.json) | All 65 events, V3 included: emitter, signature, topic0 and fields. Generated from `abis/` by `npm run events` |
| [`guides/`](guides) | How to integrate, by audience |
| [`examples/`](examples) | Runnable TypeScript that reads mainnet and sends nothing |
| [`brand/`](brand) | The MOPSY mark and wordmark, SVG and PNG, for listing MOPSY in your product |

## Contracts

| Contract | Address | |
|---|---|---|
| FairLaunchFactory | [`0xfB8DE533F6cc442803ff9C37187fc03cB15e07FF`](https://elysium.kinetiq.xyz/address/0xfB8DE533F6cc442803ff9C37187fc03cB15e07FF) | Launch registry; both launch modes |
| BondingCurve | [`0x82Dfaf0230C7519cC3E956A77B1E43a252F35Af6`](https://elysium.kinetiq.xyz/address/0x82Dfaf0230C7519cC3E956A77B1E43a252F35Af6) | Curve trading until graduation |
| FairLaunchHook | [`0x957ce558D0A73CfbbDF928f1f75EFA45b303a0Cc`](https://elysium.kinetiq.xyz/address/0x957ce558D0A73CfbbDF928f1f75EFA45b303a0Cc) | Uniswap v4 hook: trading fees |
| ProtocolLPLocker | [`0x7f2a563Cfc263EFC5e8dF416F4782544E5445231`](https://elysium.kinetiq.xyz/address/0x7f2a563Cfc263EFC5e8dF416F4782544E5445231) | Holds every LP position, forever |
| VestingVault | [`0x8B13421b6312C43Ba018fddFc3f0e779CA5Fc751`](https://elysium.kinetiq.xyz/address/0x8B13421b6312C43Ba018fddFc3f0e779CA5Fc751) | Creator token locks |
| SocialFeeVault | [`0x501DF02868F7264c6f7Bd15c3BDBdd3ed64dB7F7`](https://elysium.kinetiq.xyz/address/0x501DF02868F7264c6f7Bd15c3BDBdd3ed64dB7F7) | Fees owed to GitHub accounts |
| ProtocolFeeVault | [`0x2c354090d175b35871d32545E629306D95240E7b`](https://elysium.kinetiq.xyz/address/0x2c354090d175b35871d32545E629306D95240E7b) | Forwards the protocol's fee share |
| LaunchToken | one per launch | Fixed-supply ERC-20 with holder rewards; addresses come from `Launched` events |
| TokenLocker | [`0x4189914ddb43e4C8377742aBF400ff7F2818C321`](https://elysium.kinetiq.xyz/address/0x4189914ddb43e4C8377742aBF400ff7F2818C321) | Standalone locks and vesting for any ERC-20, from block 23,535,503 |
| TokenLock | one per lock | EIP-1167 clone of [`0xBfCF095aad821AFdD390a245e1da07a6E034211C`](https://elysium.kinetiq.xyz/address/0xBfCF095aad821AFdD390a245e1da07a6E034211C) holding one lock; addresses come from `LockCreated` events |

Launches are quoted in WHYPE `0xbA876237B0F021A6c6D852d6c26E107997cC5E81`. Start indexing at block 18,384,255;
the first launch is in block 19,216,147.

**V3 (TOKEN/MOPSY pairs) is not deployed yet.** Its ABIs, event topics and constants are in `abis/`, `events.json`
and the `v3` section of `deployment.json`, with every address `null`. See [MOPSY pairs](guides/mopsy-pairs.md).

## Guides

| Guide | For |
|---|---|
| [GMGN and token trackers](guides/gmgn.md) | Identifying launches, bonding progress, graduation, fee display, metadata, branding |
| [Aggregators and routers](guides/aggregators.md) | The two venues, the v4 pool key, the hook's fee, fill rules, liquidity |
| [Trading bots](guides/trading-bots.md) | New-launch detection, curve and pool trading, graduation edge cases |
| [Wallets and apps](guides/apps.md) | Token pages, token locks, holder rewards, social fee claims |
| [MOPSY pairs (V3, not deployed yet)](guides/mopsy-pairs.md) | TOKEN/MOPSY launches: detection, MOPSY amounts, curve and pool trading, routes from HYPE and their fees, risks |

## Examples

```sh
npm ci
node examples/identify.ts 0x896F6351482b63c566e252bddae846A49DAbC03C   # launch mode, fee split, bonding progress
node examples/quote.ts 0x9e4a395653EA274B83A8b438Cc0aa222B0aC55F7      # a buy quote on the curve or in the pool
node examples/metadata.ts 0x9e4a395653EA274B83A8b438Cc0aa222B0aC55F7   # links and image from the launch transaction
node examples/watch-trades.ts --follow                                  # every curve trade and pool swap
```

They use viem and the files in this repository only. Node 22.18 or newer runs them directly. For a typed library,
use [mopsy-sdk](https://github.com/mopsyfamily/mopsy-sdk).

The two existing launches, TIDE and QAD, are internal tests. mopsy.family hides them from discovery; please don't
feature them either.

## Tests

```sh
npm test            # offline: events.json matches the ABIs, addresses are checksummed, guides use known addresses and topics
npm run test:live   # read-only against mainnet: code, deploy blocks, code hashes, factory wiring, every view function
```

## MOPSY repositories

| Repository | |
|---|---|
| [mopsy-fairlaunch](https://github.com/mopsyfamily/mopsy-fairlaunch) | Contracts, the mopsy.family app, keeper |
| [mopsy-sdk](https://github.com/mopsyfamily/mopsy-sdk) | TypeScript SDK |
| [mopsy-indexer](https://github.com/mopsyfamily/mopsy-indexer) | Event indexer with SQLite and a small HTTP API |
| **mopsy-integrations** | This repository |
| [mopsy-docs](https://github.com/mopsyfamily/mopsy-docs) | Documentation for creators, traders and developers |

## License

No license has been chosen yet, so all rights are reserved for now. The ABIs describe contracts whose sources, with
their own license headers, are verified on the Elysium explorer.

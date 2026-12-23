# Wolf’s Gambit interoperability review

The review page is `/review/wolfs-gambit/` on the existing Vercel PR preview. For standalone play, open `/review/wolfs-gambit/game.html`. The recovered encounter uses chess and darts from the [archived London side quest](https://loptr-lab.github.io/pay-it-forward/tour-resilience/london/). Its completion tests transport. Story canon, competitive game rules and published player records remain governed by their owning projects.

## Sources

| Source | Pinned version | License |
| --- | --- | --- |
| [Game Host Kit](https://tangled.org/colorado.atprotocol.space/game-host-kit/commit/9c59c1c8ec41f457cef42952575377dcbb7bf37e) | 1.0.0, protocol v1, commit `9c59c1c8ec41f457cef42952575377dcbb7bf37e` | MIT, original copyright and license in [vendor/LICENSE](../review/wolfs-gambit/vendor/LICENSE) |
| [DASL Web Tiles](https://tangled.org/robin.berjon.com/dasl-tiles/commit/a0a70260b1003a9a86ed9ca7ae273905e8a2e359) | Commit `a0a70260b1003a9a86ed9ca7ae273905e8a2e359`. Lexicon 4.1.0, writer and CAR reader 2.0.3, loader 5.1.0, loopback-only test server 4.4.0 | Apache-2.0, [upstream LICENSE](https://tangled.org/robin.berjon.com/dasl-tiles/blob/a0a70260b1003a9a86ed9ca7ae273905e8a2e359/LICENSE) |

The supplied Wolf’s Gambit ZIP had SHA-256 `96975c40d5847563fe47a100107c1e1138665bcdedcab5b5d6ae9e97473dcfea`. The two pinned upstream ZIP downloads match the supplied archives byte for byte. CI checks those archive digests and compares the vendored Game Host Kit modules and license to the original files. The DASL build uses the supplied upstream lockfile and only the workspaces needed to write, read and exercise the browser loader. The local loading server is used only in automated verification. The CAR is generated in temporary verification storage. Vercel serves the static fixture with a trusted same-origin iframe and the existing shared CSS.

## iPad Safari acceptance

1. Open the review page. As Guest, tap **Darts**, complete the encounter, and restart. Check that the result is announced with VoiceOver and that guest play is available immediately.
2. Select **Alice (test)**. Listen for the Tavern Scout status. Complete an encounter and request a save. Check the dialog title, account and purpose, decline, and check that focus returns to the game.
3. Enable **Simulate the next save failing**. Request and approve a save. Check that the failure is announced and you can retry. Approve the retry, then request it again to check duplicate rejection. Switch to **Bob (test)** and check the character status updates.
4. Open **Play standalone**. Play with touch, then with a keyboard if available. Try portrait, landscape and Safari Page Zoom. Check visible focus, readable text, and controls that stay in view.

## DUET and Veiled Dominion

The host can relay an optional identity, display a character fixture and ask the player before accepting a collection-limited completion. [DUET #24](https://github.com/Loptr-Lab/duet-solo-hackathon/issues/24) still owns its account-service reconciliation and merge-safe `actor.rpg.stats` write-back. This fixture exercises a synthetic create-only collection. It provides no evidence for preserving existing stats fields during a real PDS update. Veiled Dominion could reuse the optional host interface for standalone side quests, tactical puzzles and portable character previews using its own rules, canon and reviewed data definitions.

Automated Chromium checks cover accessible markup, focus, keyboard interaction, touch emulation and responsive layout. Physical Safari, actual VoiceOver speech, real PDS consent/write-back and third-party host acceptance remain pending. The browser containment checks cover the specific DOM and request restrictions asserted in the test.

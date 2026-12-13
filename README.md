# 🟣 Violet's Revenge: Asymmetrical Horror Externship Project

## Repository instructions and contribution entry

Start with [AGENTS.md](AGENTS.md), explicitly read the
[shared ecosystem instructions](https://github.com/ibloud/ibloud.github.io/blob/main/docs/ECOSYSTEM_INSTRUCTIONS.md), then follow local sources and existing issues/PRs. A link does not load instructions automatically. Local canon, privacy, security, licensing and release gates remain authoritative.

## Loptr Lab mission and participation

Loptr Lab is a pre-seed, people-over-profit, accessibility-first venture working toward a self-sustaining model within a capitalist economy. Money sustains the work; meaningful change for people is its purpose. We accept funding only on terms that keep people and accessibility first. Our long-term vision includes universal basic income. We aim to bring change to life and leave a transparent record of what we tried, what worked, and what failed so others can carry it forward. This mission governs our projects, funding decisions, and partnerships; it is not a temporary marketing position.

Current open review and contribution opportunities are voluntary and unpaid. Before work begins, agree in writing on scope, time, what will be public, credit preferences, and an exit path. You can stop at any point. Participation does not promise employment, ownership, revenue share, academic credit, or future pay. Any paid commission or other formal arrangement requires a separate signed agreement before work begins. External assistance or benefits belong to the participant and are not compensation from Loptr Lab.

Financial support is optional and sustains infrastructure, maintenance, accessibility work, and documented development. Paying does not buy contributor status, canon authority, approvals, ownership, or employment. Participation and accessibility are not sponsorship rewards. Project-specific licenses and existing signed agreements continue to apply.

[Full mission and participation terms](https://github.com/ibloud/ibloud.github.io/blob/main/MISSION.md).


**Tagline:** *An original 1v4 asymmetrical horror concept grounded in gothic forensics and built through supervised emerging-talent contributions.*

> **Are you a laid-off game developer looking for a structured portfolio project?**  
> **Are you a university student needing a documented externship/practicum for graduation?**  
> *Join our open-source development team and help us build a meaningful horror franchise from prototype to publication.*

---

## Community coordination — Roomy

Loptr Lab uses [Roomy](https://roomy.space/did:plc:f62tthd7cmjpfvtlet2crpsq) for coordination. Earn the game invitation by winning [the browser prototype](https://ibloud.github.io/violets-revenge/). Dominique may also invite approved collaborators or guests directly. Discord development and bridging are discontinued by project-lead decision on October 4, 2026. GitHub remains the durable record for issues, code, review, and decisions. Community membership does not grant playtester approval or contributor authority.

See [the transition and bot reuse plan](docs/ROOMY-TRANSITION.md). Legacy Discord source is retained for reference; both identified Railway Discord services have zero running replicas.

## 📖 The Lore

Play as Violet—a brilliant forensics examiner in London whose life is shattered by a brutal attack that costs her everything, including her unborn child. Driven by a dark ritual on Hallows Eve, Violet returns as an unstoppable supernatural force, wielding forensic science as her weapon.

In *Violet's Revenge*, you don't play as innocent survivors escaping a random monster. **You play as the Guilty.** Masked culprits are dragged into a purgatory dimension where they must process crime scenes and confront the evidence of what they did, while Violet hunts them through blood-soaked halls and moonlit ruins.

### The inherited story

The present game is connected to an earlier original story about Lady Violet and
Sebastian. That development lineage is documented without automatically making
every ancestral detail current game canon. Start with
[`docs/LADY_VIOLET_LINEAGE.md`](docs/LADY_VIOLET_LINEAGE.md) and
[`docs/ROLE_IN_ECOSYSTEM.md`](docs/ROLE_IN_ECOSYSTEM.md).

---

## 🎮 The Gameplay Concept

A 1v4 multiplayer horror game (PC first, console later).

*   **The Guilty (Survivors):** Must locate case files, sanitize crime scenes, and feed evidence into incinerators to power the exit doors before Violet finds them.  
*   **Violet (Killer):** Uses forensic tools (Luminol to track footsteps, Nightingale audio traps, Grave Dirt to slow targets) to hunt down the Guilty and drag them to Autopsy Slabs (the "hook" equivalent).

---

## 🧰 Current Implementation and Local Setup

At the 7 November 2026 main snapshot, `index.html` immediately redirects to `/pitch/#money`; its retained card-selection mockup does not resolve a match. Runnable browser gameplay remains in `demo/` (precinct review proposal) and `archive/v0.1/` (historical Canvas prototype). Older root-Canvas descriptions need maintainer reconciliation before choosing a permanent gameplay entry. Unity and Unreal remain unselected future candidates.

### Browser prototype

```bash
python -m http.server 8000
```

Open `http://localhost:8000/demo/` for the precinct review prototype, or `http://localhost:8000/archive/v0.1/` for the historical Canvas game.

For the precinct rules, run `node --test demo/test/*.test.js`. See [the code-navigation example](docs/TRAINEE-ONBOARDING.md#inspect-one-browser-behavior) before changing a behavior.

### Python checks

```bash
python -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python -m pytest -q
```

### Legacy Node bot checks (offline only)

```bash
cd js-bot
npm ci
npm test
```

See `docs/TRAINEE-ONBOARDING.md` before claiming work. Production credentials, applicant data, Discord permissions, canon changes, and engine migrations are not trainee starter tasks.

---

## 🗺️ Development Roadmap

We are building this franchise in iterative, achievable phases to ensure quick portfolio results for our team.

### Phase 1: The Game Jam Prototype (MVP) - *Target: 3 Months*
*   **Scope:** 1v1 local multiplayer.
*   **Map:** The Morgue (tight corridors, forensics lab).
*   **Goal:** Prove the core loop—Violet places audio traps; the Guilty searches for keys to escape.
*   **Tech:** Current browser prototype. A production-engine decision requires an approved ADR after prototype and playtest evidence.

### Phase 2: The Early Access Full Game - *Target: 9 Months*
*   **Scope:** 1v4 online multiplayer, dedicated servers.
*   **Features:** Progression system (The Forensics Tree), 3 maps (The Morgue, London Alley, The Hockey Arena), full cosmetic unlocks.
*   **Launch:** Steam Early Access.

### Phase 3: The Franchise - *Target: Year 2+*
*   **Scope:** Console ports, new Killer roster (The Intern, The Arsonist), transmedia lore expansion (web comics, ARG puzzles).

---

## 📦 Fab Asset & Tech Strategy

> **Current implementation:** Static HTML5 Canvas + vanilla JavaScript  
> **Production engine:** Undecided pending an approved architecture decision. Do not purchase engine-specific assets yet.

Assets are sourced strictly in dependency order as outlined in our [`Fab Asset Reference`](https://github.com/ibloud/violets-revenge/blob/main/Fab-Asset-Ref):

1. **Environment:** Sets the visual grammar and architectural tone.
2. **Downstream Categories:** Textures, Sound, VFX, and Animations.

*Do not purchase or acquire downstream assets before locking the environment.*

---

## 💼 Contributor Learning and Practicum Path

This repository welcomes supervised contributors, including students and professionals rebuilding portfolio evidence. Participation begins with a scoped GitHub issue and review—not with an employment promise.

What the project can provide when capacity allows:

- public issue and pull-request history;
- code or design review;
- credited contributions under an approved written agreement;
- factual verification of accepted repository work.

Academic credit, practicum sign-off, recommendation letters, employment verification, compensation, revenue share, and commercial credit are **not automatic**. Each requires separate written approval from the appropriate institution and an authorized project representative before work begins.

Read `docs/TRAINEE-ONBOARDING.md`, `docs/EXTERNSHIP-AGREEMENT.md`, and `docs/DATA-GOVERNANCE.md`.

## 💰 Compensation and Revenue-Share Status

This public repository does not itself create a compensation or revenue-share agreement. Do not rely on task points, projected sales, or roadmap language as a promise of payment.

Any paid work, revenue share, vesting, ownership, portfolio use, or commercial credit must be defined in a separate signed agreement. Until then, contributions are voluntary and governed by the repository licenses.

---

## ⚖️ Licensing & Intellectual Property

### Code License
All gameplay code, mechanics, and systems are licensed under the **MIT License**.

### Asset License
All original art, audio, lore, and character designs are licensed under **Creative Commons Attribution-NonCommercial 4.0 (CC BY-NC 4.0)**.

### 🚫 Character Non-Interference Declaration

**IMPORTANT: Regarding "Violet" and Ren Gill's "Violet's Tale"**

The character "Violet" in *Violet's Revenge* is an **original creation** developed solely for this project. 

Ren Gill (independent musician) is the creator of **"Violet's Tale"**, a separate and wholly distinct creative work. 

This section is a **project boundary**, not a new contract imposed on contributors. The repository records the following rules for project use:

1. **No Uncleared Use.** No lyrics, recordings, compositions, artwork, video, performance, name, likeness, or protected story expression from Ren Gill's work may be copied, adapted, sampled, remixed, embedded, or used in project media without the required written permissions.
2. **Explicit Separation.** The "Violet" of this project is an original forensics examiner turned supernatural executioner. Development documents may identify third-party songs as non-canonical tonal references or prospective licensing targets, but that analysis does not place those works in canon, establish influence, or imply permission, participation, affiliation, or endorsement.
3. **Contributor Obligation.** Any contributor who proposes lore, dialogue, visual assets, or mechanics that could be construed as derivative of Ren Gill's work must disclose this to the team lead **before** inclusion.
4. **No Affiliation.** *Violet's Revenge* is not affiliated with, endorsed by, or connected to Ren Gill or his estate/publishers in any capacity.
5. **Character Bible.** All approved character details for "Violet" and future roster characters are maintained in `docs/CHARACTER-BIBLE.md`. If it is not in the Bible, it is not canon. Do not expand the character in-game or in promotional material unless the change is documented there first.

### 🎭 Character Development Guidelines

| Principle | Rule |
|-----------|------|
| **Originality** | All characters must be original. No real persons, living or dead. |
| **Trauma-Informed Writing** | Sensitive themes (assault, abuse, loss) must be handled with care. |
| **Anonymized Assailants** | The "Guilty" (survivors) are masked, anonymized archetypes. They are never given names, backstories, or humanizing traits. |
| **Violet's Arc** | Violet's story follows a defined 3-act structure. |
| **No Crossover** | No character may reference, allude to, or parody characters from existing horror franchises. |

---

## 🚀 How to Contribute

1. Read `CONTRIBUTING.md` and `docs/TRAINEE-ONBOARDING.md`.
2. Choose an open issue labeled `good-first-issue` or `trainee-ready`.
3. Comment on the issue before beginning work.
4. Use a focused branch and submit a pull request with verification results.
5. Wait for review before merging or treating a change as canon.

Public social posting and Roomy participation are optional unless a specific, approved role agreement says otherwise. Merging a PR does not automatically grant community access, academic credit, employment status, compensation, or revenue share.

[Play the current browser prototype](https://ibloud.github.io/violets-revenge/)

---

## Project Documentation
- CONTRIBUTING.md
- CODE_OF_CONDUCT.md
- docs/STORY-BIBLE.md
- docs/CHARACTER-BIBLE.md
- [docs/LADY_VIOLET_LINEAGE.md](docs/LADY_VIOLET_LINEAGE.md)
- [docs/SEBASTIAN_AND_THE_POLITICAL_CONFLICT.md](docs/SEBASTIAN_AND_THE_POLITICAL_CONFLICT.md)
- [docs/RELATIONSHIP_TO_THE_RIM.md](docs/RELATIONSHIP_TO_THE_RIM.md)
- [docs/ROLE_IN_ECOSYSTEM.md](docs/ROLE_IN_ECOSYSTEM.md)
- docs/SENSITIVE-CONTENT-GUIDE.md
- docs/TECH_STACK.md
- docs/ARCHITECTURE.md
- docs/COMMUNITY.md
- docs/EXTERNSHIP-AGREEMENT.md
- docs/AI-AGENT-BOUNDARY.md
- docs/TRAINEE-ONBOARDING.md
- docs/DATA-GOVERNANCE.md
- [docs/DISCORD-GOVERNANCE-AND-AGILE-CASE.md](docs/DISCORD-GOVERNANCE-AND-AGILE-CASE.md) — historical Discord design; superseded for community operations by docs/ROOMY-TRANSITION.md
- [docs/MUSIC-LICENSING.md](docs/MUSIC-LICENSING.md) — development references, clearance workflow, and rights-status register
- [docs/REN-COLLABORATION-RECORD.md](docs/REN-COLLABORATION-RECORD.md) — provenance, participation, exit, and rights boundary
- docs/adr/ADR-0001-current-stack.md

## Wider ecosystem

View the canonical development map at
[ibloud.github.io/ecosystem](https://ibloud.github.io/ecosystem/) and the
[collaboration pathways](https://ibloud.github.io/collaborate/). A public issue,
pull request, or conversation does not grant story authority, compensation, or
ownership; use the written participation process above.

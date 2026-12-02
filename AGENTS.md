# AGENTS.md

Guidance for AI assistants (and humans) working in this repository.

## What this project is

ESPectre: detect whether a room is occupied from Wi-Fi CSI, including when the
person is **not moving**, and reject fan / curtain / through-wall / external-Wi-Fi
interference. One room, one ESP32-C6, one laptop. Course: 1105 Project-Based Course.
Mentor: 龚政 (Huawei 2012 Wireless Lab).

Read first: `docs/PRD-ESpectre-MVP-v1.0.md`, then `docs/TechDesign-ESpectre-MVP-v1.0.md`.

## Repo map

```
docs/        proposal, PRD, tech design, demo script, data plan, decision log
tools/       our own pipeline (validator, features, LOSO evaluator, v2 model)
data/        sessions: <label>/<session>.npz + .json, plus manifest.csv
results/     generated metrics + reports (never hand-edited)
```

## Commands

```bash
pip install -r requirements.txt
python tools/validate_sessions.py --data data/pilot-20261029 \
    --manifest data/pilot-20261029/manifest.csv
python tools/loso_eval.py --data data/pilot-20261029 --output results/pilot-20261029
python tools/presence_v2.py replay --model results/v2/presence-v2.json --input data/dorm-v2/balcony-01-raw.npz
python tools/v2_compare.py --data data/dorm-v2 --output results/v2-loso-reproduced.csv
```

`tools/presence.py`, `tools/presence_v2.py` and `tools/loso_eval.py` are
**implemented** and have produced committed results. `tools/capture_session.py`
and `tools/live_dashboard.py` are **specified but not written yet** — do not
reference them as if they exist.

## Rules that are not negotiable

1. **No random window splits.** Splitting windows instead of sessions leaks and
   invalidates every number. Leave-one-session-out, always.
2. **No invented data.** No made-up interviews, market numbers, accuracy figures or
   timings. If it was not measured, the text says "not measured".
3. **No fabricated results in `results/`.** Every file there is produced by a
   command recorded in the file itself.
4. **Stable IDs.** FR-01…FR-08 never get renumbered. Removed ⇒ mark `dropped`.
5. **Documents in English**, because the assessment guidelines are English. Chat
   with the team can be Chinese.
6. **Scope discipline.** If a feature is not in PRD §3 "In scope", it does not go
   into the MVP without a PRD change and a note in the decision log.
7. **Do not add a dependency** to solve a problem a 20-line function solves.

## Traps in this repo

| Trap | What happens | Do this instead |
| --- | --- | --- |
| `code/train_ml_model.py` from upstream ESPectre | Imports `tools.lib.*`, which does not exist here; fails instantly | Reference only. Write minimal training code in `tools/` |
| `tools/validate_sessions.py --data data` (the whole folder) | `data/dorm-v2/` stores `iq_raw`, not `csi_data`, so all 8 sessions come back `FAIL` | Point the validator at one campaign: `--data data/pilot-20261029` |
| Old metrics: CV F1 76.3 % vs deployment gate FAIL | Numbers came from a different split and a different gate | Do not quote them as current results; rerun LOSO and cite the JSON |
| Windows console + Chinese output | `UnicodeEncodeError` on redirected stdout | Scripts write ASCII to stdout; UTF-8 only to files |
| `.npz` label stored per frame | Mixed labels inside one session | Reject mixed-label sessions in the validator |
| Pilot LOSO: 98.3 % seated recall, 0 % false positives | Looks like a finished detector | It is not. 18 folds, one evening, one room, identical state sequences, zero flips. The one independent seated session scored 3.3 %. Quote both or neither |
| `results/v2/CSI-feature-comparison.csv` | Only one of its four rows can be regenerated; the rest came from a script that was never committed | Reproduce the headline with `tools/v2_compare.py`; treat the other rows as exploration |
| `results/v2/CSI-8-session-results.csv` | Pilot model on the eight `dorm-v2` captures; its balcony-01 row says 37 occupied, the v2 replay says 0 | Cite `results/v2/CSI-v2-balcony-0{1,2}.csv`; this file is superseded (D-011) |
| `demo/build_demo_data.py` picking the first manifest row | Trains on an official holdout session and makes the page's pilot counts disagree with its cards | Select the three pilot captures by `source_role == "holdout"` and fit on `train` only |
| `demo/index.html` `fit(canvas)` reading `canvas.getAttribute("height")` after setting `canvas.height` | The chart doubles its height on every redraw and ends as a blank white canvas | Cache the logical height in a `WeakMap`; never read the mutated attribute back |

## Done means

A task is done when **all** of these hold:

- [ ] The command that produces the artefact is written down and was actually run.
- [ ] The artefact exists in the repo and its content matches the claim.
- [ ] `docs/traceability.md` says `implemented` or `changed`, with the file path.
- [ ] If a number is claimed, it names the data hash and the seed.
- [ ] If something does not work, the limitation is written where the reader will
      see it — not only in the commit message.

## Style

- Python: standard library + numpy/sklearn only, `argparse`, no frameworks.
- Markdown: one claim per line, tables over prose for comparisons, no emoji in
  submitted documents.
- Commit messages: `area: what changed and why`, e.g. `tools: add LOSO evaluator`.

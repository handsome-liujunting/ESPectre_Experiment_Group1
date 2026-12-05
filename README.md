# ESPectre
## Wi-Fi room occupancy from CSI

Course 1105 project by **刘俊廷 and 袁培淞**, Tianjin University / PolyU Joint School.
Host lab: Huawei 2012 Wireless Lab. Mentor: 龚政.

ESPectre is a single-room experimental pipeline that turns recorded Wi-Fi CSI into
per-second **OCCUPIED**, **UNOCCUPIED**, or **UNKNOWN** decisions.
The delivery includes recorded data, model weights, session-level evaluation and
an offline visual replay.

## Open the demonstration

**Windows:** download this repository as a ZIP, extract it, then double-click
[`OPEN-DEMO.cmd`](OPEN-DEMO.cmd).

**Other systems:** open [`demo-zh/index.html`](demo-zh/index.html) in a browser.
Keep its supporting files in the same folder.
GitHub's file viewer shows the HTML source; run the downloaded copy to use the page.

- [Chinese replay](demo-zh/index.html)
- [Chinese walkthrough](demo-zh/使用与讲解.html)
- [English replay](demo/index.html)
- [Acceptance PowerPoint](docs/presentations/ESPectre-acceptance.pptx)
- [Delivery and presentation](delivery/README.md)
- [Reproduce the experiment](docs/REPRODUCE.md)

The replay displays CSI amplitude, model scores and final states from recorded
sessions. It supports pause/resume, time seeking, speed selection and free
selection of captures. It runs offline.

![Actual Chinese replay interface](docs/assets/demo-overview.png)

## Measured v2 results

| Evaluation | Measurement | Result |
| --- | --- | ---: |
| Six clean dorm captures, leave-one-session-out | Empty-room windows called occupied | 83 / 270 (30.7%) |
| Same six captures | Seated windows called occupied | 174 / 270 (64.4%) |
| Two balcony captures, frozen model | Occupied among decided windows | 0 / 162 |
| Same two balcony captures | Decided coverage | 162 / 180 (90.0%) |

Source: [reproduced per-session CSV](results/v2-loso-reproduced.csv) and
[balcony replay 1](results/v2/CSI-v2-balcony-01.csv) /
[replay 2](results/v2/CSI-v2-balcony-02.csv).

Each clean capture is held out of its evaluation fold. The six captures also
informed feature selection, so these are exploratory single-room results.
UNKNOWN counts as a miss on seated windows. Empty-room false positives use
all empty windows as their denominator.
The balcony figures describe two recorded closed-door balcony sessions.
Cross-room performance and live transition latency have not been measured.
The original PRD performance targets have not been met.

## Data and pipeline

| Campaign | Captures | Duration per capture | Stored representation |
| --- | ---: | --- | --- |
| [October pilot](data/pilot-20261029/) | 24, eight per clean class | about 60 s | 64 subcarrier amplitudes after selection at approximately 10 packets/s |
| [Dorm follow-up](data/dorm-v2/) | 8, three empty, three seated, two balcony | about 90 s | original 64-subcarrier interleaved I/Q, recorded at approximately 64 packets/s |

The **v2** model uses raw I/Q and device timestamps.
It converts I/Q to amplitudes, normalizes each packet by its amplitude-vector L2
norm, then computes 16 features in each one-second window.
The features are the temporal spread and mean absolute consecutive-frame change
in eight contiguous subbands.
A training-fold StandardScaler and binary logistic regression produce the
occupied score. EMA smoothing and hysteresis yield the final states.
See [the implemented model](tools/presence_v2.py) and
[the state machine](tools/presence.py).

The historical pilot used a three-class classifier collapsed into binary
occupancy. Its results belong to that earlier experiment.
See [the pilot archive](docs/PILOT-20261029.md) for its evaluation and holdout.
All stored captures are short pilot recordings against the PRD's 300-second target.
Fan, curtain, corridor and external Wi-Fi interference have no measured captures
in this delivery. The fan condition was dropped for this campaign.

## Reproduce the current results

```bash
python -m pip install -r requirements.txt -r requirements-train.txt
python tools/v2_compare.py --data data/dorm-v2 --output results/v2-loso-reproduced.csv
python tools/presence_v2.py replay --model results/v2/presence-v2.json --input data/dorm-v2/balcony-01-raw.npz
```

The comparison command prints **Match: True** when its six session rows reproduce
83/270 empty false positives and 174/270 seated detections.
Detailed commands, data contracts and output definitions are in
[REPRODUCE.md](docs/REPRODUCE.md).

## Package an offline demo

```bash
python tools/package_demo.py --output delivery-package.zip
```

This command collects both replay pages, their assets and walkthroughs, the
Windows launcher, the delivery guide, and the presentation when present.
It does not need a board, a model runtime, or network access.

## Project documents

| Document | Purpose |
| --- | --- |
| [Proposal](docs/PROPOSAL-ESpectre-v1.0.md) | Problem, user and project plan |
| [PRD v1.1](docs/PRD-ESpectre-MVP-v1.0.md) | Requirements, priorities and measured scope |
| [Technical design](docs/TechDesign-ESpectre-MVP-v1.0.md) | Design history and intended architecture |
| [Requirement traceability](docs/traceability.md) | Requirement-to-code-to-evidence mapping |
| [Decisions](docs/ai-decision-log.md) | Recorded implementation and scope decisions |
| [Model v2 quick start](docs/START-V2.md) | Frozen model and training inputs |
| [Original demo script](docs/DEMO-SCRIPT.md) | English presentation script |

For the shipped v2 feature definitions and label set, follow the current code and
the reproduction guide. Earlier design passages describe the original pipeline.

## Third-party code

The nested historical training script originates from upstream ESPectre
(GPL-3.0) and is kept for reference.
The current pipeline is implemented in `tools/`.

# Reproduce the shipped occupancy model

Run these commands from the repository root with Python, NumPy and scikit-learn.
The browser replay itself only needs the downloaded HTML, CSS and JavaScript.

## Current experiment

```bash
python -m pip install -r requirements.txt -r requirements-train.txt
python tools/v2_compare.py --data data/dorm-v2 --output results/v2-loso-reproduced.csv
```

Expected aggregate counts are 83/270 empty windows called occupied and
174/270 seated windows called occupied.
The command reports `Match: True` and exits 0 when these match.
The CSV contains all six held-out folds.
Keep all windows of one recording within the same fold.
The scaler is fitted using that fold's training captures.

The six captures were used to choose features, so this is an exploratory
session-level comparison, not a new-room acceptance measurement.

## Frozen-model balcony replay

```bash
python tools/presence_v2.py replay --model results/v2/presence-v2.json --input data/dorm-v2/balcony-01-raw.npz --output balcony-01-replay.csv
python tools/presence_v2.py replay --model results/v2/presence-v2.json --input data/dorm-v2/balcony-02-raw.npz --output balcony-02-replay.csv
```

Each capture should contain 90 rows of decisions.
For each, there are 9 UNKNOWN and 81 UNOCCUPIED windows, with 0 OCCUPIED.
Across both, 162/180 windows have a decided state.
The frozen model's six training sources are recorded in its JSON.
The two balcony captures were not used to fit it.

The output has `end_s`, `occupancy_probability`, `decision` and `stable_state`.
UNKNOWN is an explicit outcome. Report its count alongside occupied and unoccupied.
A high model score is not a measured correctness probability.

## v2 input and feature contract

- Input NPZ fields are `iq_raw` with shape (packets, 128) and strictly increasing
  `timestamps` in seconds.
- 128 entries represent 64 interleaved I/Q pairs.
- The extractor converts each pair to amplitude and normalizes the frame by its
  amplitude-vector L2 norm, with denominator at least 1.
- One-second windows require at least 4 packets and a time span of 0.7 seconds.
- Features concatenate eight subband temporal standard deviations and eight
  mean absolute consecutive-frame changes.
- A StandardScaler and binary logistic regression produce occupancy scores.
  The v2 extractor does not apply a log transform.
- The EMA coefficient is 0.3. Enter OCCUPIED after two consecutive smoothed
  scores at least 0.60. Enter UNOCCUPIED after ten at most 0.40.
- Missing scores produce UNKNOWN decisions; after five missing windows the retained
  state is also reset to UNKNOWN.

The historical three-class pilot and its selected 10-packet/s amplitudes have a
different input contract. Do not pass raw dorm captures to the pilot validator.

## Historical pilot

```bash
python tools/validate_sessions.py --data data/pilot-20261029 --manifest data/pilot-20261029/manifest.csv
python tools/loso_eval.py --data data/pilot-20261029 --output results/pilot-20261029
```

The dataset contains 24 captures, eight per class.
Original roles preserve 18 training, 4 holdout and 2 excluded captures.
All are short pilot recordings against the PRD's 300-second target.
The historical holdout seated capture has 2/60 correctly classified as the seated
class and 0/60 stable OCCUPIED outcomes. These describe different outputs.

## Rebuild and check the English source demo

```bash
python demo/build_demo_data.py
python demo/check_page.py
```

The generator reuses the implemented feature and state code.
It creates precomputed curves and state sequences.
After deliberately rebuilding `demo/demo-data.js`, copy it byte for byte to
`demo-zh/demo-data.js` before packaging, then check both interfaces.

## Package and present

```bash
python tools/package_demo.py --output delivery-package.zip
```

Extract the ZIP completely and double-click `OPEN-DEMO.cmd` on Windows,
or open `demo-zh/index.html` on other systems.
Start the presentation at the empty-room example, include one seated success
and one seated failure, then show the balcony recordings.
The graphs replay precomputed recorded predictions. Live sensing and cross-room
verification have not been measured in this delivery.

# ESPectre demonstration delivery

Extract the complete delivery ZIP.
On Windows, double-click OPEN-DEMO.cmd at the root.
On other systems, open demo-zh/index.html.

Read the Chinese walkthrough in demo-zh/使用与讲解.html.
The English replay is in demo/index.html.
Both use the same recorded data.
The presentation is under docs/presentations/.

## Presentation sequence

1. Introduce the single-room CSI occupancy task.
2. Show empty-room recording 2.
3. Show seated recording 2 and seated recording 1.
4. Show balcony recording 1.
5. Open results and provenance for per-session counts.

Pause/resume, playback speed and seeking change the viewing experience only.
Model scores and states are precomputed from recorded captures.

## Evidence

The six clean recordings yield 83/270 empty false positives and 174/270 seated detections.
The two balcony recordings yield 162 UNOCCUPIED and 18 UNKNOWN windows, with 0 OCCUPIED.
These are exploratory single-room results.
The six clean recordings also informed feature selection.
Cross-room results and live transition latency have not been measured.

For evaluation commands, see docs/REPRODUCE.md in the full repository.
[Project repository](https://github.com/handsome-liujunting/ESPectre_Experiment_Group1)

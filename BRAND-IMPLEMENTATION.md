# Linwood Projects / linwood.training
LP.TRN.001 · VER/0.3.0-dev.5 · DEVELOPMENT

## Approved corporate identity through Stage 06.2
| Decision | Implementation |
|---|---|
| 04E.2 master | Vector source in assets/monogram.svg; exact retrieved bracket paths, L, stop, open-counter P path and knockout; 4-unit stroke. |
| S01.1 Core | Approved secondary identity retained by specification: Chalk White skull, matching NVG brackets, Carbon Black; monochrome alternative. Not used as an application navigation or launch motif. Exact core vector was not available; no substitute skull is introduced. |
| Helvetica | Helvetica, Arial fallback, bold functional headings and tabular numerical data. |
| Naming and hierarchy | Branded house Linwood Projects; product wordmark linwood.training; descriptive app name LP Training Log; LP.TRN.001; semantic version. |
| Stage 4 | Technical markings restrained to product/version and functional metadata; outline navigation icons; no gaming aesthetic, cosplay or decorative skulls. |
| Stage 5 | Shared master identity, product code and naming retained. |
| Stage 06.1 | A01 install icon based on retrieved 04E.2 artwork; SPL02 release launch (monogram, wordmark, Embrace the Pain), SPL03 development adds LP.TRN.001, VER/0.2.3 and DEVELOPMENT. |
| Stage 06.2 UI01–UI08 | Dark data-led interface; clear controls; typography hierarchy; numerical active workout, finish and timer; ordered routine editing and superset linkage; numerical history/progress; reusable design tokens; no gamification. |

## Colour tokens
| Token | Hex | Application |
|---|---|---|
| Carbon Black | #101010 | Background and dark ink |
| Chalk White | #F2F1ED | Primary text and mark |
| Panel | #191B1C | Cards |
| Gunmetal | #34383B | Structural grid, dividers and borders |
| Machined Steel | #858B8E | Secondary information |
| Field Olive | #505545 | Reserved; not used decoratively |
| NVG Green | #7CFF4F | Active/action/completed/positive status; master mark accents |
| Ion Blue | #38D9FF | Reserved, not used for decorative emphasis |

4px base spacing; 8/12/16/24px rhythm; 4px buttons; 8px cards. 48px control heights, with narrow calendar cells and set-number controls constrained by mobile width. No gradients, shadows or gamified badges. Destructive controls use a muted error colour, chosen for legibility. Example data is identified, not framed as genuine achievements. The product code/version replaces generic branding.

## Implementation decisions to review
- Exact master/A01 paths recovered from the approved thread. Raster app icons derived from this SVG. The stop is NVG Green. Secondary S01.1 core artwork is retained as an approved specification, not reconstructed without the approved master file.
- SPL03 default for development; SPL02 enabled via HTML build attribute. Splash duration and engineering details were not specified; 1.2 seconds post-boot is a provisional no-extra-animation treatment.
- A working browser executable was not available for final live visual/interaction tests. The mock runtime regression tests are not equivalent to Safari/iOS testing.
- No hosting, accounts, sync or telemetry added. GitHub Pages repo name remains lp-training-log. Existing data key retained.

- v0.2.2: Home navigation restored; the dashboard repeats Embrace the Pain beneath the date.

- v0.2.3: Operational feedback only. Rest Complete uses signal red (#EF6060 on #321917) exclusively for timer completion, no flashing or animation. Existing palette and approved master logo retained.

- v0.3.0-dev.1: Habits development module uses Carbon Black, Chalk White, NVG Green, restrained technical typography and native outline navigation iconography. Layout is a consolidated operational habit log, not a replica of any commercial habit app. Corporate identity remains unchanged; new module/layout awaiting approval.

- v0.3.0-dev.2: Compact single-row habit log, numbered month ledger under History, NVG Green for completed dates and Gunmetal dashed for unscheduled dates; no copying of commercial interface, no new brand colours.

- v0.3.0-dev.3: LP four-corner motif on daily completion controls; NVG Green active and Gunmetal/grey inactive. Centred weekday marks with solid muted borders; number-free monthly habit overview. Operational branding remains unchanged.

- v0.3.0-dev.4: Recording navigation grouped (Train, Habits), followed by reflection (History, Progress); Home habit status integrated into the weekly summary. No new visual tokens.

- v0.3.0-dev.5: Mobile habit editor lifted 24px to improve clearance above the native iOS AutoFill strip. No change to brand or other dialog positions.

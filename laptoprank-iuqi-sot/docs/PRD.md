# PRD — LaptopRank IUQI
**Status:** Approved update
**Version:** 1.1
**Product:** Sistem Pendukung Keputusan Pemilihan Laptop Mahasiswa IUQI Bogor  
**Implementation boundary:** Vite + React frontend connected to the existing REST API backend

## 1. Product summary
LaptopRank IUQI is a web-based decision-support prototype that helps students compare laptop alternatives using transparent criteria, configurable weights, and the Simple Additive Weighting (SAW) method. A separate admin workspace lets the operator manage laptop alternatives and criteria weights through the existing REST API. The interface must explain how recommendations are produced rather than presenting an unexplained “best laptop” label.

## 2. Goals
- Help students explore laptop alternatives within a budget and specification range.
- Let users inspect and adjust criteria weights with validation.
- Calculate normalized values and weighted preference scores consistently.
- Show rankings and per-criterion score contributions.
- Explain SAW and disclose that sample data is illustrative.
- Let the operator manage the local alternatives and weights shown in the student portal.

## 3. Non-goals
- Use the existing REST API backend and its configured persistent storage. Do not add a separate backend service or cloud provider.
- No live product-price ingestion or claims that dummy specifications are verified.
- No purchase, affiliate, or checkout workflow.
- No automatic scraping, benchmark claims, or institutional endorsement.
- No additional product features without explicit approval.

## 4. Target users and primary journey
**Primary user:** IUQI Bogor student exploring laptop options for study needs.

1. Open Dashboard and review summary metrics.
2. Browse Catalog and search/filter alternatives.
3. Open Criteria & Weights and inspect criteria definitions.
4. Adjust weights and validate their total.
5. Run or refresh SAW calculation.
6. Inspect ranking and open a recommendation detail.
7. Review the SAW Method and About pages.

## 5. Functional requirements
### FR-01 Dashboard
Show counts derived from current local data: alternatives, criteria, and current top-ranked alternative. Any score or rank shown must come from the shared SAW calculation, not hard-coded decorative values.

### FR-02 Laptop catalog
Show alternatives in cards or a responsive table with name, dummy price, RAM, SSD, processor rubric score, and battery capacity in mAh. Provide text search and filters for price range, brand if present in data, RAM, SSD, and other available fields. Combined filters must be applied together. Provide a clear empty state and reset-filters action.

### FR-03 Criteria and weights
Show seven criteria: Price, Processor performance, RAM, SSD capacity, Battery capacity, Laptop weight, and Display quality. Display criterion type, explanation, weight, and input constraints. Weights must be finite and non-negative. The active convention requires weights to total exactly 100%; there is no automatic renormalization. The UI must clearly show this convention. No silent invalid calculations.

### FR-04 SAW calculation
Use a single domain module for normalization and weighted aggregation. For benefit criteria: r_ij = x_ij / max(x_j). For cost criteria: r_ij = min(x_j) / x_ij. Preference score: V_i = sum(w_j * r_ij). Reject or clearly handle missing, non-finite, and invalid values. Price must be positive for cost normalization. Zero denominators must not produce NaN or Infinity.

### FR-05 Ranking
Sort valid alternatives by preference score descending. Preserve exact scores internally; format only for display. Define a deterministic tie policy (equal scores share the same rank; use stable source order as display order for ties). Never imply a meaningful difference when scores are equal after the defined precision policy.

### FR-06 Recommendation detail
Show alternative specs, total preference score, rank, each criterion’s raw value, normalized value, weight, and weighted contribution. Explain the result using the actual calculated contributions.

### FR-07 Method page
Explain SAW, benefit/cost normalization, weighted aggregation, and a worked example using dummy data. Label examples as illustrative.

### FR-08 About page
Explain the app’s educational purpose, local dummy-data limitation, and that it is a prototype rather than an official IUQI recommendation service.

### FR-09 Responsive and accessible UI
Support desktop, tablet, and mobile. Ensure visible focus states, semantic headings, keyboard-operable controls, labels for inputs, and status messages that do not rely on color alone.

### FR-10 Data integrity
Dashboard, ranking, and detail must consume the same dataset and calculation output. Filtering the catalog must not silently alter the SAW candidate set unless the UI explicitly says that the calculation is limited to filtered alternatives. Changes saved through admin must update the shared backend data consumed by the student portal across devices.

### FR-11 Local admin workspace
Provide a separate `/admin` workspace for managing laptop alternatives and criteria weights through the existing REST API. Admin routes require the existing backend login and token. Changes persist in backend storage and are reflected in the student portal across devices.

Admin laptop forms support selecting, previewing, replacing, and removing one image per laptop through the backend API. The backend stores the image persistently and returns `imageUrl`, which catalog cards and recommendation detail display across devices. Accept JPG, PNG, and WebP images up to 5 MB. Removing a laptop removes its associated image.

## 6. Initial criteria contract
| ID | Criterion | Type | Input / scale |
|---|---|---|---|
| price | Price | Cost | Positive numeric IDR |
| processorScore | Processor performance | Benefit | PassMark-derived rubric score, 1–5 |
| ram | RAM | Benefit (provisional) | Capacity in GB |
| ssd | SSD capacity | Benefit (provisional) | Capacity in GB |
| batteryMah | Battery capacity | Benefit (provisional) | Capacity in mAh |
| weight | Laptop weight | Cost | Weight in kg |
| displayScore | Display quality | Benefit | Composite rubric score, 1–5 |

**Important:** RAM/SSD and battery capacity are modeling assumptions, not universal measures of student suitability. Processor scores must use a documented PassMark rubric, and display quality must use the approved composite of resolution, panel type, and brightness. The prototype must not mix incomparable benchmark data and invented rubric values without clearly labeling the source. Rubric definitions and research ranges are illustrative until approved by the implementation plan.

### C7 scoring
The admin enters the resolution, panel, and brightness sub-scores manually on the 1–5 scale. The application calculates C7 as their unweighted arithmetic mean. Display specifications may be recorded as supporting information, but do not automatically determine the sub-scores.

## 7. Dummy data
Use local sample alternatives only. Starter examples may include Laptop A (Rp5,500,000; 8 GB RAM; 512 GB SSD), Laptop B (Rp7,000,000; 16 GB; 512 GB), Laptop C (Rp6,000,000; 8 GB; 256 GB), and Laptop D (Rp8,000,000; 16 GB; 1 TB). Include illustrative values for all seven criteria and label them as dummy data. Do not represent these records as verified market listings.

## 8. Acceptance criteria
- All eight primary pages are reachable through navigation.
- The separate `/admin` workspace can add, edit, and remove alternatives, update weights, and manage laptop images; changes appear in the student portal across devices.
- Search and filters combine correctly and have a reset/empty state.
- Invalid weights and invalid data produce clear feedback.
- SAW calculation correctly distinguishes benefit and cost.
- Changing weights updates scores and ranking from the shared calculation module.
- Detail view explains per-criterion contributions.
- No visible NaN/Infinity or fabricated score values.
- Responsive layout and keyboard focus are usable.
- Project can run and build locally using Vite.
- No separate backend service or out-of-scope feature is added.

## 9. Success definition
The prototype is successful when a user can follow the full comparison-to-explanation journey, understand why the ranking was produced, and distinguish illustrative dummy data from verified real-world product information.

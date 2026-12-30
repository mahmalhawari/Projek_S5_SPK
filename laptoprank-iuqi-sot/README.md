# LaptopRank IUQI

Frontend-only educational prototype for comparing illustrative laptop alternatives with the Simple Additive Weighting (SAW) method. All laptop values are local dummy data and are not verified product listings.

## Run locally

Requirements: Node.js and npm.

```sh
npm install
npm run dev
```

## Checks

```sh
npm test
npm run build
```

The app uses Vite, React, CSS, local sample data, and browser local storage for editable alternatives and weights. The student portal is at `/`; the separate local admin workspace is at `/admin`. The admin workspace has no login and is not protected, so it is for local demonstration only. The app does not require environment variables, a server, or a database.

## Project contract

See [PRD](docs/PRD.md), [UI guideline](docs/UI-GUIDELINE.md), and [implementation plan](docs/IMPLEMENTATION_PLAN.md) for approved scope and behavior.

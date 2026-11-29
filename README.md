# First Fix

A Toggle Wars Track 01 entry. First Fix is a CI recovery drill that asks developers to diagnose an npm install failure. It tests whether a short diagnostic checklist raises first-attempt accuracy.

## Run locally

Requires Node.js 18 or newer. Run `node serve.mjs` from this folder and open http://localhost:4173. No install or build step is required. Practice mode works without a Flagsmith account. The live experiment loads the pinned Flagsmith JavaScript SDK from jsDelivr.

## Configure Flagsmith Cloud

1. Create a First Fix project and open Development. In **Environment Settings → Warehouse**, enable the managed Flagsmith warehouse.
2. Create an enabled multivariate flag named `ci_recovery_checklist`. Its default value is the string `control`. Create the second option with **key and value** both set to `checklist`.
3. Create a conversion metric using the exact event name `ci_first_fix_correct`. Set the aggregation to **Occurrence** and the direction to **Higher is better**.
4. Create an experiment on the flag, attach the conversion metric with direction **increase**, and enroll 100% of traffic. Allocate 50% to `checklist` and leave 50% for control. Start the experiment.
5. Copy the **client-side SDK Environment Key** into the app's **Connect Flagsmith** dialog. Never use the admin token or a server-side SDK key here. Submit an answer, then refresh the results in Flagsmith after ingestion. The correct answer for this drill is **Regenerate and commit the dependency lockfile**.
6. To run synthetic traffic, repeat the setup in a separate Flagsmith environment. In a fresh app tab in practice mode, open **Generate simulated traffic**, choose the number of identities, and enter the dedicated environment's client-side key in the inline field. Select **Send to Flagsmith**. Refresh results in Flagsmith and verify that exposures and conversions match the run. Keep a screenshot or a link for the demo.

Official references: [Connect a warehouse](https://docs.flagsmith.com/experimentation/connect-a-warehouse), [Create an experiment](https://docs.flagsmith.com/experimentation/create-an-experiment), and [Run an experiment](https://docs.flagsmith.com/experimentation/run-an-experiment).

## How it works

Flagsmith assigns the variation for a stable pseudonymous browser identity. `getExperimentFlag` records exposure and its value controls whether the checklist appears. The first submitted answer locks the drill for that browser and environment. The SDK sends `ci_first_fix_correct` only for a correct first answer. Flagsmith joins the event to the exposure by identity. An incorrect first choice leaves the identity in the denominator without a conversion.

The primary metric is the fraction of exposed identities with a correct first submission. Treat exits without an answer as non-conversions. Use one drill, the same answer choices, and the same feedback in both arms. Returning visitors keep their earlier answer state in that browser. Different browsers and devices produce different identities. Real users should have no prior practice with the answer and should enter the experiment before viewing the drill.

The synthetic model assumes 56% accuracy for control and 72% for the checklist. Numbers from that run demonstrate assignment, event ingestion and analysis. They cannot establish that the checklist helps real people. For a human test, distribute the live entry configuration to first-time participants, use a dedicated environment, and report both arm sizes, conversion rates, and the Flagsmith probability of improvement before deciding whether to roll out.

## Verified synthetic demo results

Flagsmith recorded 200 identities on November 28, 2026, with a configured 50/50 allocation. The log-only control recorded 57 correct first attempts among 107 exposed identities (53.3%). The checklist recorded 72 among 93 (77.4%). Flagsmith reported +45.3% relative lift and a greater than 99% checklist win probability for this synthetic run. The counts verify the instrumentation. The synthetic conversion assumptions preclude a conclusion about human behavior.

## Demo video outline

- **0:00–0:15** Show the failed CI build and explain the first-attempt hypothesis.
- **0:15–0:45** Replay both practice variants. Show the identical options and the checklist as the only treatment.
- **0:45–1:15** Open the running Flagsmith experiment, show the 50/50 split and metric, then connect the app and submit a correct first answer.
- **1:15–1:45** Show actual Flagsmith results. If you generated traffic, call it synthetic on camera and explain that the rates were assumed. Show the difference between validating ingestion and measuring human impact.
- **1:45–2:00** Show where you would roll out an arm after a human test and summarize the decision you would make from the evidence you have.

Before submitting, add the verified results or an explicit pending status to this README, push to a public GitHub repository, and attach the working demo video to the [Toggle Wars submission](https://www.wemakedevs.org/hackathons/flagsmith/submit).

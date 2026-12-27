# Breath Lantern

A consent-first lightscape that turns a live breathing signal into a calm, color-shifting orb. This is a new single-participant project for the Presage SmartSpectra SDK Challenge: Round Two.

## What I built

Breath Lantern is a small Electron desktop experience. The user chooses when to grant camera access, enters a Presage API key for the current session, and starts sensing. Incoming SmartSpectra breathing metrics update the breathing readout and animate the lantern hue and scale in real time.

The app does not diagnose, treat, score, or make decisions about a person. It is an interactive visual experience.

## Demo

A live demo video is required by the challenge rules. I will add the public video link here after recording the SDK running with a real camera signal.

## Run locally

Requirements

- Node.js 20 or newer
- A camera
- A free Presage Developer Portal account and API key from https://physiology.presagetech.com/auth/login

```bash
npm install
npm start
```

Paste the API key into the in-app field. It is held in memory for the session and is never committed to this repository. Click **Start sensing**, approve the camera request, and remain in even light until the validation hint confirms a usable signal.

## SmartSpectra integration

- `main.js` uses `bindSmartSpectraIpc` and the official preload bridge.
- `renderer.js` imports `SmartSpectraSDK` from `@smartspectra/node-sdk/renderer`.
- The app requests `breathingMetrics`, listens for `streamAvailable`, `validationStatus`, `processingStatus`, `metrics`, and `error`, then decodes metric buffers with `decodeMetrics`.
- The UI changes the orb scale and hue from the live breathing value.

## Consent and Data Handling

- Camera access starts only after the user clicks **Start sensing**. The Electron main process grants only a video permission request from the bundled `file://` page.
- The camera preview and frames are used locally by SmartSpectra for measurement. This app does not record, persist, upload, or share camera frames or decoded metrics.
- No retention store exists. Clicking **Release camera** stops the SDK and releases the camera. Closing the window destroys the SDK instance.
- The API key is entered into a password field, kept only in renderer memory, and never written to disk, logged, or included in the bundle.
- The SmartSpectra SDK may emit its own telemetry according to Presage documentation and account settings. Breath Lantern does not add analytics or telemetry.
- No optional AI service is used.

## Responsible use

Breath Lantern is not a medical device and makes no diagnosis or treatment claim. Use it only with the camera user's knowledge and consent.

## License

The challenge entry code is provided for review. The SmartSpectra SDK remains subject to Presage's own license and account terms.

## Relevant Files

- `src/assets/scripts/client/InputController.js` - Central input handling for commands and control methods; will be the injection point for voice-originated command strings and the enforcement of Voice-only aircraft control.
- `src/assets/scripts/client/game/GameOptions.js` - Defines game options, including the current control method; must be extended to support the new `Voice` control method value.
- `src/assets/scripts/client/ui/SettingsController.js` - Manages the Settings dialog UI, including the Control Method dropdown; must be updated to expose the Voice option and reflect the current selection.
- `src/templates/_footer.hbs` - Defines the footer UI, including the command input and control icons; will host the microphone toggle button and any visual indicators for voice state.
- `src/assets/scripts/client/ui/UiController.js` - Orchestrates UI interactions and connects DOM elements to controllers; will wire the mic UI to the voice controller and handle feedback messages.
- `src/assets/scripts/client/speech.js` - Current speech synthesis utilities for pilot readbacks; will be refactored or wrapped to route through Gen‑AI TTS while preserving a fallback to browser speech synthesis.
- `src/assets/scripts/client/constants/gameOptionConstants.js` - Contains option name constants, including the control method key; must be extended to include the Voice control method value.
- `src/assets/scripts/client/constants/inputConstants.js` - Centralizes input-related constants; may need updates if we introduce explicit markers for voice-originated commands.
- `src/assets/scripts/client/voice/VoiceController.js` - New module to encapsulate mic control, audio capture, communication with the backend STT API, and emission of recognized phrases to the rest of the client.
- `src/assets/scripts/client/voice/phraseToCommand.js` - New utility module implementing the mapping from recognized ATC phraseology into existing OpenScope text commands.
- `src/assets/scripts/server/index.js` - Existing Express server; will be extended or complemented to expose `/api/stt` and `/api/tts` endpoints that proxy to the Gen‑AI provider (Gemini).
- `src/assets/scripts/server/api/stt.js` - New server module implementing the STT proxy endpoint (audio in → recognized text + confidence).
- `src/assets/scripts/server/api/tts.js` - New server module implementing the TTS proxy endpoint (text + voice params → audio stream/URL).
- `test/client/InputController.spec.js` - Tests for `InputController`; should be extended to cover Voice control mode behavior (e.g., keyboard aircraft commands ignored).
- `test/client/voice/phraseToCommand.spec.js` - New test file for the phrase-to-command mapping logic, validating supported ATC patterns.
- `test/server/api/stt.spec.js` - New test file verifying the STT backend endpoint contract and basic error handling.
- `test/server/api/tts.spec.js` - New test file verifying the TTS backend endpoint contract and basic error handling.

### Notes

- Unit tests should typically be placed alongside or within the existing `test` hierarchy, mirroring the structure of the code they exercise.
- Use the existing test runner configuration in the repo (e.g. `npm test` or `npx ava`) to execute tests; keep new tests consistent with the current testing stack and style.

## Tasks
- [ ] 1.0 Add Voice as a third Control Method and enforce Voice-only aircraft control
  - [x] 1.1 Locate the existing Control Method option definition in `GameOptions` / `gameOptionConstants` and add a new `"voice"` value alongside classic and arrows.
  - [x] 1.2 Update `SettingsController` (and any related templates) so the Control Method dropdown shows “Voice” as a selectable option and persists the selection via existing options mechanisms.
  - [x] 1.3 Update `InputController` helpers (e.g. `_isArrowControlMethod`) so arrow-key seeding of commands only occurs when Control Method is explicitly set to arrows, not in voice mode.
  - [x] 1.4 Add logic to `InputController.processCommand` / `processAircraftCommand` to ignore or reject keyboard-originated aircraft commands when Control Method = Voice, and log a clear UI message indicating that aircraft commands must be issued via microphone.
  - [x] 1.5 Confirm that system-level commands (pause, timewarp, dialogs) and scope commands still function as today in Voice mode, and add any necessary guards or comments to clarify this behavior.

- [x] 2.0 Implement client-side voice controller and mic UI, integrating with Gen‑AI STT backend
  - [x] 2.1 Design and implement a new `VoiceController` module that manages microphone access, audio capture, listening state, and communication with a backend `/api/stt` endpoint.
  - [x] 2.2 Extend `_footer.hbs` to include a microphone toggle button near the command input, with visual states for idle, listening, and error, and wire it through `UiController` to `VoiceController`.
  - [x] 2.3 Ensure `VoiceController` exposes a callback/event (e.g. `onPhraseRecognized(text, confidence)`) that higher-level code can subscribe to for processing recognized phrases.
  - [x] 2.4 Implement basic error handling and user feedback in the UI (e.g. log messages) for microphone permission issues and STT connectivity errors on the client.

- [x] 3.0 Implement phrase-to-command adapter for standard ATC phraseology
  - [x] 3.1 Create `voice/phraseToCommand.js` implementing mappings from recognized ATC phrase patterns (climb/descend, heading, speed, takeoff, ILS) to existing OpenScope command strings.
  - [x] 3.2 Implement helper functions for callsign normalization (airline name → ICAO code, spoken digits → flight number) consistent with existing airline/aircraft data.
  - [x] 3.3 Implement helper functions for altitude, heading, and speed normalization from spoken forms into the simulator's numeric formats (hundreds for altitude, 3-digit headings, integer knots).
  - [x] 3.4 Add unit tests for `phraseToCommand` to validate all supported phrase patterns and verify that unsupported or ambiguous phrases return a safe "no command" result.
  - [x] 3.5 Wire `VoiceController` to call `phraseToCommand` on recognized text and, when a valid command string is produced, invoke `InputController` via a dedicated helper to run that command through the existing pipeline.

- [x] 4.0 Integrate Gen‑AI TTS into pilot readbacks with graceful fallback behavior
  - [x] 4.1 Design and implement an abstraction in `speech.js` (or a new module) that can route readback text either to the existing browser `speechSynthesis` or to a backend `/api/tts` endpoint.
  - [x] 4.2 Implement client-side logic to call `/api/tts` when enhanced TTS is enabled, play back the returned audio in the browser, and fall back to `speechSynthesis` on errors or configuration.
  - [x] 4.3 Define and implement a basic scheme for voice selection (e.g. a small set of presets or voice IDs) that can be passed through to the TTS backend to produce varied pilot voices.
  - [x] 4.4 Ensure that `AircraftCommander` and other callers of `speech_say` remain unchanged in their interface, relying on the new abstraction to decide which TTS path to use.

- [x] 5.0 Implement STT/TTS backend proxy endpoints (Gemini-based) and wire client to them
  - [x] 5.1 Extend the existing Express server structure to add `/api/stt` and `/api/tts` routes, delegating logic to separate modules (e.g., `server/api/stt.js`, `server/api/tts.js`).
  - [x] 5.2 Implement STT proxy logic in `stt.js` to accept audio input from the client, call Gemini's STT API with proper authentication, and return recognized text plus confidence metadata.
  - [x] 5.3 Implement TTS proxy logic in `tts.js` to accept text and voice parameters, call Gemini's TTS API, and stream or return audio in a format suitable for browser playback.
  - [x] 5.4 Add environment-based configuration for Gemini API keys and endpoints, ensuring keys are never exposed to the client and that sensible error messages are returned on misconfiguration.
  - [x] 5.5 Implement robust error handling and logging in the backend for STT/TTS failures (network timeouts, provider errors), returning appropriate HTTP status codes and messages to the client.

- [x] 6.0 Add tests, telemetry, and documentation for the Voice control feature
  - [x] 6.1 Add or extend tests for `InputController` to cover Control Method = Voice behavior, including ignoring keyboard aircraft commands and still accepting system/scope commands.
  - [x] 6.2 Add unit tests for `voice/phraseToCommand.js` and, where feasible, integration-style tests that simulate a full flow from recognized phrase to executed command (mocking STT).
  - [x] 6.3 Add tests for the STT/TTS backend endpoints to validate expected request/response shapes, error cases, and integration with configuration.
  - [x] 6.4 Add basic telemetry or logging hooks (even if just via existing logging) to track usage of Voice mode, counts of accepted/rejected voice commands, and common error reasons.
  - [x] 6.5 Update project documentation (README and/or dedicated docs) to describe the Voice control method, setup requirements for Gemini API keys, and usage guidance for ATC trainees.




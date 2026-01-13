## 1. Introduction / Overview

This feature introduces a third **Control Method = Voice** to the OpenScope ATC simulator, targeted primarily at **air traffic controller trainees** who want to practice realistic spoken phraseology while controlling traffic.

Today, users can:
- Use **Classic** controls – typed commands only, no arrow shortcuts.
- Use **Arrow Keys** – typed commands plus keyboard shortcuts that seed commands in the input (e.g., arrow keys for headings / climbs).

The new **Voice** control method will:
- Let users issue **spoken ATC commands** that are converted into the simulator’s **existing text command syntax** (e.g. voice: “American one two three climb and maintain eight thousand” → `aal123 c 80`).
- Use a **Gen‑AI STT/TTS stack** for higher recognition accuracy (noisy environment, accents) and higher‑quality synthesized pilot readbacks than the browser’s built‑in voices.
- Ensure that when Control Method is set to **Voice**, aircraft control is effectively **voice‑only**, while preserving existing non‑aircraft interactions (pause, timewarp, dialogs).

The goal is to provide a realistic, phraseology-focused training mode that leverages OpenScope’s existing command pipeline, while adding a modern, AI‑powered speech layer.

## 2. Goals

1. **Voice‑only aircraft control mode**  
   When the user selects Control Method = Voice, all aircraft clearances and instructions are issued via voice (Gen‑AI STT), not via keyboard.

2. **Realistic spoken ATC phraseology**  
   Allow trainees to use standard phraseology (climb/descend, headings, speeds, basic clearances) and have those phrases mapped deterministically into existing OpenScope commands.

3. **High‑quality speech recognition and readbacks**  
   Integrate with a Gen‑AI STT/TTS solution to:
   - Improve recognition accuracy in the presence of noise and diverse accents.
   - Improve TTS quality for pilot readbacks compared with browser speech synthesis.

4. **Preserve existing sim behavior and safety**  
   Voice integration must:
   - Reuse the current command pipeline (`InputController` → `CommandParser` → `AircraftCommander`) without changing command grammar.
   - Never silently issue ambiguous or low‑confidence commands; in unclear cases, the system should reject the phrase and prompt the user to “say again” rather than guess.

## 3. User Stories

1. **Voice‑only aircraft control**
   - As an **ATC trainee**, I want to select **Voice** as my Control Method so that all aircraft instructions are issued via speech, forcing me to practice real phraseology instead of typing.

2. **Heading / altitude / speed via phraseology**
   - As an **ATC trainee**, I want to say commands such as “American one two three turn left heading zero niner zero” and have the aircraft turn accordingly, so my spoken commands behave exactly like typed ones.

3. **Departures and approaches via voice**
   - As an **ATC trainee**, I want to clear aircraft for takeoff and approaches by voice (e.g. “American one two three runway one niner left cleared for takeoff”) so I can practice departure and arrival phraseology.

4. **High‑quality pilot readbacks**
   - As an **ATC trainee**, I want to hear natural‑sounding pilot readbacks (e.g. “American one two three, climb and maintain eight thousand”) so that the training environment feels closer to a real radar room.

5. **Safe handling of uncertain recognition**
   - As an **ATC trainee**, I want the sim to reject unclear or incorrectly recognized phrases and ask me to repeat, instead of misinterpreting them into dangerous clearances, so that I can trust the system during training.

## 4. Functional Requirements

### 4.1 Control Method: Voice

1. The **Control Method** setting (currently “Classic” and “Arrow Keys”) must gain a third value: **“Voice”**.
2. When Control Method = **Voice**:
   1. **Arrow‑key shortcuts** for aircraft commands (e.g. seeding `t l`, `t r`, `c`, `d` into the command bar) must be disabled.
   2. **Manually typed aircraft commands** from the keyboard must be ignored/prevented:
      - If the user attempts to type an aircraft command and press ENTER, the system must not execute it as a transmit command.
      - The system may log a message such as “In Voice mode, aircraft commands must be issued via microphone” in the UI log.
   3. **Voice-originated commands** must still be accepted and executed via the existing pipeline.
   4. **System-level commands** (pause, timewarp, switching airports via UI buttons, opening dialogs, toggling SIDs/STARs, etc.) must continue to work from keyboard/mouse as they do today.
   5. **Scope commands**:
      - In the initial version, using typed scope commands (e.g., data block moves, halos) remains allowed; only **aircraft commands** are restricted to voice.
      - This behavior must be clearly documented in the PRD and visible in any user-facing help.

3. When Control Method is **not** Voice (Classic or Arrow Keys), the simulator must behave exactly as it does today (no behavioral changes).

### 4.2 Voice Input and Phrase Mapping

4. The system must support **voice input** that:
   1. Listens for spoken phrases via a microphone when the user activates a “mic” control in the UI.
   2. Streams or sends audio to a Gen‑AI STT service, receiving recognized text.
   3. Normalizes that text (e.g., case, spacing, common homophones) before mapping.

5. A **phrase-to-command adapter** must map recognized phrases into **existing OpenScope command strings**, without modifying the core grammar:
   - Example mappings (not exhaustive):
     1. “CALLSIGN climb and maintain [altitude]” → `CALLSIGN c [hundreds]`.
     2. “CALLSIGN descend and maintain [altitude]” → `CALLSIGN d [hundreds]`.
     3. “CALLSIGN turn left heading [hdg]” → `CALLSIGN t l [hdg]`.
     4. “CALLSIGN turn right heading [hdg]” → `CALLSIGN t r [hdg]`.
     5. “CALLSIGN fly heading [hdg]” → `CALLSIGN fh [hdg]`.
     6. “CALLSIGN reduce speed [spd]” → `CALLSIGN - [spd]`.
     7. “CALLSIGN increase speed [spd]” → `CALLSIGN + [spd]`.
     8. “CALLSIGN cleared for takeoff runway [runway]” → a valid takeoff command sequence (e.g., `CALLSIGN cto` under defined assumptions).
     9. “CALLSIGN cleared ILS runway [runway]” → `CALLSIGN i [runway]`.

6. The adapter must include:
   1. **Callsign normalization**, including:
      - Mapping spoken airline names (e.g. “American”) to ICAO codes (`aal`).
      - Parsing spoken digits (e.g. “one two three”) into numeric flight numbers (`123`).
   2. **Altitude normalization**:
      - Mapping phrases like “two thousand”, “eight thousand”, “flight level one eight zero” into the simulator’s hundreds format (e.g. `20`, `80`, `180`).
   3. **Heading normalization**:
      - Mapping “zero niner zero”, “two seven zero” into three‑digit headings (`090`, `270`) as expected by current commands.
   4. **Speed normalization**:
      - Mapping “two one zero knots” into integers (`210`).

7. The phrase-to-command adapter must be **initially strict**:
   1. Only a defined, documented set of phrase patterns are accepted.
   2. If no pattern matches, the system must:
      - Not execute any command.
      - Provide feedback in the UI log such as “Voice command not understood, say again”.

### 4.3 Injection into Existing Command Pipeline

8. Recognized and successfully mapped commands must be executed via the **existing command pipeline**:
   1. The system must call into the same path that today handles typed commands:
      - `InputController` (command processing)  
      - `CommandParser`  
      - `AircraftCommander`  
      - `UiController.ui_log` and `speech_say`.
   2. There must be **no separate “voice commands” implementation** for aircraft behavior; voice acts only as an alternative way to generate text command strings.

9. When a voice command is executed, the **command bar UI** must:
   1. Display the text form of the command that was executed (e.g. `aal123 c 80`), so trainees can see what the system understood.
   2. Optionally indicate that the command came from voice (e.g. a brief icon or tag), without changing the underlying command parsing.

### 4.4 Gen‑AI STT/TTS Integration

10. **Speech-to-Text (STT)**:
    1. The system must integrate with a Gen‑AI STT provider (e.g., OpenAI, Deepgram, or similar) via a **backend service** (browser → our backend → external STT API):
       - Rationale: keep API keys and rate-limiting logic server-side; avoid exposing credentials to the client.
    2. The backend must expose a simple API to the client:
       - Endpoint shape (conceptual): `POST /api/stt` with audio stream or chunks; response includes recognized text and confidence score.
    3. The client must:
       - Start/stop capture when the mic is toggled.
       - Stream or send audio to the backend and receive recognized phrases.
       - Use only **final (or sufficiently stable) results** for command mapping (not partials).

11. **Text-to-Speech (TTS)**:
    1. The system must integrate with a Gen‑AI TTS provider for **pilot readbacks**:
       - Endpoint shape (conceptual): `POST /api/tts` with text + voice parameters; response is an audio stream or URL.
    2. When Gen‑AI TTS is enabled:
       - `speech_say` (or an equivalent abstraction) should route readback text to the TTS backend instead of browser `speechSynthesis`.
       - The returned audio should be played back in the browser with minimal added latency.
    3. The system should provide a **fallback** to browser `speechSynthesis` if:
       - The TTS backend is unavailable, or
       - The user disables “enhanced” TTS in settings (if such a toggle exists).

12. STT/TTS integration must capture and respect:
    1. **Voice settings** (e.g., different pilot voices) at least at the level of:
       - Distinct voices per aircraft or per airline (if feasible), or
       - A set of predefined voice presets for variety.
    2. **Latency constraints**:
       - Readbacks should start within a tolerable delay (e.g., < 1–2 seconds for typical sentences).

### 4.5 Error Handling and Feedback

13. If microphone access is denied or unavailable:
    1. The system must not attempt to start voice recognition.
    2. A clear message must be displayed in the UI log, e.g., “Microphone access denied; Voice control unavailable”.

14. If the STT service fails (network error, timeout):
    1. The system must stop attempting to parse the current phrase.
    2. Log an error message and optionally show a non-intrusive banner or icon indicating that voice is temporarily unavailable.

15. If a phrase is recognized but the confidence score is below a defined threshold:
    1. The phrase must be rejected (no command executed).
    2. A message should be logged, e.g., “Voice command unclear, say again”.

16. If mapped text forms an invalid OpenScope command (e.g. parser error):
    1. The system must show the same sort of errors as existing typed commands (e.g. “Command not understood”).
    2. No partial or guessed command should be executed.

## 5. Non-Goals (Out of Scope)

1. **Changing the core command grammar**  
   The feature will not modify OpenScope’s command grammar, `CommandParser`, or `AIRCRAFT_COMMAND_MAP`. Voice is an adapter layer only.

2. **Fully automated, AI-driven ATC**  
   The feature will not introduce automated decision-making for route planning or conflict resolution; the human controller remains in charge.

3. **Multi-language support**  
   Initial implementation targets English ATC phraseology only (e.g., en‑US). Other languages or localized phraseology are out of scope for the first version.

4. **Advanced natural language understanding beyond ATC phrases**  
   The system will not attempt to handle arbitrary, free-form conversational commands; only defined ATC patterns are in-scope.

5. **Server scaling & production deployment details**  
   Exact deployments, multi-region failover, and cost optimization for the STT/TTS backend are not specified here; only the functional contract is required.

## 6. Design Considerations (Optional)

1. **UI Mic Toggle**
   - A microphone icon should be added near the command bar (footer) to:
     - Show current state: idle, listening, error.
     - Allow the user to start/stop voice listening explicitly.
   - When Control Method = Voice:
     - The mic icon should be visually prominent (e.g., highlighted) when listening.

2. **Command Bar Behavior**
   - The command bar remains visible:
     - It shows the latest text command executed via voice.
     - Keyboard input for aircraft commands is ignored in Voice mode, but scope/system commands may still be typed.
   - There may be a subtle indicator (e.g. a small mic icon) to show that the last command came from voice input.

3. **Feedback in the Log**
   - All voice-executed commands should appear in the log in the same format as typed commands today, ensuring consistency for trainees reviewing their actions.

## 7. Technical Considerations (Optional)

1. **Injection Point**  
   Voice commands should route through a small helper on `InputController` (e.g. a method that accepts a raw command string) to ensure the same path is used as for typed commands.

2. **Backend Abstraction**  
   The client should not be tightly coupled to any specific STT/TTS provider:
   - The backend API (`/api/stt`, `/api/tts`) should be provider-agnostic.
   - This allows swapping Gen‑AI providers without touching client-side logic.

3. **Security**  
   - API keys for STT/TTS must be stored and used **only on the server**.
   - The client must never expose provider credentials.

4. **Performance**  
   - Consider streaming audio to reduce perceived latency (if compatible with chosen STT provider).
   - Consider caching TTS responses for repeated phrases (e.g., common readbacks) if cost/performance allows.

## 8. Success Metrics

1. **Adoption in training sessions**  
   - % of sessions where Control Method = Voice is selected at least once.

2. **Command correctness**  
   - Ratio of accepted voice commands to rejected/unclear commands.
   - Target: majority of valid, clearly spoken commands are correctly executed without retries.

3. **User satisfaction (qualitative)**  
   - Feedback from ATC trainees/instructors that voice mode feels realistic and usable.

4. **System stability**  
   - No increase in simulator crashes or severe errors attributable to voice integration.

## 9. Open Questions

1. Which specific Gen‑AI STT/TTS provider(s) will be used initially (OpenAI, Deepgram, Azure, etc.)?
USe Gemini
2. What are the exact latency and cost constraints we must respect for training deployments?
3. How many distinct pilot voices are required for a realistic training environment (e.g., per airline, per aircraft, random per flight)?
4. Should there be a settings toggle to fall back to browser speech synthesis for environments without internet connectivity to the TTS backend?
5. Should future iterations extend voice control to scope commands as well, creating a fully voice-driven interface, or should typing remain standard for scope operations?



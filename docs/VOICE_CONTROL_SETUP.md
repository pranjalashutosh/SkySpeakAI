# Voice Control Setup Guide

This guide covers the setup required for the OpenScope Voice Control feature using Gemini AI for Speech-to-Text (STT) and Text-to-Speech (TTS).

## Prerequisites

- Node.js >=18.0.0
- npm >=8.0.0
- Google Gemini API Key

## Getting a Gemini API Key

1. Visit [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Sign in with your Google account
3. Create a new API key
4. Copy the API key for use in the next step

## Configuration

### Environment Variables

Create a `.env` file in the project root with the following content:

```bash
# Gemini API Key for STT/TTS
GEMINI_API_KEY=your_gemini_api_key_here

# Optional: Override default port (default: 3003)
# PORT=3003
```

**Important**: Never commit your `.env` file to version control. It should be listed in `.gitignore`.

### Example Configuration

```bash
# .env
GEMINI_API_KEY=AIzaSyD...your-actual-key...xyz123
PORT=3003
```

## Installation

1. Install dependencies (if not already done):
   ```bash
   npm install
   ```

2. Install additional dependencies for voice control:
   ```bash
   npm install @google/generative-ai multer dotenv
   ```

3. Build the application:
   ```bash
   npm run build:dev
   ```

4. Start the server:
   ```bash
   npm start
   ```

## Using Voice Control

1. Open the application in your browser: `http://localhost:3003`

2. Navigate to **Settings** → **Control Method**

3. Select **Voice** from the dropdown

4. Allow microphone access when prompted by your browser

5. Click the microphone icon in the footer to start/stop listening

6. Speak ATC commands in standard phraseology:
   - "American one twenty three climb and maintain eight thousand"
   - "Delta five five one turn left heading two seven zero"
   - "United twelve cleared for takeoff"

## Features

### Speech-to-Text (STT)
- Captures voice commands via microphone
- Transcribes using Gemini API
- Returns confidence scores
- Automatic error handling and fallback

### Text-to-Speech (TTS)
- Pilot readbacks using Gemini AI voices
- Graceful fallback to browser TTS
- Varied pilot voices for realism
- Automatic error recovery

### Command Recognition
- Supports standard ICAO ATC phraseology
- Recognizes airline callsigns (American, Delta, United, etc.)
- Handles altitude, heading, speed commands
- ILS, routing, and hold commands
- Query commands (say altitude, say heading, etc.)

## Troubleshooting

### Microphone Not Working
- Check browser permissions (address bar icon)
- Ensure HTTPS or localhost
- Try reloading the page

### STT Not Responding
- Verify `GEMINI_API_KEY` is set correctly
- Check browser console for errors
- Ensure network connectivity

### Commands Not Recognized
- Speak clearly and use standard phraseology
- Check UI log for recognition feedback
- Ensure callsign is recognized first

### TTS Fallback
- If Gemini TTS fails, browser TTS is used automatically
- Check console for TTS error messages
- Verify API key and network connectivity

## API Endpoints

### POST /api/stt
Speech-to-Text endpoint

**Request:**
- `Content-Type: multipart/form-data`
- `audio`: Audio file (webm format)
- `language`: Language code (default: en-US)

**Response:**
```json
{
  "text": "recognized text",
  "confidence": 0.95
}
```

### POST /api/tts
Text-to-Speech endpoint

**Request:**
```json
{
  "text": "Text to speak",
  "voice": "voice-name",
  "pitch": 1.0,
  "rate": 1.0,
  "language": "en-US"
}
```

**Response:**
- `Content-Type: audio/wav`
- Audio file stream

## Development Notes

### Current Implementation Status

**Completed:**
- ✅ Voice control UI (microphone toggle button)
- ✅ VoiceController for audio capture
- ✅ Phrase-to-command adapter (75 unit tests)
- ✅ TTS abstraction with fallback
- ✅ Backend API route structure
- ✅ Environment configuration

**Pending:**
- ⏳ Actual Gemini STT API integration (mock endpoint in place)
- ⏳ Actual Gemini TTS API integration (mock endpoint in place)

### Integrating Real Gemini APIs

The current implementation includes placeholder endpoints. To integrate the real Gemini APIs:

1. **STT Integration**: Update `src/assets/scripts/server/api/stt.js`
   - Replace mock response with actual Gemini audio transcription API
   - Handle audio format conversions if needed
   - Map Gemini confidence scores to 0-1 range

2. **TTS Integration**: Update `src/assets/scripts/server/api/tts.js`
   - Replace mock audio with actual Gemini TTS API
   - Handle voice selection mapping
   - Stream or buffer audio response appropriately

3. **Testing**: Once integrated, test with:
   ```bash
   npm test
   npm run build:dev
   npm start
   ```

## Security Considerations

- **Never expose API keys**: Keep them in environment variables
- **Validate inputs**: All API endpoints validate input
- **Rate limiting**: Consider adding rate limiting for production
- **CORS**: Configure CORS if deploying to different domain
- **HTTPS**: Use HTTPS in production for microphone access

## Performance Tips

- Microphone captures in chunks for efficiency
- Audio blobs are limited to reasonable sizes
- TTS audio is cleaned up after playback
- Fallback mechanisms prevent blocking

## Further Reading

- [Google Gemini AI Documentation](https://ai.google.dev/)
- [MDN Web Speech API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API)
- [OpenScope Commands Reference](../documentation/aircraft-commands.md)


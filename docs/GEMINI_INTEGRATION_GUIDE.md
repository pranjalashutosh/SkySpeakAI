# Gemini API Integration Guide - Complete Step-by-Step Instructions

This guide will walk you through integrating Google Gemini API for Speech-to-Text (STT) and Text-to-Speech (TTS) in the OpenScope Voice Control feature.

---

## 📋 Prerequisites Checklist

Before starting, ensure you have:
- ✅ Node.js v18 or higher installed
- ✅ npm installed
- ✅ OpenScope project running (`npm start` works)
- ✅ A Google account
- ✅ Internet connection

---

## 🔑 Step 1: Get Your Gemini API Key

### 1.1 Create API Key

1. **Visit Google AI Studio**:
   - Open your browser and go to: https://aistudio.google.com/app/apikey
   - (Alternative URL: https://makersuite.google.com/app/apikey)

2. **Sign In**:
   - Sign in with your Google account
   - Accept any terms of service if prompted

3. **Create API Key**:
   - Click **"Create API Key"** button
   - Select **"Create API key in new project"** (recommended) or choose an existing project
   - Your API key will be generated (looks like: `AIzaSyD...xyz123`)

4. **Copy Your API Key**:
   - Click the **copy icon** to copy the full API key
   - Keep this window open or save it somewhere temporarily (we'll use it in Step 2)

> ⚠️ **Security Warning**: Never share your API key publicly or commit it to Git!

---

## 🔧 Step 2: Configure Environment Variables

### 2.1 Create .env File

1. **Navigate to your OpenScope project folder**:
   ```bash
   cd C:\skySpeakAI\openscope
   ```

2. **Create a new file called `.env`** in the project root:
   - Right-click in the `openscope` folder → New → Text Document
   - Name it exactly: `.env` (no .txt extension)
   - Or use command line:
     ```powershell
     New-Item -Path .env -ItemType File
     ```

3. **Edit the .env file** and add:
   ```bash
   # Gemini API Key for Voice Control
   GEMINI_API_KEY=paste_your_actual_api_key_here
   
   # Server port (optional, default is 3003)
   PORT=3003
   ```

4. **Replace** `paste_your_actual_api_key_here` with your actual API key from Step 1

5. **Save the file**

### 2.2 Verify .env is Ignored by Git

1. **Check .gitignore file** to ensure `.env` is listed:
   ```bash
   cat .gitignore | Select-String ".env"
   ```

2. If `.env` is NOT in `.gitignore`, add it:
   ```bash
   echo ".env" >> .gitignore
   ```

---

## 🎯 Step 3: Understand Gemini API Capabilities

### Important Note About Gemini API

As of November 2024, Google Gemini API has the following capabilities:

#### ✅ What Gemini CAN Do:
1. **Audio Understanding** (STT-like):
   - Gemini 1.5 Pro and Flash models can understand audio files
   - You send audio + prompt, it returns text description
   - Multimodal input (audio + text prompts)

2. **Text Generation**:
   - Excellent text responses
   - Can be used to process and format transcriptions

#### ❌ What Gemini CANNOT Do (Yet):
1. **Direct TTS**: Gemini doesn't generate audio output (no TTS)
2. **Real-time Streaming**: Audio must be uploaded as files

### Alternative Approach for Full Voice Control:

Since Gemini has limitations, we have **three options**:

**Option A**: **Hybrid Approach (Recommended)**
- Use Gemini for STT (audio understanding)
- Use Google Cloud Text-to-Speech API for TTS
- Or use browser TTS fallback (already implemented)

**Option B**: **Use Google Cloud Speech-to-Text + Text-to-Speech**
- More specialized, production-ready
- Requires Google Cloud account setup
- Higher cost but better quality

**Option C**: **Use Web Speech API (Browser-based)**
- Free, no API keys needed
- Works offline
- Limited accuracy and voice quality

---

## 🚀 Step 4: Implement Gemini STT (Audio Understanding)

### 4.1 Update STT Endpoint

Now I'll guide you through updating the backend to use real Gemini API:

#### Option 1: Using Gemini's Audio Understanding

Replace the mock implementation in `src/assets/scripts/server/api/stt.js` with this real implementation:

```javascript
const express = require('express');
const multer = require('multer');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const fs = require('fs');
const path = require('path');

const router = express.Router();

// Configure multer for handling audio file uploads
const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 10 * 1024 * 1024 // 10MB limit
    }
});

/**
 * Convert audio buffer to base64 for Gemini API
 */
function audioToBase64(buffer, mimeType) {
    return {
        inlineData: {
            data: buffer.toString('base64'),
            mimeType: mimeType
        }
    };
}

/**
 * POST /api/stt
 * Speech-to-Text using Gemini's audio understanding
 */
router.post('/', upload.single('audio'), async (req, res) => {
    try {
        // Validate API key
        const apiKey = process.env.GEMINI_API_KEY;
        if (!apiKey) {
            console.error('GEMINI_API_KEY not configured');
            return res.status(500).json({
                error: 'Speech recognition service not configured',
                text: '',
                confidence: 0
            });
        }

        // Validate audio file
        if (!req.file) {
            return res.status(400).json({
                error: 'No audio file provided',
                text: '',
                confidence: 0
            });
        }

        const audioBuffer = req.file.buffer;
        const mimeType = req.file.mimetype || 'audio/webm';
        const language = req.body.language || 'en-US';

        console.log(`STT request: ${req.file.size} bytes, type: ${mimeType}, language: ${language}`);

        // Check if audio is empty
        if (audioBuffer.length === 0) {
            return res.json({
                text: '',
                confidence: 0,
                error: 'Empty audio file'
            });
        }

        // Initialize Gemini AI
        const genAI = new GoogleGenerativeAI(apiKey);
        const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

        // Prepare audio for Gemini
        const audioPart = audioToBase64(audioBuffer, mimeType);

        // Create a focused prompt for ATC command transcription
        const prompt = `You are transcribing air traffic control (ATC) radio communications. 
Listen to this audio and transcribe EXACTLY what the air traffic controller says.
Output ONLY the transcribed text, nothing else.
Focus on:
- Aircraft callsigns (e.g., "American one twenty three", "Delta five five one")
- Commands (climb, descend, turn, speed, cleared, etc.)
- Numbers (altitudes, headings, speeds)

Transcribed text:`;

        // Call Gemini API
        console.log('Calling Gemini API for audio transcription...');
        const result = await model.generateContent([prompt, audioPart]);
        const response = await result.response;
        const transcribedText = response.text().trim();

        console.log(`Gemini transcription: "${transcribedText}"`);

        // Calculate confidence (Gemini doesn't provide this directly)
        // We'll use a heuristic: longer responses = higher confidence
        // You can enhance this based on response metadata
        const confidence = transcribedText.length > 10 ? 0.9 : 0.7;

        // Check if transcription is empty or generic
        if (!transcribedText || transcribedText.length < 3) {
            return res.json({
                text: '',
                confidence: 0,
                error: 'No speech detected'
            });
        }

        res.json({
            text: transcribedText,
            confidence: confidence
        });

    } catch (error) {
        console.error('STT error:', error);
        
        // Handle specific Gemini API errors
        let errorMessage = 'Speech recognition failed';
        if (error.message.includes('API key')) {
            errorMessage = 'Invalid API key';
        } else if (error.message.includes('quota')) {
            errorMessage = 'API quota exceeded';
        } else if (error.message.includes('audio')) {
            errorMessage = 'Invalid audio format';
        }

        res.status(500).json({
            error: errorMessage,
            text: '',
            confidence: 0,
            details: error.message
        });
    }
});

module.exports = router;
```

#### What This Code Does:
1. ✅ Accepts audio file from client (WebM format)
2. ✅ Converts audio to base64 for Gemini API
3. ✅ Sends audio + specialized ATC prompt to Gemini 1.5 Flash
4. ✅ Gemini "listens" and transcribes the audio
5. ✅ Returns transcribed text to client
6. ✅ Handles errors gracefully

---

## 🔊 Step 5: Handle TTS (Text-to-Speech)

Since Gemini doesn't generate audio, we have two options:

### Option A: Keep Browser TTS (Simplest - Already Implemented)

The current implementation already falls back to browser TTS, which works well for a prototype:

**Advantages**:
- ✅ Already implemented
- ✅ Free
- ✅ No additional API calls
- ✅ Works offline

**Keep this as-is** - no changes needed to `tts.js`

### Option B: Integrate Google Cloud TTS (Production Quality)

If you want higher quality pilot voices, you can integrate Google Cloud Text-to-Speech:

1. **Enable Google Cloud TTS API**:
   - Go to: https://console.cloud.google.com/apis/library/texttospeech.googleapis.com
   - Enable the API
   - Create a service account and download credentials

2. **Install Google Cloud TTS SDK**:
   ```bash
   npm install @google-cloud/text-to-speech --legacy-peer-deps
   ```

3. **Update `tts.js`** with Google Cloud TTS implementation (I can provide this code if you choose this option)

**Recommendation**: Start with Browser TTS (Option A) and upgrade to Cloud TTS later if needed.

---

## 🔨 Step 6: Apply the Code Changes

Now let's apply the real STT implementation:

1. **Open** `src/assets/scripts/server/api/stt.js` in your editor

2. **Replace ALL content** with the code from Step 4.1

3. **Save the file**

4. **Verify the file is saved** by checking the file size changed

---

## 🏗️ Step 7: Rebuild and Test

### 7.1 Stop the Current Server

If your server is still running:
- Press `Ctrl + C` in the terminal where `npm start` is running
- Or close that terminal window

### 7.2 Rebuild the Application

```bash
cd C:\skySpeakAI\openscope
npm run build:dev
```

Wait for the build to complete (should take 10-30 seconds)

### 7.3 Start the Server

```bash
npm start
```

You should see:
```
Server listening on port 3003
```

If you see errors about missing modules, run:
```bash
npm install --legacy-peer-deps
npm start
```

---

## 🧪 Step 8: Test Voice Recognition

### 8.1 Open the Application

1. Open your browser: `http://localhost:3003`
2. Open browser console: `F12` or `Right-click → Inspect → Console`

### 8.2 Enable Voice Control

1. Click **Settings** (gear icon)
2. Select **Control Method** → **Voice**
3. Close settings

### 8.3 Test Microphone

1. Click the **microphone icon** in the footer
2. Browser will ask for microphone permission → Click **Allow**
3. Icon should change to show "listening" state

### 8.4 Speak a Test Command

Speak clearly into your microphone:

**Test Command 1** (Simple altitude command):
```
"American one twenty three climb and maintain eight thousand"
```

**Expected Results**:
- ✅ Console shows: `"STT request: [size] bytes..."`
- ✅ Console shows: `"Calling Gemini API for audio transcription..."`
- ✅ Console shows: `"Gemini transcription: [your text]"`
- ✅ UI log shows the recognized phrase
- ✅ Aircraft AAL123 starts climbing to 8,000 ft
- ✅ Pilot readback plays

**Test Command 2** (Turn command):
```
"Delta five five one turn left heading two seven zero"
```

**Expected Results**:
- ✅ Aircraft DAL551 turns left to heading 270°

### 8.5 Check for Errors

**If nothing happens**:
1. Check browser console for errors
2. Check terminal where `npm start` is running for server logs
3. Verify `.env` file has correct API key
4. Ensure microphone is working (test in another app)

**If you see "Invalid API key"**:
1. Double-check your `GEMINI_API_KEY` in `.env`
2. Ensure no extra spaces or quotes around the key
3. Verify the API key is active in Google AI Studio

**If you see "API quota exceeded"**:
1. Check your usage at: https://aistudio.google.com/app/apikey
2. Gemini has free tier limits (60 requests/minute)
3. Wait a minute and try again

---

## ✅ Step 9: Verification Checklist

Go through this checklist to confirm everything works:

- [ ] `.env` file exists with valid `GEMINI_API_KEY`
- [ ] `npm install` completed successfully
- [ ] `npm run build:dev` completed without errors
- [ ] `npm start` shows server running on port 3003
- [ ] Browser opens `http://localhost:3003` successfully
- [ ] Voice option appears in Settings → Control Method
- [ ] Microphone icon appears in footer
- [ ] Browser grants microphone permission
- [ ] Microphone icon changes state when clicked
- [ ] Speaking a command shows transcription in console
- [ ] UI log shows recognized phrase
- [ ] Aircraft executes the command
- [ ] Pilot readback plays

---

## 🐛 Troubleshooting Guide

### Problem: "GEMINI_API_KEY not configured"

**Solution**:
1. Verify `.env` file exists in project root: `C:\skySpeakAI\openscope\.env`
2. Check file content: `cat .env`
3. Ensure format is exactly: `GEMINI_API_KEY=AIzaSy...`
4. No spaces, no quotes around the key
5. Restart server after changing `.env`

### Problem: Microphone permission denied

**Solution**:
1. Check browser address bar for microphone icon
2. Click it and set to "Allow"
3. Try in Chrome/Edge (best compatibility)
4. Must be on `localhost` or HTTPS
5. Reload page after granting permission

### Problem: "Invalid audio format"

**Solution**:
1. The browser uses WebM format by default
2. This is supported by Gemini
3. If issues persist, check browser console for MediaRecorder errors
4. Try a different browser (Chrome recommended)

### Problem: Commands not recognized after transcription

**Solution**:
1. Check UI log to see what text was transcribed
2. Verify callsign format (e.g., "American one twenty three" not "AAL123")
3. Check `phraseToCommand.js` patterns match your speech
4. Run unit tests: `npm test -- test/voice/phraseToCommand.spec.js`
5. Speak clearly with standard ATC phraseology

### Problem: High latency (slow response)

**Solution**:
1. This is normal - Gemini API takes 2-5 seconds to process audio
2. Consider using smaller audio chunks (reduce recording time)
3. Use `gemini-1.5-flash` model (faster than Pro)
4. Check your internet connection speed

### Problem: API quota exceeded

**Solution**:
1. Free tier has limits (60 requests/minute)
2. Wait 60 seconds between test commands
3. Monitor usage at: https://aistudio.google.com/app/apikey
4. Consider upgrading to paid tier for production use

---

## 📊 Understanding the Flow

Here's what happens when you speak a command:

```
1. User clicks microphone icon
   ↓
2. Browser starts recording audio (MediaRecorder)
   ↓
3. User speaks: "American one twenty three climb and maintain eight thousand"
   ↓
4. Browser stops recording → creates audio blob (WebM format)
   ↓
5. VoiceController sends audio to /api/stt
   ↓
6. Backend receives audio, converts to base64
   ↓
7. Backend calls Gemini API with audio + ATC prompt
   ↓
8. Gemini "listens" and transcribes audio
   ↓
9. Gemini returns: "american one twenty three climb and maintain eight thousand"
   ↓
10. Backend returns JSON: { text: "...", confidence: 0.9 }
   ↓
11. VoiceController receives transcription
   ↓
12. phraseToCommand converts to: "aal123 c 80"
   ↓
13. InputController executes command
   ↓
14. Aircraft climbs to 8,000 ft
   ↓
15. Pilot readback plays via TTS
```

---

## 🎓 Next Steps & Enhancements

Once basic voice control works, consider these enhancements:

### Short Term:
1. **Tune the Gemini prompt** for better ATC-specific transcription
2. **Add confidence threshold filtering** (ignore low confidence results)
3. **Implement retry logic** for failed API calls
4. **Add loading indicators** during transcription

### Medium Term:
1. **Integrate Google Cloud TTS** for better pilot voices
2. **Add voice activity detection** (auto-start/stop recording)
3. **Implement continuous listening mode**
4. **Add command confirmation** before execution

### Long Term:
1. **Multi-language support** (ICAO phraseology in different languages)
2. **Voice profiles** (recognize different controllers)
3. **Command history** and corrections
4. **Real-time streaming** (when Gemini supports it)

---

## 📚 Additional Resources

- **Gemini API Docs**: https://ai.google.dev/docs
- **@google/generative-ai SDK**: https://www.npmjs.com/package/@google/generative-ai
- **OpenScope Voice Control Setup**: `docs/VOICE_CONTROL_SETUP.md`
- **Feature Documentation**: `docs/VOICE_CONTROL_FEATURE_COMPLETE.md`
- **phraseToCommand Tests**: `test/voice/phraseToCommand.spec.js`

---

## 🆘 Getting Help

If you encounter issues not covered in this guide:

1. **Check the logs**:
   - Browser console (F12)
   - Terminal where `npm start` is running

2. **Verify your setup**:
   - Run through the verification checklist (Step 9)
   - Test with a simple command first

3. **Test components individually**:
   - Test Gemini API directly: https://aistudio.google.com
   - Test microphone: https://www.onlinemictest.com
   - Test phraseToCommand: `npm test -- test/voice/phraseToCommand.spec.js`

4. **Common fixes**:
   - Restart server
   - Rebuild: `npm run build:dev`
   - Clear browser cache
   - Try incognito/private mode

---

## ✨ Congratulations!

If you've completed all steps, you now have a fully functional voice-controlled ATC simulator powered by Google Gemini AI! 🎉

**You can now**:
- ✅ Speak ATC commands naturally
- ✅ Control aircraft with your voice
- ✅ Use standard aviation phraseology
- ✅ Get pilot readbacks

Happy controlling! 🛫🎙️


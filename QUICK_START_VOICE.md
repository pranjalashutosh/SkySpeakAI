# Voice Control - Quick Start Guide 🎙️

Get voice control running in **5 minutes**!

---

## 🚀 Quick Setup (5 Steps)

### Step 1: Get API Key (2 minutes)
1. Go to: https://aistudio.google.com/app/apikey
2. Sign in with Google account
3. Click "Create API Key"
4. Copy the key (starts with `AIza...`)

### Step 2: Configure Environment (1 minute)

**Option A - Use Setup Script** (Easiest):
```powershell
cd C:\skySpeakAI\openscope
.\setup-voice-control.ps1
# Enter your API key when prompted
```

**Option B - Manual Setup**:
1. Create file `.env` in `C:\skySpeakAI\openscope\`
2. Add this content:
```bash
GEMINI_API_KEY=your_actual_key_here
PORT=3003
```
3. Replace `your_actual_key_here` with your API key
4. Save the file

### Step 3: Install & Build (1 minute)
```powershell
npm install --legacy-peer-deps
npm run build:dev
```

### Step 4: Start Server (10 seconds)
```powershell
npm start
```
Wait for: `Server listening on port 3003`

### Step 5: Test Voice Control (1 minute)
1. Open: http://localhost:3003
2. Settings → Control Method → **Voice**
3. Click microphone icon → Allow permission
4. Say: **"American one twenty three climb and maintain eight thousand"**
5. ✅ Aircraft should climb!

---

## 📝 Test Commands

Try these commands (speak clearly):

### Altitude
```
"American one twenty three climb and maintain eight thousand"
"Delta five five one descend and maintain flight level two four zero"
```

### Heading
```
"United twelve turn left heading two seven zero"
"Southwest four fifty six fly heading zero nine zero"
```

### Speed
```
"JetBlue seven eighty reduce speed to two hundred fifty"
```

### Takeoff/Landing
```
"American one twenty three cleared for takeoff"
"Delta five five one cleared to land"
```

---

## ✅ Success Indicators

**You'll know it's working when you see:**
- ✅ Terminal shows: `"Calling Gemini API for audio transcription..."`
- ✅ Terminal shows: `"Gemini transcription: [your words]"`
- ✅ UI log shows: `"Voice recognized: [your command]"`
- ✅ Aircraft executes the command
- ✅ Pilot readback plays

---

## 🐛 Troubleshooting

### "GEMINI_API_KEY not configured"
- Check `.env` file exists in project root
- Verify API key format: `GEMINI_API_KEY=AIza...`
- No quotes, no spaces around the key
- Restart server after creating `.env`

### Microphone not working
- Click address bar icon → Allow microphone
- Reload page
- Use Chrome or Edge browser

### Nothing happens when I speak
- Check browser console (F12) for errors
- Verify API key at: https://aistudio.google.com/app/apikey
- Ensure internet connection is working
- Speak loudly and clearly

### "API quota exceeded"
- Free tier: 60 requests/minute
- Wait 60 seconds
- Check usage at: https://aistudio.google.com/app/apikey

---

## 📚 Full Documentation

For detailed information, see:
- **Complete Setup Guide**: `docs/GEMINI_INTEGRATION_GUIDE.md`
- **Feature Documentation**: `docs/VOICE_CONTROL_FEATURE_COMPLETE.md`
- **Technical Setup**: `docs/VOICE_CONTROL_SETUP.md`

---

## 🎯 Expected Flow

```
You speak → Microphone captures → 
Sent to Gemini API → Transcribed → 
Converted to command → Aircraft responds → 
Pilot readback plays
```

**Typical latency**: 2-5 seconds from speaking to aircraft response

---

## 💡 Pro Tips

1. **Speak clearly** using standard ATC phraseology
2. **Say callsigns phonetically**: "American one twenty three" not "AAL123"
3. **Use full numbers**: "eight thousand" not "eight K"
4. **Wait for processing**: Allow 2-5 seconds per command
5. **Check the log**: UI log shows what was recognized

---

## 🆘 Still Need Help?

1. Check terminal logs where `npm start` is running
2. Check browser console (F12)
3. Verify all steps in `docs/GEMINI_INTEGRATION_GUIDE.md`
4. Test Gemini API directly at: https://aistudio.google.com

---

**Ready to fly? 🛫 Let's go!**


const express = require('express');
const multer = require('multer');
const { GoogleGenerativeAI } = require('@google/generative-ai');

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
    const requestId = req.body?.requestId || `stt-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const logPrefix = `[STT ${requestId}]`;

    try {
        // Validate API key
        console.log(`${logPrefix} Incoming STT request`);
        const apiKey = process.env.GEMINI_API_KEY;
        if (!apiKey) {
            console.error('GEMINI_API_KEY not configured');
            return res.status(500).json({
                error: 'Speech recognition service not configured',
                text: '',
                confidence: 0,
                requestId
            });
        }

        // Validate audio file
        if (!req.file) {
            return res.status(400).json({
                error: 'No audio file provided',
                text: '',
                confidence: 0,
                requestId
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
                error: 'Empty audio file',
                requestId
            });
        }

        // Initialize Gemini AI
        const genAI = new GoogleGenerativeAI(apiKey);
        // Use gemini-1.5-flash-latest for low-latency audio transcription
        const model = genAI.getGenerativeModel({ 
            model: 'gemini-2.5-flash',
            generationConfig: {
                temperature: 0.2,     // Lower temperature for faster, more deterministic output
                maxOutputTokens: 100, // Limit response size (ATC commands are short)
                topP: 0.8,
                topK: 40
            }
        });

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
        console.log(`Audio details: ${mimeType}, ${audioBuffer.length} bytes`);
        const geminiStartTime = Date.now();
        
        const result = await model.generateContent([prompt, audioPart]);
        const response = await result.response;
        const geminiDuration = Date.now() - geminiStartTime;
        console.log(`Gemini API responded in ${geminiDuration}ms`);
        console.log('Gemini promptFeedback:', response.promptFeedback);
        console.log('Gemini candidate metadata:', response.candidates?.map((candidate, index) => ({
            index,
            finishReason: candidate.finishReason,
            safetyRatings: candidate.safetyRatings
        })) || []);

        let transcribedText = '';

        try {
            transcribedText = (response.text() || '').trim();
        } catch (textError) {
            console.warn('Gemini response.text() threw, attempting manual extraction', textError);
        }

        if (!transcribedText && response.candidates?.length) {
            const firstCandidate = response.candidates[0];
            const textParts = (firstCandidate.content?.parts || [])
                .filter((part) => typeof part.text === 'string')
                .map((part) => part.text.trim())
                .filter(Boolean);

            transcribedText = textParts.join(' ').trim();
            console.log('Fallback manual candidate extraction result:', transcribedText);
        }

        console.log(`Gemini transcription: "${transcribedText}" (took ${geminiDuration}ms)`);

        // Calculate confidence (Gemini doesn't provide this directly)
        // We'll use a heuristic: longer responses = higher confidence
        // You can enhance this based on response metadata
        const confidence = transcribedText.length > 10 ? 0.9 : 0.7;

        // Check if transcription is empty or generic
        if (!transcribedText || transcribedText.length < 3) {
            return res.json({
                text: '',
                confidence: 0,
                error: 'No speech detected',
                requestId
            });
        }

        const responsePayload = {
            text: transcribedText,
            confidence: confidence,
            requestId
        };
        
        console.log('📤 Sending STT response:', JSON.stringify(responsePayload));
        res.json(responsePayload);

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
            details: error.message,
            requestId
        });
    }
});

module.exports = router;


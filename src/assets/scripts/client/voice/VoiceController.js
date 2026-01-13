/**
 * Voice Controller States
 *
 * @property VOICE_CONTROLLER_STATE
 * @type {Object}
 * @final
 */
export const VOICE_CONTROLLER_STATE = {
    IDLE: 'idle',
    LISTENING: 'listening',
    PROCESSING: 'processing',
    ERROR: 'error'
};

export const VOICE_CONTROLLER_EVENTS = {
    STATE_CHANGE: 'statechange',
    PHRASE: 'phrase',
    ERROR: 'error'
};

const noop = () => {};

function createRequestId(prefix = 'vc'){
    return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

const DEFAULT_OPTIONS = {
    sttEndpoint: '/api/stt',
    language: 'en-US',
    logger: noop,
    mediaConstraints: {
        audio: true
    }
};

const SUPPORTED_EVENTS = [
    VOICE_CONTROLLER_EVENTS.STATE_CHANGE,
    VOICE_CONTROLLER_EVENTS.PHRASE,
    VOICE_CONTROLLER_EVENTS.ERROR
];

/**
 * User-friendly error messages for common voice control issues
 *
 * @property VOICE_ERROR_MESSAGES
 * @type {Object}
 * @final
 */
const VOICE_ERROR_MESSAGES = {
    MIC_UNSUPPORTED: 'Microphone not supported in this browser',
    MIC_PERMISSION_DENIED: 'Microphone access denied - please allow microphone access in browser settings',
    RECORDER_INIT_FAILED: 'Unable to initialize audio recorder',
    RECORDER_ERROR: 'Audio recording error occurred',
    STT_REQUEST_FAILED: 'Speech recognition service unavailable - check network connection',
    STT_TIMEOUT: 'Speech recognition timed out - please try again',
    STT_NO_SPEECH: 'No speech detected - please speak clearly into the microphone',
    STT_LOW_CONFIDENCE: 'Voice command unclear - please repeat'
};

/**
 * VoiceController is responsible for handling microphone access,
 * capturing audio, sending it to the backend STT endpoint,
 * and notifying listeners when a phrase has been recognized.
 *
 * @class VoiceController
 */
export default class VoiceController {
    constructor(options = {}) {
        const mergedOptions = {
            ...DEFAULT_OPTIONS,
            ...options
        };

        this._sttEndpoint = mergedOptions.sttEndpoint;
        this._language = mergedOptions.language;
        this._mediaConstraints = mergedOptions.mediaConstraints;

        this._logger = mergedOptions.logger || noop;
        this._mediaStream = null;
        this._mediaRecorder = null;
        this._recordedChunks = [];
        this._state = VOICE_CONTROLLER_STATE.IDLE;

        this._listeners = {
            statechange: new Set(),
            phrase: new Set(),
            error: new Set()
        };
        this._log('VoiceController initialized', false);
    }

    /**
     * Subscribe to VoiceController events
     *
     * @param {string} eventName
     * @param {Function} handler
     */
    on(eventName, handler) {
        if (!SUPPORTED_EVENTS.includes(eventName) || typeof handler !== 'function') {
            return;
        }

        this._listeners[eventName].add(handler);
    }

    /**
     * Remove VoiceController event subscription
     *
     * @param {string} eventName
     * @param {Function} handler
     */
    off(eventName, handler) {
        if (!SUPPORTED_EVENTS.includes(eventName) || typeof handler !== 'function') {
            return;
        }

        this._listeners[eventName].delete(handler);
    }

    /**
     * Convenience helper to register for phrase recognition events.
     * Returns an unsubscribe function for easy cleanup.
     *
     * @param {Function} handler
     * @returns {Function} unsubscribe
     */
    onPhraseRecognized(handler) {
        if (typeof handler !== 'function') {
            return noop;
        }

        const wrappedHandler = (payload = {}) => handler(payload.text || '', payload.confidence ?? null);

        this.on(VOICE_CONTROLLER_EVENTS.PHRASE, wrappedHandler);

        return () => this.off(VOICE_CONTROLLER_EVENTS.PHRASE, wrappedHandler);
    }

    /**
     * Start listening via the microphone
     *
     * @returns {Promise<void>}
     */
    startListening() {
        if (this._state === VOICE_CONTROLLER_STATE.LISTENING) {
            this._log('Start listegning called , but already in LISTENING state', true);
            return Promise.resolve();
        }

        if (!this._isMicSupported()) {
            this._emitError('MIC_UNSUPPORTED', 'Microphone access is not supported in this browser');

            return Promise.resolve();
        }

        this._log('Requesting microphnoe access');

        return navigator.mediaDevices.getUserMedia(this._mediaConstraints)
            .then((stream) => {
                this._log('Microphone access granted, initializing recorder');
                this._mediaStream = stream;
                this._initializeRecorder();
                this._setState(VOICE_CONTROLLER_STATE.LISTENING);
                this._log('Starting audio recording');
                this._mediaRecorder.start();
            })
            .catch((error) => {
                this._log(`getUSerMedia failed, error: ${error.message}`, true);
                this._emitError('MIC_PERMISSION_DENIED', error.message || 'Microphone permission denied');
            });
    }

    /**
     * Stop listening and process the recorded audio
     */
    stopListening() {
        if (this._state !== VOICE_CONTROLLER_STATE.LISTENING || !this._mediaRecorder) {
            this._log('stopListening called bu recorder is not active');
            return;
        }
        this._log('Stopping recorder for STT processing....');
        this._setState(VOICE_CONTROLLER_STATE.PROCESSING);
        this._mediaRecorder.stop();
    }

    /**
     * Destroy media recorder and listeners
     */
    destroy() {
        this._cleanupRecorder();
        this._listeners.statechange.clear();
        this._listeners.phrase.clear();
        this._listeners.error.clear();
        this._setState(VOICE_CONTROLLER_STATE.IDLE);
    }

    /**
     * Internal helper to create and configure the MediaRecorder
     *
     * @private
     */
    _initializeRecorder() {
        this._recordedChunks = [];

        try {
            this._mediaRecorder = new MediaRecorder(this._mediaStream, {
                mimeType: 'audio/webm'
            });
            this._log('Recorder initialized successfully');
        } catch (error) {
            this._log(`Recorder initialization failed, error: ${error.message}`, true);
            this._emitError('RECORDER_INIT_FAILED', error.message || 'Unable to initialize recorder');
            this._cleanupRecorder();
            return;
        }

        this._mediaRecorder.ondataavailable = (event) => {
            if (event.data && event.data.size > 0) {
                this._log(`ondataavailable: received chunk size=${event.data.size}`);
                this._recordedChunks.push(event.data);
            } else {
                this._log('ondataavailable: received empty chunk', true);
            }
        };

        this._mediaRecorder.onerror = (event) => {
            const msg = event.error ? event.error.message : `Recorder Error`;
            this._log(`Recorder error: ${msg}`, true);
            this._emitError('RECORDER_ERROR', event.error ? event.error.message : 'Recorder error');
            this._cleanupRecorder();
        };

        this._mediaRecorder.onstop = () => {
            const audioBlob = new Blob(this._recordedChunks, { type: 'audio/webm' });
            this._log(`Recorder stopped, audio blob size=${audioBlob.size}`);
            this._cleanupRecorder();

            if (audioBlob.size === 0) {
                this._log('No audio recorded (blob size 0)', true);
                this._emitError('STT_NO_SPEECH', 'No audio recorded');
                setTimeout(() => {
                    this._setState(VOICE_CONTROLLER_STATE.IDLE);
                }, 2000);

                return;
            }

            this._transcribeAudio(audioBlob);
        };
    }

    /**
     * Send recorded audio to the STT backend
     *
     * @param {Blob} audioBlob
     * @returns {Promise<void>}
     * @private
     */
    _transcribeAudio(audioBlob) {
    const requestId = createRequestId('stt');
    this._log(`[${requestId}] Preparing STT request. Blob size=${audioBlob.size}`);

        const formData = new FormData();
        formData.append('audio', audioBlob, 'voice-input.webm');
        formData.append('language', this._language);
        formData.append('requestId', requestId);

        this._log(`[${requestId}] Sending STT POST to ${this._sttEndpoint} (lang=${this._language})`);

        return fetch(this._sttEndpoint, {
            method: 'POST',
            body: formData
        })
            .then((response) => {
                this._log(`[${requestId}] STT response status=${response.status}`);
                if (!response.ok) {
                    throw new Error(`STT request failed with status ${response.status}`);
                }

                return response.json();
            })
            .then((payload) => {
                const {
                    text = '',
                    confidence = null,
                    error } = payload;

                if (error) {
                    this._log(
                        `[${requestId}] STT backend returned error="${error}" (details: ${JSON.stringify(payload)})`,
                        true
                    );
                } else {
                    this._log(
                        `[${requestId}] STT successful. text="${text}", confidence=${confidence}`,
                        false
                    );
                }

                if (text) {
                    // Check for low confidence recognition
                    if (typeof confidence === 'number' && confidence < 0.6) {
                        this._log(`Low confidence (${(confidence * 100).toFixed(0)}%): ${text}`, true);
                    }

                    this._emit('phrase', { text, confidence, requestId });
                } else {
                    this._emitError('STT_NO_SPEECH', 'Voice command not understood');
                }
            })
            .catch((error) => {
                this._log(
                    `[${requestId}] STT fetch error: ${error.message || String(error)}`,
                    true
                );
                this._emitError('STT_REQUEST_FAILED', error.message || 'Failed to transcribe audio');
            })
            .finally(() => {
                this._setState(VOICE_CONTROLLER_STATE.IDLE);
            });
    }

    /**
     * Reset recorder and stream resources
     *
     * @private
     */
    _cleanupRecorder() {
        if (this._mediaRecorder) {
            this._mediaRecorder.ondataavailable = null;
            this._mediaRecorder.onerror = null;
            this._mediaRecorder.onstop = null;
            this._mediaRecorder = null;
        }

        if (this._mediaStream) {
            this._mediaStream.getTracks().forEach((track) => track.stop());
            this._mediaStream = null;
        }

        this._recordedChunks = [];
    }

    /**
     * Emit state changes to listeners
     *
     * @param {string} nextState
     * @private
     */
    _setState(nextState) {
        if (this._state === nextState) {
            return;
        }

        const prevState = this._state;
        this._state = nextState;
        this._log(`State change: ${prevState} -> ${nextState}`);
        this._emit('statechange', this._state);
    }

    /**
     * Simplified event emitter helper
     *
     * @param {string} eventName
     * @param {*} payload
     * @private
     */
    _emit(eventName, payload) {
        if (!SUPPORTED_EVENTS.includes(eventName)) {
            return;
        }
        this._log(`Emitting event "${eventName}" with payload: ${JSON.stringify(payload || {})}`);

        this._listeners[eventName].forEach((handler) => {
            handler(payload);
        });
    }

    /**
     * Emit voice-related errors
     *
     * @param {string} code
     * @param {string} message
     * @private
     */
    _emitError(code, message) {
        const userFacingMessage = VOICE_ERROR_MESSAGES[code] || message || 'Voice control error';

        this._log(`VoiceController error (${code}): ${userFacingMessage}`, true);
        this._setState(VOICE_CONTROLLER_STATE.ERROR);
        this._emit('error', { code, message: userFacingMessage });

        if (message && message !== userFacingMessage) {
            console.warn(`VoiceController error (${code}): ${message}`);
        }
    }

    /**
     * Determine browser support for microphone access
     *
     * @returns {boolean}
     * @private
     */
    _isMicSupported() {
        return typeof navigator !== 'undefined'
            && navigator.mediaDevices
            && typeof navigator.mediaDevices.getUserMedia === 'function';
    }

    /**
     * Log helper
     *
     * @param {string} message
     * @param {boolean} warn
     * @private
     */
    _log(message, warn = false) {
        if (typeof this._logger === 'function') {
            this._logger(message, warn);
        } else if (warn) {
            console.warn(message);
        } else {
            console.log(message);
        }
    }
}


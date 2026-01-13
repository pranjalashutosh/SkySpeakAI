/* eslint-disable no-underscore-dangle, no-unused-vars, no-undef, global-require */
import $ from 'jquery';
import _get from 'lodash/get';
import _has from 'lodash/has';
import EventTracker from './EventTracker';
import { radio_heading, radio_altitude } from './utilities/radioUtilities';
import { STORAGE_KEY } from './constants/storageKeys';
import { SELECTORS } from './constants/selectors';
import {
    VOICES,
    LOWER_PITCH,
    HIGHER_PITCH,
    NORMAL_SPEED,
    FASTER_SPEED
} from './constants/speechConstants';
import { TRACKABLE_EVENT } from './constants/trackableEvents';

/**
 *
 * @function speech_init
 */
export const speech_init = () => {
    prop.speech = {};
    prop.speech.synthesis = window.speechSynthesis;
    prop.speech.enabled = false;

    if (_get(localStorage, STORAGE_KEY.ATC_SPEECH_ENABLED, false) === true) {
        prop.speech.enabled = true;
        $(SELECTORS.DOM_SELECTORS.TOGGLE_SPEECH).addClass(SELECTORS.CLASSNAMES.ACTIVE);
    }
};

/**
 *
 * @function randomizePilotVoice
 */
export const randomizePilotVoice = () => {
    const voice = VOICES[Math.floor(Math.random() * VOICES.length)];
    const pitch = (Math.random() * (LOWER_PITCH - HIGHER_PITCH) + HIGHER_PITCH).toFixed(1);
    const rate = (Math.random() * (NORMAL_SPEED - FASTER_SPEED) + FASTER_SPEED).toFixed(3);

    return {
        voice,
        pitch,
        rate
    };
};

/**
 * Convert sentence parts to text
 *
 * @private
 * @function _sentenceToText
 * @param {Array} sentence - Array of sentence parts with type and content
 * @returns {string} - The text to be spoken
 */
const _sentenceToText = (sentence) => {
    let textToSay = '';

    for (let i = 0; i < sentence.length; i++) {
        const singleSentence = sentence[i];

        switch (singleSentence.type) {
            case 'callsign':
                textToSay += ` ${singleSentence.content.getRadioCallsign()} `;
                break;
            case 'altitude':
                textToSay += ` ${radio_altitude(singleSentence.content)} `;
                break;
            case 'speed': case 'heading':
                textToSay += ` ${radio_heading(singleSentence.content)} `;
                break;
            case 'text':
                textToSay += ` ${singleSentence.content} `;
                break;
            default:
                break;
        }
    }

    return textToSay.trim();
};

/**
 * Speak text using browser's built-in SpeechSynthesis API
 *
 * @private
 * @function _speakWithBrowserTTS
 * @param {string} text - The text to speak
 * @param {Object} pilotVoice - Voice parameters (voice, pitch, rate)
 */
const _speakWithBrowserTTS = (text, pilotVoice) => {
    if (!prop.speech.synthesis) {
        return;
    }

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    utterance.voice = prop.speech.synthesis.getVoices().filter((voice) => {
        return voice.name === pilotVoice.voice;
    })[0];
    utterance.rate = pilotVoice.rate;
    utterance.pitch = pilotVoice.pitch;

    prop.speech.synthesis.speak(utterance);
};

/**
 * Speak text using Gen-AI TTS backend with fallback to browser TTS
 *
 * @private
 * @function _speakWithGenAITTS
 * @param {string} text - The text to speak
 * @param {Object} pilotVoice - Voice parameters (voice, pitch, rate)
 * @returns {Promise<void>}
 */
const _speakWithGenAITTS = (text, pilotVoice) => {
    const ttsEndpoint = '/api/tts';
    const requestBody = {
        text,
        voice: pilotVoice.voice,
        pitch: parseFloat(pilotVoice.pitch),
        rate: parseFloat(pilotVoice.rate),
        language: 'en-US'
    };

    return fetch(ttsEndpoint, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(requestBody)
    })
        .then((response) => {
            if (!response.ok) {
                throw new Error(`TTS request failed with status ${response.status}`);
            }

            return response.blob();
        })
        .then((audioBlob) => {
            // Create an audio element and play the returned audio
            const audioUrl = URL.createObjectURL(audioBlob);
            const audio = new Audio(audioUrl);

            return new Promise((resolve, reject) => {
                audio.onended = () => {
                    URL.revokeObjectURL(audioUrl);
                    resolve();
                };
                audio.onerror = () => {
                    URL.revokeObjectURL(audioUrl);
                    reject(new Error('Audio playback failed'));
                };

                audio.play().catch(reject);
            });
        })
        .catch((error) => {
            console.warn('Gen-AI TTS failed, falling back to browser TTS:', error.message);
            // Fallback to browser TTS
            _speakWithBrowserTTS(text, pilotVoice);
        });
};

/**
 * Speak a sentence using TTS
 *
 * Routes to either Gen-AI TTS or browser TTS based on configuration.
 * Gen-AI TTS is used when available and falls back to browser TTS on errors.
 *
 * @function speech_say
 * @param {Array} sentence - Array of sentence parts with type and content
 * @param {Object} pilotVoice - Voice parameters (voice, pitch, rate)
 * @param {boolean} [useGenAITTS=false] - Whether to attempt Gen-AI TTS (defaults to false for now)
 */
export const speech_say = (sentence, pilotVoice, useGenAITTS = false) => {
    if (!prop.speech.enabled || !prop.speech.synthesis) {
        return;
    }

    const text = _sentenceToText(sentence);

    if (!text) {
        return;
    }

    // Route to appropriate TTS engine
    if (useGenAITTS) {
        _speakWithGenAITTS(text, pilotVoice);
    } else {
        _speakWithBrowserTTS(text, pilotVoice);
    }
};

/**
 *
 * @function speech_toggle
 */
export const speech_toggle = () => {
    const $speechToggleElement = $(SELECTORS.DOM_SELECTORS.TOGGLE_SPEECH);
    prop.speech.enabled = !prop.speech.enabled;

    if (!prop.speech.enabled) {
        prop.speech.synthesis.cancel();
    }

    $speechToggleElement.toggleClass(SELECTORS.CLASSNAMES.ACTIVE);

    localStorage[STORAGE_KEY.ATC_SPEECH_ENABLED] = prop.speech.enabled;
    const hasClass = $speechToggleElement.hasClass(SELECTORS.CLASSNAMES.ACTIVE);

    EventTracker.recordEvent(TRACKABLE_EVENT.OPTIONS, 'speech', `${hasClass}`);
};

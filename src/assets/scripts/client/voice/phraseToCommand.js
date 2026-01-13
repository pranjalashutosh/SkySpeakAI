/**
 * Phrase-to-Command Adapter
 * 
 * Maps recognized ATC phraseology to OpenScope simulator commands.
 * Handles natural language voice input and converts it to the text-based
 * command format expected by the InputController/CommandParser.
 *
 * @module phraseToCommand
 */

/**
 * Common ATC phrase patterns
 * 
 * Matches spoken ATC commands to their command templates
 * Pattern format: {regex, commandTemplate, description}
 */
const ATC_PHRASE_PATTERNS = [
    // Altitude commands
    {
        pattern: /climb (?:and )?maintain (.+)/i,
        commandTemplate: 'c {alt}',
        description: 'Climb to altitude'
    },
    {
        pattern: /descend (?:and )?maintain (.+)/i,
        commandTemplate: 'd {alt}',
        description: 'Descend to altitude'
    },
    {
        pattern: /maintain (?:flight level )?(.+)/i,
        commandTemplate: 'c {alt}',
        description: 'Maintain altitude'
    },
    {
        pattern: /expedite (?:climb|descent)/i,
        commandTemplate: 'c {alt} ex',
        description: 'Expedite altitude change'
    },

    // Heading commands
    {
        pattern: /turn (?:left|right) (?:heading )?(.+)/i,
        commandTemplate: 't {dir} {hdg}',
        description: 'Turn to heading'
    },
    {
        pattern: /fly heading (.+)/i,
        commandTemplate: 't {hdg}',
        description: 'Fly heading'
    },
    {
        pattern: /fly (?:runway )?(?:present )?heading/i,
        commandTemplate: 'fph',
        description: 'Fly present heading'
    },

    // Speed commands
    {
        pattern: /(?:reduce|decrease) speed (?:to )?(.+?)(?:\s*knots)?$/i,
        commandTemplate: 'speed {spd}',
        description: 'Reduce speed'
    },
    {
        pattern: /(?:increase|accelerate) speed (?:to )?(.+?)(?:\s*knots)?$/i,
        commandTemplate: 'speed {spd}',
        description: 'Increase speed'
    },

    // ILS/Approach commands (must come before general "cleared" pattern)
    {
        pattern: /(?:cleared|cleared for) (?:the )?(?:ils|ILS) (?:approach )?(?:runway )?(.+)/i,
        commandTemplate: 'ils {rwy}',
        description: 'Cleared ILS approach'
    },

    // Route commands (must come before general "cleared" pattern)
    {
        pattern: /cleared (?:as )?filed/i,
        commandTemplate: 'caf',
        description: 'Cleared as filed'
    },
    {
        pattern: /proceed direct (?:to )?(\w+)/i,
        commandTemplate: 'd {fix}',
        description: 'Direct to fix'
    },

    // Takeoff/Landing commands
    {
        pattern: /(?:cleared for|cleared to) takeoff/i,
        commandTemplate: 'to',
        description: 'Cleared for takeoff'
    },
    {
        pattern: /(?:cleared|cleared to land)/i,
        commandTemplate: 'land',
        description: 'Cleared to land'
    },
    {
        pattern: /taxi (?:to )?runway (\w+)/i,
        commandTemplate: 'taxi {rwy}',
        description: 'Taxi to runway'
    },

    // Hold commands
    {
        pattern: /hold (?:at )?(\w+)/i,
        commandTemplate: 'hold {fix}',
        description: 'Hold at fix'
    },

    // Query commands
    {
        pattern: /say altitude/i,
        commandTemplate: 'sa',
        description: 'Say altitude'
    },
    {
        pattern: /say heading/i,
        commandTemplate: 'sh',
        description: 'Say heading'
    },
    {
        pattern: /say (?:indicated )?(?:air)?speed/i,
        commandTemplate: 'si',
        description: 'Say speed'
    },

    // Squawk commands
    {
        pattern: /squawk (.+)/i,
        commandTemplate: 'sq {sqwk}',
        description: 'Set squawk code'
    }
];

/**
 * Common airline spoken names mapped to ICAO codes
 * These are the most common US airlines for initial implementation
 */
const AIRLINE_SPOKEN_TO_ICAO = {
    'american': 'aal',
    'delta': 'dal',
    'united': 'ual',
    'southwest': 'swa',
    'alaska': 'asa',
    'jetblue': 'jbu',
    'spirit': 'nks',
    'frontier': 'fft',
    'allegiant': 'gy',
    'hawaiian': 'hal',
    'air canada': 'aca',
    'westjet': 'wja',
    'british': 'baw',
    'speedbird': 'baw',
    'lufthansa': 'dlh',
    'emirates': 'uae',
    'qantas': 'qfa',
    'virgin': 'vir',
    'fedex': 'fdx',
    'ups': 'ups'
};

/**
 * Normalize callsign from spoken form to simulator format
 * 
 * Examples:
 * - "American one twenty three" -> "aal123"
 * - "Delta five five one" -> "dal551"
 * - "United flight twelve" -> "ual12"
 *
 * @param {string} spokenCallsign - The spoken callsign phrase
 * @returns {string|null} - Normalized callsign or null if invalid
 */
export function normalizeCallsign(spokenCallsign) {
    if (!spokenCallsign || typeof spokenCallsign !== 'string') {
        return null;
    }

    const cleaned = spokenCallsign.trim().toLowerCase();
    
    // Pattern to split airline and flight number
    // Try to find the airline name (1-3 words) followed by optional "flight" and then numbers
    // We need to try matching against known airlines first
    let icaoCode = null;
    let numberPart = null;
    
    // Try each known airline (sorted by length, longest first to avoid partial matches)
    const sortedAirlines = Object.keys(AIRLINE_SPOKEN_TO_ICAO).sort((a, b) => b.length - a.length);
    
    for (const airlineName of sortedAirlines) {
        const airlinePattern = new RegExp(`^${airlineName}\\s+(?:flight\\s+)?(.+)$`, 'i');
        const match = cleaned.match(airlinePattern);
        
        if (match) {
            icaoCode = AIRLINE_SPOKEN_TO_ICAO[airlineName];
            numberPart = match[1];
            break;
        }
    }
    
    // If no known airline matched, try to extract a 3-letter ICAO code
    if (!icaoCode) {
        const fallbackMatch = cleaned.match(/^(\w{3})\s+(?:flight\s+)?(.+)$/);
        if (fallbackMatch) {
            icaoCode = fallbackMatch[1];
            numberPart = fallbackMatch[2];
        } else {
            return null;
        }
    }

    // Normalize the flight number portion
    const flightNumber = normalizeFlightNumber(numberPart);
    
    if (!flightNumber) {
        return null;
    }

    return `${icaoCode}${flightNumber}`;
}

/**
 * Convert spoken numbers to digits
 * 
 * Examples:
 * - "one twenty three" -> "123"
 * - "five five one" -> "551"
 * - "twelve" -> "12"
 *
 * @param {string} spokenNumber - Spoken number phrase
 * @returns {string|null} - Digit string or null if invalid
 */
export function normalizeFlightNumber(spokenNumber) {
    if (!spokenNumber || typeof spokenNumber !== 'string') {
        return null;
    }

    const cleaned = spokenNumber.trim().toLowerCase();
    
    // Single digit word-to-digit mapping
    const singleDigitWords = {
        'zero': '0', 'oh': '0',
        'one': '1',
        'two': '2', 'to': '2',
        'three': '3', 'tree': '3',
        'four': '4', 'for': '4',
        'five': '5', 'fife': '5',
        'six': '6',
        'seven': '7',
        'eight': '8',
        'nine': '9', 'niner': '9'
    };

    // Compound numbers (teens, tens, hundreds)
    const compoundWords = {
        'ten': '10',
        'eleven': '11',
        'twelve': '12',
        'thirteen': '13',
        'fourteen': '14',
        'fifteen': '15',
        'sixteen': '16',
        'seventeen': '17',
        'eighteen': '18',
        'nineteen': '19',
        'twenty': '20',
        'thirty': '30',
        'forty': '40',
        'fifty': '50',
        'sixty': '60',
        'seventy': '70',
        'eighty': '80',
        'ninety': '90',
        'hundred': '100'
    };

    // If already all digits, return it
    if (/^\d+$/.test(cleaned)) {
        return cleaned;
    }

    // Split into words
    const words = cleaned.split(/\s+/);
    let result = '';
    let i = 0;

    // Check if this looks like digit-by-digit reading (common in aviation)
    // e.g. "five five one" where all words are single digits
    const allSingleDigits = words.every(word => singleDigitWords.hasOwnProperty(word));
    
    if (allSingleDigits) {
        // Digit-by-digit mode: just concatenate
        return words.map(word => singleDigitWords[word]).join('');
    }

    // Otherwise, handle compound numbers like "one twenty three" = "123"
    while (i < words.length) {
        const word = words[i];
        
        // Check for compound numbers first
        if (compoundWords[word]) {
            const compoundValue = parseInt(compoundWords[word], 10);
            
            // Check if next word is a single digit to add (e.g., "twenty one" = "21")
            if (i + 1 < words.length && singleDigitWords.hasOwnProperty(words[i + 1])) {
                result += (compoundValue + parseInt(singleDigitWords[words[i + 1]], 10)).toString();
                i += 2;
            } else {
                result += compoundWords[word];
                i++;
            }
        } else if (singleDigitWords[word]) {
            result += singleDigitWords[word];
            i++;
        } else {
            i++;
        }
    }

    return result || null;
}

/**
 * Normalize altitude from spoken form to simulator format
 * 
 * Simulator uses hundreds of feet (drop last two zeros)
 * Examples:
 * - "eight thousand" -> "80"
 * - "flight level two eight zero" -> "280"
 * - "one zero thousand" -> "100"
 *
 * @param {string} spokenAltitude - Spoken altitude phrase
 * @returns {string|null} - Normalized altitude or null if invalid
 */
export function normalizeAltitude(spokenAltitude) {
    if (!spokenAltitude || typeof spokenAltitude !== 'string') {
        return null;
    }

    // Strip trailing punctuation that STT might add
    const cleaned = spokenAltitude.trim().toLowerCase().replace(/[.,!?;]+$/g, '');
    
    // Handle "flight level XXX" format
    // Flight levels are read digit-by-digit: "flight level two eight zero" = FL280
    const flMatch = cleaned.match(/flight\s+level\s+(.+)/);
    if (flMatch) {
        const flNumber = normalizeFlightNumber(flMatch[1]);
        // Flight level is already in hundreds, so return as-is
        return flNumber;
    }

    // Handle "X thousand" format
    // "eight thousand" = 8000ft = "80" (hundreds)
    // "one zero thousand" = 10,000ft = "100" (hundreds)
    const thousandMatch = cleaned.match(/(.+?)\s+thousand/);
    if (thousandMatch) {
        const number = normalizeFlightNumber(thousandMatch[1]);
        if (number) {
            // If it's already 2+ digits (like "10" from "one zero"), multiply by 10
            // If it's 1 digit (like "8" from "eight"), multiply by 10
            return (parseInt(number, 10) * 10).toString();
        }
    }

    // Handle "X hundred" format
    const hundredMatch = cleaned.match(/(.+?)\s+hundred/);
    if (hundredMatch) {
        const number = normalizeFlightNumber(hundredMatch[1]);
        return number;
    }

    // Try direct number conversion
    const directNumber = normalizeFlightNumber(cleaned);
    if (directNumber && directNumber.length >= 2) {
        return directNumber;
    }

    return null;
}

/**
 * Normalize heading from spoken form to simulator format
 * 
 * Simulator expects 3-digit heading (001-360)
 * Examples:
 * - "two seven zero" -> "270"
 * - "zero nine zero" -> "090"
 * - "three six zero" -> "360"
 *
 * @param {string} spokenHeading - Spoken heading phrase
 * @returns {string|null} - Normalized heading or null if invalid
 */
export function normalizeHeading(spokenHeading) {
    if (!spokenHeading || typeof spokenHeading !== 'string') {
        return null;
    }

    // Strip trailing punctuation that STT might add
    const cleaned = spokenHeading.trim().toLowerCase().replace(/[.,!?;]+$/g, '');
    const number = normalizeFlightNumber(cleaned);
    
    if (!number) {
        return null;
    }

    const heading = parseInt(number, 10);
    
    // Validate heading range
    if (heading < 1 || heading > 360) {
        return null;
    }

    // Pad to 3 digits
    return heading.toString().padStart(3, '0');
}

/**
 * Normalize speed from spoken form to simulator format
 * 
 * Simulator expects integer knots
 * Examples:
 * - "two hundred fifty" -> "250"
 * - "one eight zero" -> "180"
 *
 * @param {string} spokenSpeed - Spoken speed phrase
 * @returns {string|null} - Normalized speed or null if invalid
 */
export function normalizeSpeed(spokenSpeed) {
    if (!spokenSpeed || typeof spokenSpeed !== 'string') {
        return null;
    }

    // Strip trailing "knots" and punctuation that STT might add
    const cleaned = spokenSpeed.trim().toLowerCase().replace(/\s*knots?\s*$/g, '').replace(/[.,!?;]+$/g, '');
    
    // Handle "X hundred Y" format for speeds like "two hundred fifty" = 250
    const hundredWithOnesMatch = cleaned.match(/^(.+?)\s+hundred\s+(.+)$/);
    if (hundredWithOnesMatch) {
        const hundreds = normalizeFlightNumber(hundredWithOnesMatch[1]);
        const ones = normalizeFlightNumber(hundredWithOnesMatch[2]);
        if (hundreds && ones) {
            const speed = parseInt(hundreds, 10) * 100 + parseInt(ones, 10);
            if (speed >= 60 && speed <= 500) {
                return speed.toString();
            }
        }
    }
    
    // Handle "X hundred" format for speeds like "two hundred" = 200
    const hundredMatch = cleaned.match(/^(.+?)\s+hundred$/);
    if (hundredMatch) {
        const hundreds = normalizeFlightNumber(hundredMatch[1]);
        if (hundreds) {
            const speed = parseInt(hundreds, 10) * 100;
            if (speed >= 60 && speed <= 500) {
                return speed.toString();
            }
        }
    }
    
    const number = normalizeFlightNumber(cleaned);
    
    if (!number) {
        return null;
    }

    const speed = parseInt(number, 10);
    
    // Basic validation (reasonable speed range)
    if (speed < 60 || speed > 500) {
        return null;
    }

    return speed.toString();
}

/**
 * Convert recognized phrase to simulator command
 * 
 * @param {string} recognizedPhrase - The phrase recognized by STT
 * @returns {{command: string|null, confidence: string}} - Command string and confidence level
 */
export function phraseToCommand(recognizedPhrase) {
    if (!recognizedPhrase || typeof recognizedPhrase !== 'string') {
        return { command: null, confidence: 'no-match' };
    }

    const cleaned = recognizedPhrase.trim().toLowerCase();
    console.log('[phraseToCommand] Raw input:', recognizedPhrase);
    console.log('[phraseToCommand] Cleaned input:', cleaned);
    
    // Extract callsign from the beginning of the phrase
    // Typical format: "American one twenty three climb and maintain eight thousand"
    const parts = cleaned.split(/(?:,\s*|\s+(?:climb|descend|turn|fly|maintain|cleared|proceed|hold|say|squawk|taxi|reduce|increase|accelerate|decrease))/i);
    
    if (parts.length < 1) {
        return { command: null, confidence: 'no-match' };
    }

    const callsignPart = parts[0];
    const commandPart = cleaned.substring(callsignPart.length).trim();
    
    console.log('[phraseToCommand] Callsign part:', callsignPart);
    console.log('[phraseToCommand] Command part:', commandPart);
    // Normalize the callsign
    const callsign = normalizeCallsign(callsignPart);
    
    console.log('[phraseToCommand] Normalized Callsign:', callsign);

    if (!callsign) {
        console.log('[phraseToCommand] callsign normalization failed');
        return { command: null, confidence: 'invalid-callsign' };
    }

    // Match command part against patterns
    for (const { pattern, commandTemplate, description } of ATC_PHRASE_PATTERNS) {
        const match = commandPart.match(pattern);
        
        if (match) {
            console.log('[phraseToCommand] Command pattern matched:', description);
            console.log('[phraseToCommand] Command template:', commandTemplate);
            console.log('[phraseToCommand] Match:', match);

            let command = commandTemplate;
            
            // Replace placeholders with extracted values
            if (match[1]) {
                console.log('[phraseToCommand] Match[1]:', match[1]);
                // Determine what type of value we have and normalize accordingly
                if (command.includes('{alt}')) {
                    const alt = normalizeAltitude(match[1]);
                    console.log('[phraseToCommand] Normalized Altitude:', alt);
                    if (!alt) continue;
                    command = command.replace('{alt}', alt);
                } else if (command.includes('{hdg}')) {
                    const hdg = normalizeHeading(match[1]);
                    console.log('[phraseToCommand] Normalized Heading:', hdg);
                    if (!hdg) continue;
                    command = command.replace('{hdg}', hdg);
                } else if (command.includes('{spd}')) {
                    const spd = normalizeSpeed(match[1]);
                    if (!spd) continue;
                    command = command.replace('{spd}', spd);
                } else if (command.includes('{fix}')) {
                    // Direct replacement for fixes
                    command = command.replace('{fix}', match[1].toUpperCase());
                } else if (command.includes('{rwy}')) {
                    // Runway numbers can be spoken: "two five right" = "25R"
                    const rwyText = match[1].trim();
                    let rwyNum = normalizeFlightNumber(rwyText.replace(/\s*(left|right|center).*$/i, ''));
                    const rwyDir = rwyText.match(/(left|right|center)/i);
                    if (rwyNum) {
                        if (rwyDir) {
                            rwyNum += rwyDir[1][0].toUpperCase(); // L, R, or C
                        }
                        command = command.replace('{rwy}', rwyNum);
                    } else {
                        command = command.replace('{rwy}', rwyText.toUpperCase());
                    }
                } else if (command.includes('{sqwk}')) {
                    // Squawk codes are 4-digit numbers spoken digit-by-digit
                    const sqwk = normalizeFlightNumber(match[1]);
                    if (!sqwk || sqwk.length !== 4) continue;
                    command = command.replace('{sqwk}', sqwk);
                }
            }
            
            // Handle direction for turns
            if (command.includes('{dir}')) {
                const dir = commandPart.includes('left') ? 'l' : 'r';
                command = command.replace('{dir}', dir);
            }
            
            // Build final command with callsign
            const finalCommand = `${callsign} ${command}`;
            console.log('[phraseToCommand] Final command:', finalCommand);
            return { command: finalCommand, confidence: 'high' };
        }
    }
    console.log('[phraseToCommand] No pattern match');
    return { command: null, confidence: 'no-pattern-match' };
}

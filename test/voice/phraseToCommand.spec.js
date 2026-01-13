import ava from 'ava';

import {
    normalizeCallsign,
    normalizeFlightNumber,
    normalizeAltitude,
    normalizeHeading,
    normalizeSpeed,
    phraseToCommand
} from '../../src/assets/scripts/client/voice/phraseToCommand';

// ============================================================================
// normalizeFlightNumber() tests
// ============================================================================

ava('.normalizeFlightNumber() returns null when passed null', (t) => {
    const result = normalizeFlightNumber(null);

    t.is(result, null);
});

ava('.normalizeFlightNumber() returns null when passed undefined', (t) => {
    const result = normalizeFlightNumber(undefined);

    t.is(result, null);
});

ava('.normalizeFlightNumber() returns null when passed empty string', (t) => {
    const result = normalizeFlightNumber('');

    t.is(result, null);
});

ava('.normalizeFlightNumber() converts "one twenty three" to "123"', (t) => {
    const result = normalizeFlightNumber('one twenty three');

    t.is(result, '123');
});

ava('.normalizeFlightNumber() converts "five five one" to "551"', (t) => {
    const result = normalizeFlightNumber('five five one');

    t.is(result, '551');
});

ava('.normalizeFlightNumber() converts "twelve" to "12"', (t) => {
    const result = normalizeFlightNumber('twelve');

    t.is(result, '12');
});

ava('.normalizeFlightNumber() converts "twenty one" to "21"', (t) => {
    const result = normalizeFlightNumber('twenty one');

    t.is(result, '21');
});

ava('.normalizeFlightNumber() handles "niner" as "9"', (t) => {
    const result = normalizeFlightNumber('niner');

    t.is(result, '9');
});

ava('.normalizeFlightNumber() handles "fife" as "5"', (t) => {
    const result = normalizeFlightNumber('fife');

    t.is(result, '5');
});

ava('.normalizeFlightNumber() handles "tree" as "3"', (t) => {
    const result = normalizeFlightNumber('tree');

    t.is(result, '3');
});

ava('.normalizeFlightNumber() returns digit string unchanged', (t) => {
    const result = normalizeFlightNumber('123');

    t.is(result, '123');
});

// ============================================================================
// normalizeCallsign() tests
// ============================================================================

ava('.normalizeCallsign() returns null when passed null', (t) => {
    const result = normalizeCallsign(null);

    t.is(result, null);
});

ava('.normalizeCallsign() returns null when passed undefined', (t) => {
    const result = normalizeCallsign(undefined);

    t.is(result, null);
});

ava('.normalizeCallsign() returns null when passed empty string', (t) => {
    const result = normalizeCallsign('');

    t.is(result, null);
});

ava('.normalizeCallsign() converts "American one twenty three" to "aal123"', (t) => {
    const result = normalizeCallsign('American one twenty three');

    t.is(result, 'aal123');
});

ava('.normalizeCallsign() converts "Delta five five one" to "dal551"', (t) => {
    const result = normalizeCallsign('Delta five five one');

    t.is(result, 'dal551');
});

ava('.normalizeCallsign() converts "United twelve" to "ual12"', (t) => {
    const result = normalizeCallsign('United twelve');

    t.is(result, 'ual12');
});

ava('.normalizeCallsign() handles "flight" keyword: "American flight one twenty three"', (t) => {
    const result = normalizeCallsign('American flight one twenty three');

    t.is(result, 'aal123');
});

ava('.normalizeCallsign() converts "Southwest one two three" to "swa123"', (t) => {
    const result = normalizeCallsign('Southwest one two three');

    t.is(result, 'swa123');
});

ava('.normalizeCallsign() converts "Air Canada five five one" to "aca551"', (t) => {
    const result = normalizeCallsign('Air Canada five five one');

    t.is(result, 'aca551');
});

ava('.normalizeCallsign() converts "Speedbird two three four" to "baw234"', (t) => {
    const result = normalizeCallsign('Speedbird two three four');

    t.is(result, 'baw234');
});

ava('.normalizeCallsign() handles case insensitivity', (t) => {
    const result = normalizeCallsign('AMERICAN ONE TWO THREE');

    t.is(result, 'aal123');
});

ava('.normalizeCallsign() returns null for unrecognized airline', (t) => {
    const result = normalizeCallsign('Fake Airline one two three');

    t.is(result, null);
});

// ============================================================================
// normalizeAltitude() tests
// ============================================================================

ava('.normalizeAltitude() returns null when passed null', (t) => {
    const result = normalizeAltitude(null);

    t.is(result, null);
});

ava('.normalizeAltitude() returns null when passed undefined', (t) => {
    const result = normalizeAltitude(undefined);

    t.is(result, null);
});

ava('.normalizeAltitude() returns null when passed empty string', (t) => {
    const result = normalizeAltitude('');

    t.is(result, null);
});

ava('.normalizeAltitude() converts "eight thousand" to "80"', (t) => {
    const result = normalizeAltitude('eight thousand');

    t.is(result, '80');
});

ava('.normalizeAltitude() converts "one zero thousand" to "100"', (t) => {
    const result = normalizeAltitude('one zero thousand');

    t.is(result, '100');
});

ava('.normalizeAltitude() converts "three thousand" to "30"', (t) => {
    const result = normalizeAltitude('three thousand');

    t.is(result, '30');
});

ava('.normalizeAltitude() converts "flight level two eight zero" to "280"', (t) => {
    const result = normalizeAltitude('flight level two eight zero');

    t.is(result, '280');
});

ava('.normalizeAltitude() converts "flight level one eight zero" to "180"', (t) => {
    const result = normalizeAltitude('flight level one eight zero');

    t.is(result, '180');
});

ava('.normalizeAltitude() handles "hundred" format', (t) => {
    const result = normalizeAltitude('eighty hundred');

    t.is(result, '80');
});

// ============================================================================
// normalizeHeading() tests
// ============================================================================

ava('.normalizeHeading() returns null when passed null', (t) => {
    const result = normalizeHeading(null);

    t.is(result, null);
});

ava('.normalizeHeading() returns null when passed undefined', (t) => {
    const result = normalizeHeading(undefined);

    t.is(result, null);
});

ava('.normalizeHeading() returns null when passed empty string', (t) => {
    const result = normalizeHeading('');

    t.is(result, null);
});

ava('.normalizeHeading() converts "two seven zero" to "270"', (t) => {
    const result = normalizeHeading('two seven zero');

    t.is(result, '270');
});

ava('.normalizeHeading() converts "zero nine zero" to "090"', (t) => {
    const result = normalizeHeading('zero nine zero');

    t.is(result, '090');
});

ava('.normalizeHeading() converts "three six zero" to "360"', (t) => {
    const result = normalizeHeading('three six zero');

    t.is(result, '360');
});

ava('.normalizeHeading() pads single digit to "00X"', (t) => {
    const result = normalizeHeading('five');

    t.is(result, '005');
});

ava('.normalizeHeading() pads two digits to "0XX"', (t) => {
    const result = normalizeHeading('ninety');

    t.is(result, '090');
});

ava('.normalizeHeading() returns null for heading > 360', (t) => {
    const result = normalizeHeading('three seven zero');

    t.is(result, null);
});

ava('.normalizeHeading() returns null for heading < 1', (t) => {
    const result = normalizeHeading('zero');

    t.is(result, null);
});

// ============================================================================
// normalizeSpeed() tests
// ============================================================================

ava('.normalizeSpeed() returns null when passed null', (t) => {
    const result = normalizeSpeed(null);

    t.is(result, null);
});

ava('.normalizeSpeed() returns null when passed undefined', (t) => {
    const result = normalizeSpeed(undefined);

    t.is(result, null);
});

ava('.normalizeSpeed() returns null when passed empty string', (t) => {
    const result = normalizeSpeed('');

    t.is(result, null);
});

ava('.normalizeSpeed() converts "two hundred fifty" to "250"', (t) => {
    const result = normalizeSpeed('two hundred fifty');

    t.is(result, '250');
});

ava('.normalizeSpeed() converts "one eight zero" to "180"', (t) => {
    const result = normalizeSpeed('one eight zero');

    t.is(result, '180');
});

ava('.normalizeSpeed() strips "knots" keyword', (t) => {
    const result = normalizeSpeed('two hundred fifty knots');

    t.is(result, '250');
});

ava('.normalizeSpeed() returns null for speed < 60', (t) => {
    const result = normalizeSpeed('fifty');

    t.is(result, null);
});

ava('.normalizeSpeed() returns null for speed > 500', (t) => {
    const result = normalizeSpeed('six hundred');

    t.is(result, null);
});

// ============================================================================
// phraseToCommand() tests
// ============================================================================

ava('.phraseToCommand() returns null command when passed null', (t) => {
    const result = phraseToCommand(null);

    t.is(result.command, null);
    t.is(result.confidence, 'no-match');
});

ava('.phraseToCommand() returns null command when passed undefined', (t) => {
    const result = phraseToCommand(undefined);

    t.is(result.command, null);
    t.is(result.confidence, 'no-match');
});

ava('.phraseToCommand() returns null command when passed empty string', (t) => {
    const result = phraseToCommand('');

    t.is(result.command, null);
    t.is(result.confidence, 'no-match');
});

// Altitude commands

ava('.phraseToCommand() converts climb command: "American one twenty three climb and maintain eight thousand"', (t) => {
    const result = phraseToCommand('American one twenty three climb and maintain eight thousand');

    t.is(result.command, 'aal123 c 80');
    t.is(result.confidence, 'high');
});

ava('.phraseToCommand() converts descend command: "Delta five five one descend and maintain flight level two four zero"', (t) => {
    const result = phraseToCommand('Delta five five one descend and maintain flight level two four zero');

    t.is(result.command, 'dal551 d 240');
    t.is(result.confidence, 'high');
});

ava('.phraseToCommand() converts maintain altitude command', (t) => {
    const result = phraseToCommand('United twelve maintain flight level one eight zero');

    t.is(result.command, 'ual12 c 180');
    t.is(result.confidence, 'high');
});

// Heading commands

ava('.phraseToCommand() converts turn left command: "American one twenty three turn left heading two seven zero"', (t) => {
    const result = phraseToCommand('American one twenty three turn left heading two seven zero');

    t.is(result.command, 'aal123 t l 270');
    t.is(result.confidence, 'high');
});

ava('.phraseToCommand() converts turn right command: "Delta five five one turn right heading zero nine zero"', (t) => {
    const result = phraseToCommand('Delta five five one turn right heading zero nine zero');

    t.is(result.command, 'dal551 t r 090');
    t.is(result.confidence, 'high');
});

ava('.phraseToCommand() converts fly heading command', (t) => {
    const result = phraseToCommand('United twelve fly heading one eight zero');

    t.is(result.command, 'ual12 t 180');
    t.is(result.confidence, 'high');
});

ava('.phraseToCommand() converts fly present heading command', (t) => {
    const result = phraseToCommand('American one twenty three fly present heading');

    t.is(result.command, 'aal123 fph');
    t.is(result.confidence, 'high');
});

// Speed commands

ava('.phraseToCommand() converts reduce speed command', (t) => {
    const result = phraseToCommand('American one twenty three reduce speed to two hundred fifty');

    t.is(result.command, 'aal123 speed 250');
    t.is(result.confidence, 'high');
});

ava('.phraseToCommand() converts increase speed command', (t) => {
    const result = phraseToCommand('Delta five five one increase speed to two hundred');

    t.is(result.command, 'dal551 speed 200');
    t.is(result.confidence, 'high');
});

// Takeoff/Landing commands

ava('.phraseToCommand() converts takeoff clearance', (t) => {
    const result = phraseToCommand('American one twenty three cleared for takeoff');

    t.is(result.command, 'aal123 to');
    t.is(result.confidence, 'high');
});

ava('.phraseToCommand() converts landing clearance', (t) => {
    const result = phraseToCommand('Delta five five one cleared to land');

    t.is(result.command, 'dal551 land');
    t.is(result.confidence, 'high');
});

// ILS commands

ava('.phraseToCommand() converts ILS clearance', (t) => {
    const result = phraseToCommand('American one twenty three cleared ILS runway two five right');

    t.is(result.command, 'aal123 ils 25R');
    t.is(result.confidence, 'high');
});

// Route commands

ava('.phraseToCommand() converts proceed direct command', (t) => {
    const result = phraseToCommand('American one twenty three proceed direct to SEAVU');

    t.is(result.command, 'aal123 d SEAVU');
    t.is(result.confidence, 'high');
});

ava('.phraseToCommand() converts cleared as filed', (t) => {
    const result = phraseToCommand('American one twenty three cleared as filed');

    t.is(result.command, 'aal123 caf');
    t.is(result.confidence, 'high');
});

// Hold commands

ava('.phraseToCommand() converts hold command', (t) => {
    const result = phraseToCommand('American one twenty three hold at SEAVU');

    t.is(result.command, 'aal123 hold SEAVU');
    t.is(result.confidence, 'high');
});

// Query commands

ava('.phraseToCommand() converts say altitude command', (t) => {
    const result = phraseToCommand('American one twenty three say altitude');

    t.is(result.command, 'aal123 sa');
    t.is(result.confidence, 'high');
});

ava('.phraseToCommand() converts say heading command', (t) => {
    const result = phraseToCommand('American one twenty three say heading');

    t.is(result.command, 'aal123 sh');
    t.is(result.confidence, 'high');
});

ava('.phraseToCommand() converts say speed command', (t) => {
    const result = phraseToCommand('American one twenty three say indicated airspeed');

    t.is(result.command, 'aal123 si');
    t.is(result.confidence, 'high');
});

// Squawk commands

ava('.phraseToCommand() converts squawk command', (t) => {
    const result = phraseToCommand('American one twenty three squawk 1200');

    t.is(result.command, 'aal123 sq 1200');
    t.is(result.confidence, 'high');
});

// Error cases

ava('.phraseToCommand() returns invalid-callsign for unrecognized airline', (t) => {
    const result = phraseToCommand('FakeAirline one two three climb and maintain eight thousand');

    t.is(result.command, null);
    t.is(result.confidence, 'invalid-callsign');
});

ava('.phraseToCommand() returns no-pattern-match for unsupported command', (t) => {
    const result = phraseToCommand('American one twenty three do something random');

    t.is(result.command, null);
    t.is(result.confidence, 'no-pattern-match');
});

ava('.phraseToCommand() handles case insensitivity', (t) => {
    const result = phraseToCommand('AMERICAN ONE TWENTY THREE CLIMB AND MAINTAIN EIGHT THOUSAND');

    t.is(result.command, 'aal123 c 80');
    t.is(result.confidence, 'high');
});


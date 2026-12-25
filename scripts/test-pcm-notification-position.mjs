import test from 'node:test';
import assert from 'node:assert/strict';
import {avoidOverlap} from '../src/pcm/ui/notification-position.js';

const home = {left: 668, top: 120, width: 312, height: 60};
const box = (left, top, width = 56, height = 104) => ({left, top, width, height, right: left + width, bottom: top + height});

test('stays in the corner when the balloon is elsewhere or hidden', () => {
    assert.equal(avoidOverlap(home, box(10, 60), 800), null);
    assert.equal(avoidOverlap(home, box(924, 500), 800), null);
    assert.equal(avoidOverlap(home, box(0, 0, 0, 0), 800), null);
});

test('moves below the balloon group when they overlap', () => {
    assert.deepEqual(avoidOverlap(home, box(924, 60), 800), {left: 668, top: 174});
});

test('moves above when there is no room below', () => {
    assert.deepEqual(avoidOverlap(home, box(924, 150), 300), {left: 668, top: 80});
});

test('moves beside when there is room neither below nor above', () => {
    assert.deepEqual(avoidOverlap(home, box(924, 60), 220), {left: 602, top: 120});
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { rideGap } from '../../src/planner/ui/draw/belts.ts';

test('itens na esteira: mais vazão, mais juntos, dentro dos limites', () => {
  assert.ok(rideGap(30) >= rideGap(240) && rideGap(240) > rideGap(480));
  assert.equal(rideGap(2400), rideGap(480));
  assert.equal(rideGap(null), rideGap(480));
  assert.ok(Number.isFinite(rideGap(0.001)));
});

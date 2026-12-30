/* Starting a trip to another map */
import { S } from '../audio/sounds.js';
import { AREAS, area, setTrip, setTripTo, setTripVia, trip, tripTo, tripVia } from '../core/state.js';

export function startTrip(n, via) {
  if (trip > 0 || n === area || !AREAS[n]) return;
  setTripTo(n);
  setTripVia(via || 'truck');
  setTrip(3.2);
  tripSound();
}
export function tripSound() {
  tripVia === 'truck' ? S.truck() : tripVia === 'teleport' ? S.zap() : tripVia === 'tunnel' ? S.crawl() : S.step(true);
}

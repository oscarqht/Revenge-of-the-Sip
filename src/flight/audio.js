import { Vector3 } from 'three';

const PILOT_ENGINES = {
  sirocco: { rate: 1.12, cutoff: 1250, gain: 0.09 },
  mistral: { rate: 1.30, cutoff: 1850, gain: 0.08 },
  zonda: { rate: 0.90, cutoff: 790, gain: 0.11 },
};
const HEAVY_SHIPS = new Set(['hollow-crown', 'harmattan', 'portcullis']);

export function createFlightAudio(sounds) {
  const Audio = window.AudioContext || window.webkitAudioContext;
  const available = Boolean(Audio);
  const right = new Vector3(), direction = new Vector3(), relative = new Vector3();
  let context, music, pilot, exhaust, flyby, cruiser, carrier, ignition, impact;
  let flying = false, muted = false, boosting = false, nextMix = 0, nextIgnition = 0, nextBump = 0;

  async function decode(url) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Audio request failed (${response.status})`);
    return context.decodeAudioData(await response.arrayBuffer());
  }

  function loop(buffer, output, rate = 1, offset = 0) {
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.playbackRate.value = rate;
    source.connect(output);
    source.start(0, offset);
    return source;
  }

  function track(level) {
    const gain = context.createGain();
    gain.gain.value = level;
    gain.connect(context.destination);
    return gain;
  }

  function engine(buffer, rate, cutoff, offset = 0) {
    const gain = track(0), filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    const panner = context.createStereoPanner();
    filter.connect(panner).connect(gain);
    const source = loop(buffer, filter, rate, offset);
    return { rate: source.playbackRate, cutoff: filter.frequency, pan: panner.pan, level: gain.gain };
  }

  function oneShot(buffer, level, rate) {
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = rate;
    source.connect(track(level));
    source.start();
  }

  function bump(closing) {
    if (!impact || !flying || muted || context.state !== 'running' || context.currentTime < nextBump) return;
    // One rebound can produce several contacts on adjacent frames.
    nextBump = context.currentTime + 0.5;
    const strength = Math.min(1, closing / 200);
    oneShot(impact, 0.14 + 0.3 * strength, 1.15 - 0.2 * strength);
  }

  function updatePilot(player, cockpit, now) {
    const profile = PILOT_ENGINES[player.kind];
    const thrust = player.braking ? 0 : player.power;
    const speed = player.speed / player.how.top;
    if (player.boosting && !boosting && ignition && now >= nextIgnition) {
      oneShot(ignition, cockpit ? 0.25 : 0.36, profile.rate);
      nextIgnition = now + 0.75;
    }
    boosting = player.boosting;
    if (pilot) {
      const load = 0.55 * thrust + 0.45 * speed + (boosting ? 0.35 : 0);
      pilot.level.setTargetAtTime(profile.gain + 0.092 * load, now, 0.13);
      pilot.rate.setTargetAtTime(profile.rate * (0.76 + 0.38 * load), now, 0.16);
      pilot.cutoff.setTargetAtTime(profile.cutoff * (0.54 + load) * (cockpit ? 0.46 : 1), now, 0.14);
    }
    if (exhaust) {
      exhaust.level.setTargetAtTime(0.055 * speed + (boosting ? 0.15 : 0), now, boosting ? 0.07 : 0.24);
      exhaust.rate.setTargetAtTime(profile.rate * (0.58 + speed * 0.48), now, 0.18);
      exhaust.cutoff.setTargetAtTime(cockpit ? 880 : 2600 + 2200 * speed, now, 0.1);
    }
  }

  // Keep one voice per class, even in a formation of hundreds of ships.
  function updateCapitals(player, capitals, now) {
    let nearCruiser, nearCarrier, cruiserGap = 680, carrierGap = 1100;
    for (const ship of capitals) {
      const gap = Math.max(0, ship.pos.distanceTo(player.pos) - ship.radius);
      if (HEAVY_SHIPS.has(ship.id)) {
        if (gap < carrierGap) { nearCarrier = ship; carrierGap = gap; }
      } else if (gap < cruiserGap) {
        nearCruiser = ship;
        cruiserGap = gap;
      }
    }
    cruiser.level.setTargetAtTime(0.19 * (1 - cruiserGap / 680) ** 2, now, 0.27);
    carrier.level.setTargetAtTime(0.29 * (1 - carrierGap / 1100) ** 2, now, 0.35);
    if (nearCruiser) cruiser.pan.setTargetAtTime(0.63 * direction.subVectors(nearCruiser.pos, player.pos).normalize().dot(right), now, 0.2);
    if (nearCarrier) carrier.pan.setTargetAtTime(0.45 * direction.subVectors(nearCarrier.pos, player.pos).normalize().dot(right), now, 0.28);
  }

  function updateFlyby(player, craft, cockpit, now) {
    let nearest, distanceSq = 210 ** 2;
    for (const ship of craft) {
      if (ship.away) continue;
      const d = ship.pos.distanceToSquared(player.pos);
      if (d < distanceSq) { distanceSq = d; nearest = ship; }
    }
    if (!nearest) {
      flyby.level.setTargetAtTime(0, now, 0.09);
      return 0;
    }
    direction.subVectors(nearest.pos, player.pos).normalize();
    relative.subVectors(nearest.vel, player.vel);
    const closing = -relative.dot(direction);
    const proximity = 1 - Math.sqrt(distanceSq) / 210;
    const strength = proximity ** 2 * Math.min(1, relative.length() / 170);
    // Compress the Doppler range so head-on passes still have an audible tail.
    flyby.rate.setTargetAtTime(1.04 + 0.52 * Math.tanh(closing / 220), now, 0.04);
    flyby.pan.setTargetAtTime(0.94 * direction.dot(right), now, 0.035);
    flyby.cutoff.setTargetAtTime(700 + (cockpit ? 1550 : 6900) * proximity, now, 0.055);
    flyby.level.setTargetAtTime(0.48 * strength, now, 0.05);
    return strength;
  }

  function updateEngines({ player, traffic }, camera, cockpit) {
    if (!flying || muted || context?.state !== 'running') return;
    const now = context.currentTime;
    if (now < nextMix && player.boosting === boosting) return;
    nextMix = now + 0.04;
    right.setFromMatrixColumn(camera.matrixWorld, 0);
    updatePilot(player, cockpit, now);
    if (carrier) updateCapitals(player, traffic.large, now);
    const pass = flyby ? updateFlyby(player, traffic.craft, cockpit, now) : 0;
    const duck = Math.max(boosting ? 0.21 : 0, 0.34 * pass);
    music.gain.setTargetAtTime(0.49 * (1 - duck), now, duck ? 0.06 : 0.38);
  }

  function sync() {
    if (!available) return;
    if (!flying || muted) {
      if (context) void context.suspend().catch(() => {});
      return;
    }
    if (!context) {
      try { context = new Audio(); } catch { return; }
      const report = (error) => console.warn('Flight audio could not load:', error);
      music = track(0.49);
      void decode(sounds.scoreUrl).then((buffer) => loop(buffer, music)).catch(report);
      void decode(sounds.engineUrl).then((buffer) => {
        pilot = engine(buffer, 1, 1250);
      }).catch(report);
      void decode(sounds.capitalUrl).then((buffer) => {
        cruiser = engine(buffer, 1.16, 690, 1.5);
        carrier = engine(buffer, 0.87, 420, 3);
      }).catch(report);
      void decode(sounds.washUrl).then((buffer) => {
        exhaust = engine(buffer, 0.8, 3200);
        flyby = engine(buffer, 1, 4200, 2);
      }).catch(report);
      void decode(sounds.ignitionUrl).then((buffer) => { ignition = buffer; }).catch(report);
      if (sounds.impactUrl) void decode(sounds.impactUrl).then((buffer) => { impact = buffer; }).catch(report);
    }
    void context.resume().catch(() => {});
  }

  return {
    available,
    bump,
    play(on) { flying = on; sync(); },
    mute(on) { muted = on; sync(); },
    retry() { if (flying && !muted && context?.state === 'suspended') sync(); },
    updateEngines,
  };
}

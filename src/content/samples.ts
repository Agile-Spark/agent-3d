import { assembleFrame } from "../player/frame";
import { createInitialState, reducePlayer } from "../player/reducer";
import type { Frame } from "../types/contract";

export function sampleReadyFrame(): Frame {
  return assembleFrame(createInitialState("S0"));
}

export function sampleS0At32s(): Frame {
  let state = reducePlayer(createInitialState("S0"), { type: "send" });
  state = reducePlayer(state, { type: "pause" });
  state = reducePlayer(state, { type: "seek", atMs: 32000 });
  return assembleFrame(state);
}

export function sampleS1Waiting(): Frame {
  let state = reducePlayer(createInitialState("S1"), { type: "send" });
  state = reducePlayer(state, { type: "pause" });
  state = reducePlayer(state, { type: "seek", atMs: 17000 });
  return assembleFrame(state);
}

export function sampleS0Ended(): Frame {
  let state = reducePlayer(createInitialState("S0"), { type: "send" });
  state = reducePlayer(state, { type: "pause" });
  state = reducePlayer(state, { type: "seek", atMs: 90000 });
  return assembleFrame(state);
}

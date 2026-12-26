export async function runJutestUserCode(userFunction, ...args) {
  return await userFunction(...args);
}

let BOUNDARY_FRAME_PATTERN = new RegExp(`^\\s+at (async )?${runJutestUserCode.name} `);
let NODE_INTERNAL_FRAME_PATTERN = /^\s+at (.+ \(|async )?node:internal\//;

export function trimStackFrames(frames) {
  let boundaryIndex = frames.findIndex(frame => BOUNDARY_FRAME_PATTERN.test(frame));
  let userFrames = boundaryIndex === -1 ? frames : frames.slice(0, boundaryIndex);

  return userFrames.filter(frame => !NODE_INTERNAL_FRAME_PATTERN.test(frame));
}

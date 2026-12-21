export async function runJutestUserCode(userFunction, ...args) {
  return await userFunction(...args);
}

let BOUNDARY_FRAME_PATTERN = new RegExp(`^\\s+at (async )?${runJutestUserCode.name} `);

export function trimStackFrames(frames) {
  let boundaryIndex = frames.findIndex(frame => BOUNDARY_FRAME_PATTERN.test(frame));
  return boundaryIndex === -1 ? frames : frames.slice(0, boundaryIndex);
}

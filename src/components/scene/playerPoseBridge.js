// Ponts mutables minimalistes (0 allocation, 0 setState) entre PlayerController (useFrame) et le HUD
export const playerPose = {
  x: 0,
  z: 14.2,
  yaw: 0,
}

export const renderMetrics = {
  gl: null,
  calls: 0,
  fps: 60,
  frameCount: 0,
  lastSampleAt: 0,
}

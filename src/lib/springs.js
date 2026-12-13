// Apple WWDC "Designing Fluid Interfaces" spring presets & momentum math

export const SPRING_UI = {
  type: 'spring',
  bounce: 0,
  duration: 0.36,
};

export const SPRING_SHEET = {
  type: 'spring',
  bounce: 0.14,
  duration: 0.32,
};

export const SPRING_POPOVER = {
  type: 'spring',
  bounce: 0,
  duration: 0.24,
};

// Apple's exact exponential-decay momentum projection (Designing Fluid Interfaces)
export function projectMomentum(initialVelocityPxPerSec, decelerationRate = 0.992) {
  return ((initialVelocityPxPerSec / 1000) * decelerationRate) / (1 - decelerationRate);
}

// Apple's progressive rubber-band resistance at boundaries
export function rubberband(overshoot, dimension = 240, constant = 0.55) {
  return (overshoot * dimension * constant) / (dimension + constant * Math.abs(overshoot));
}

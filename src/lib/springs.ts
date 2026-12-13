// Apple WWDC "Designing Fluid Interfaces" spring presets & momentum math

export const SPRING_UI = {
  type: 'spring' as const,
  bounce: 0,
  duration: 0.36,
};

export const SPRING_SHEET = {
  type: 'spring' as const,
  bounce: 0.14,
  duration: 0.32,
};

export const SPRING_POPOVER = {
  type: 'spring' as const,
  bounce: 0,
  duration: 0.24,
};

// Apple's exact exponential-decay momentum projection (Designing Fluid Interfaces)
export function projectMomentum(initialVelocityPxPerSec: number, decelerationRate = 0.992): number {
  return ((initialVelocityPxPerSec / 1000) * decelerationRate) / (1 - decelerationRate);
}

// Apple's progressive rubber-band resistance at boundaries
export function rubberband(overshoot: number, dimension = 240, constant = 0.55): number {
  return (overshoot * dimension * constant) / (dimension + constant * Math.abs(overshoot));
}

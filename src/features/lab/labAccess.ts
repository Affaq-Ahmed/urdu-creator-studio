import { labAutomationEnabled } from './automation';

/**
 * The M0 lab is the device-test harness (D1–D13), never product navigation. It is available in
 * development builds, in release builds bundled with `EXPO_PUBLIC_M0_LAB=1` (the M4 device
 * acceptance builds) and whenever the simulator automation is compiled in. Production builds
 * set neither flag, so the lab is unreachable there.
 */
export function labAvailable(
  dev: boolean = __DEV__,
  labFlag: string | undefined = process.env.EXPO_PUBLIC_M0_LAB,
  automation: boolean = labAutomationEnabled(),
): boolean {
  return dev || labFlag === '1' || automation;
}

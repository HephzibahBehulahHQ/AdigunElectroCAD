import { describe, expect, it } from 'vitest';
import { initialMotorStarter, stepMotorStarter } from './motorStarterLogic';
describe('ideal motor-starter landing study', () => {
  it('starts only with supply and a closed stop contact', () => {
    expect(stepMotorStarter(initialMotorStarter, 'start').running).toBe(true);
    expect(stepMotorStarter({ ...initialMotorStarter, supply: false }, 'start').running).toBe(false);
    expect(stepMotorStarter({ ...initialMotorStarter, stopOpen: true }, 'start').running).toBe(false);
  });
  it('holds after the momentary start command and stops on a stop command', () => {
    const running = stepMotorStarter(initialMotorStarter, 'start');
    expect(running.running).toBe(true);
    expect(stepMotorStarter(running, 'stop').running).toBe(false);
    expect(stepMotorStarter(stepMotorStarter(running, 'stop'), 'stop-contact').running).toBe(false);
  });
  it('does not restart automatically when supply returns', () => {
    const running = stepMotorStarter(initialMotorStarter, 'start');
    const lost = stepMotorStarter(running, 'supply');
    expect(lost).toEqual({ supply: false, stopOpen: false, running: false });
    expect(stepMotorStarter(lost, 'supply')).toEqual(initialMotorStarter);
  });
  it('drops the coil when Stop opens and requires a new Start after restoring Stop', () => {
    const open = stepMotorStarter(stepMotorStarter(initialMotorStarter, 'start'), 'stop-contact');
    expect(open.running).toBe(false);
    const restored = stepMotorStarter(open, 'stop-contact');
    expect(restored).toEqual(initialMotorStarter);
    expect(stepMotorStarter(restored, 'start').running).toBe(true);
  });
  it('resets faults without mutating its input', () => {
    const fault = { supply: false, stopOpen: true, running: false };
    expect(stepMotorStarter(fault, 'reset')).toEqual(initialMotorStarter);
    expect(fault).toEqual({ supply: false, stopOpen: true, running: false });
  });
  it('does not revive an invalid energised state when an interlock is restored', () => {
    expect(stepMotorStarter({ supply: false, stopOpen: false, running: true }, 'supply').running).toBe(false);
    expect(stepMotorStarter({ supply: true, stopOpen: true, running: true }, 'stop-contact').running).toBe(false);
  });

});

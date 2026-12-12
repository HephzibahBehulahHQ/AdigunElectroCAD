/** Ideal seal-in control logic, deliberately separate from a real circuit solver. */
export type MotorStarterState = { supply: boolean; stopOpen: boolean; running: boolean };
export type MotorStarterAction = 'start' | 'stop' | 'supply' | 'stop-contact' | 'reset';
export const initialMotorStarter: MotorStarterState = { supply: true, stopOpen: false, running: false };
export function stepMotorStarter(state: MotorStarterState, action: MotorStarterAction): MotorStarterState {
  let next = { ...state, running: state.running && state.supply && !state.stopOpen };
  if (action === 'reset') return { ...initialMotorStarter };
  if (action === 'start') next.running = state.supply && !state.stopOpen;
  if (action === 'stop') next.running = false;
  if (action === 'supply') next.supply = !state.supply;
  if (action === 'stop-contact') next.stopOpen = !state.stopOpen;
  if (!next.supply || next.stopOpen) next.running = false;
  return next;
}

// Shapes of the battle engine's data. Checked by `npm run typecheck` (see jsconfig.json).
export type Side = 'carthage' | 'rome';
export type UnitType = 'heavyInf' | 'lineInf' | 'heavyCav' | 'lightCav' | 'elephant' | 'general' | 'phalanx' | 'hypaspists' | 'companions' | 'thessalians' | 'archers' | 'slingers' | 'javelins' | 'persianHorse' | 'chariots' | 'horseArchers' | 'camels';
export type ScenarioId = 'cannae' | 'trebia' | 'trasimene' | 'zama' | 'pharsalus' | 'chaeronea' | 'granicus' | 'issus' | 'gaugamela' | 'tyre' | 'persianGate' | 'jaxartes' | 'hydaspes';
export type UnitState = 'ok' | 'routing' | 'dead';

/** An order is plain data so it can be logged and replayed exactly. */
export type Order =
  | { type: 'move'; x: number; y: number }
  | { type: 'path'; pts: [number, number][]; i?: number }
  | { type: 'charge'; target: string }
  | { type: 'hold' }
  | { type: 'face'; a: number }
  | { type: 'withdraw'; left: number }
  | { type: 'rally'; target: string }
  | { type: 'recall' }
  /** A legend ability, cast by your general (Mythical General mode). `from`: the tick an Oracle's Foresight was cast at. */
  | { type: 'ability'; id: string; target?: string; x?: number; y?: number; from?: number };

/** How a battle was started; kept on the battle so replays and rewinds rebuild it exactly. */
export interface BattleOpts {
  scenario?: string; seed?: number; aiOff?: boolean;
  /** Mythical General: your general's name, your legend abilities, the ground your approach led to, your
   *  army (by role), how much the enemy has grown, your army's fatigue and your wounds. */
  name?: string; legend?: string[]; ground?: string; army?: any[]; enemyScale?: number; fatigue?: number; wounds?: number;
}

export interface LogEntry { tick: number; unit: string; order: Order }
export interface SetupEntry { id: string; x: number; y: number; a: number; hidden: boolean }

export interface Unit {
  id: string; name: string; side: Side; type: UnitType;
  x: number; y: number; a: number; w: number; d: number;
  men: number; maxMen: number; morale: number; fatigue: number; hp: number;
  state: UnitState; order: any; pending: { at: number; order: any }[];
  hidden: boolean; seen: boolean; [extra: string]: any;
}

export interface Battle {
  tick: number; t: number; units: Unit[]; byId: Record<string, Unit>;
  events: { tick: number; t: number; text: string; kind: string; key: string | null }[];
  over: null | { win: boolean; reason: string };
  log: LogEntry[]; setup: SetupEntry[]; seed: number; aiOff: boolean;
  rng: () => number; rallyReadyTick: number; logCursor?: number; [extra: string]: any;
}

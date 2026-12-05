import { resizePlayers, roles, validTeamCount } from './randomizer.mjs';

const key = 'mlbb-team-randomizer:v1';

export function initialState() {
  const count = 4;
  return { count, players: resizePlayers([], count), teams: null, mode: 'team', screen: 'setup' };
}

export function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (!saved || !validTeamCount(saved.count)) return initialState();
    const count = Number(saved.count);
    const players = resizePlayers(saved.players, count);
    const validRoster = Array.isArray(saved.teams) && saved.teams.length === count &&
      saved.teams.every((team) => Array.isArray(team) && team.length === roles.length &&
        team.every((name) => typeof name === 'string' && name.trim()));
    const validScreen = ['setup', 'players', 'methods', 'stage', 'results'].includes(saved.screen);
    const teams = validRoster ? saved.teams : null;
    const screen = validScreen && (teams || ['setup', 'players'].includes(saved.screen))
      ? saved.screen
      : 'players';
    const draftCount = typeof saved.draftCount === 'string' ? saved.draftCount : undefined;
    return { count, draftCount, players, teams, mode: saved.mode === 'lane' ? 'lane' : 'team', screen };
  } catch {
    return initialState();
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(key, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function clearState() {
  try {
    localStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}

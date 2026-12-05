export const MIN_TEAMS = 2;
export const MAX_TEAMS = 20;

export const roles = [
  { name: 'Explane', icon: 'crossed-swords', description: 'Penjaga jalur samping' },
  { name: 'Midlane', icon: 'magic-swirl', description: 'Pengendali jalur tengah' },
  { name: 'Jungler', icon: 'lightning-saber', description: 'Pengaman objektif' },
  { name: 'Goldlane', icon: 'archery-target', description: 'Andalan serangan tim' },
  { name: 'Roamer', icon: 'checked-shield', description: 'Pelindung dan inisiator' },
];

export function validTeamCount(value) {
  const text = String(value).trim();
  return /^\d+$/.test(text) && Number(text) >= MIN_TEAMS && Number(text) <= MAX_TEAMS;
}

export function resizePlayers(players, count) {
  return roles.map((_, roleIndex) =>
    Array.from({ length: count }, (_, index) => {
      const name = players?.[roleIndex]?.[index];
      return typeof name === 'string' ? name : '';
    })
  );
}

export function validatePlayers(players) {
  const errors = new Map();
  const appearances = new Map();

  players.forEach((lane, roleIndex) => {
    const laneNames = new Map();
    lane.forEach((value, playerIndex) => {
      const id = `${roleIndex}-${playerIndex}`;
      const name = value.trim();
      if (!name) {
        errors.set(id, 'Nama wajib diisi.');
        return;
      }

      const key = name.normalize('NFC').toLowerCase();
      const first = laneNames.get(key);
      if (first !== undefined) {
        for (const duplicate of [first, id]) {
          errors.set(duplicate, `Nama sudah ada di ${roles[roleIndex].name}.`);
        }
      } else {
        laneNames.set(key, id);
      }

      if (!appearances.has(key)) appearances.set(key, { name, roles: new Set() });
      appearances.get(key).roles.add(roleIndex);
    });
  });

  const warnings = [...appearances.values()].filter((entry) => entry.roles.size > 1);
  return { errors, warnings };
}

export function shuffle(values, random = Math.random) {
  const shuffled = [...values];
  for (let index = shuffled.length - 1; index > 0; index--) {
    const swap = Math.floor(random() * (index + 1));
    [shuffled[index], shuffled[swap]] = [shuffled[swap], shuffled[index]];
  }
  return shuffled;
}

export function drawTeams(players, random = Math.random) {
  const shuffled = players.map((lane) => shuffle(lane, random));
  return shuffled[0].map((_, index) => shuffled.map((lane) => lane[index]));
}

export function formatTeams(teams) {
  return [
    'FINAL TEAM LINEUP',
    ...teams.map((team, index) =>
      [`TIM ${index + 1}`, ...team.map((name, lane) => `${roles[lane].name} — ${name}`)].join('\n')
    ),
  ].join('\n\n');
}

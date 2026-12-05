import assert from 'node:assert/strict';
import test from 'node:test';
import {
  drawTeams, formatTeams, resizePlayers, roles, shuffle, validatePlayers, validTeamCount,
} from '../assets/js/randomizer.mjs';

test('jumlah tim harus berupa angka bulat dalam rentang 2–20', () => {
  for (const value of ['2', 4, ' 10 ', '20']) assert.equal(validTeamCount(value), true);
  for (const value of ['', '1', 21, '2.5', '2e1', '4abc', NaN]) assert.equal(validTeamCount(value), false);
});

test('resize mempertahankan nama yang masih berada dalam jumlah slot baru', () => {
  const players = resizePlayers([['A', 'B', 'C']], 2);
  assert.deepEqual(players, [['A', 'B'], ['', ''], ['', ''], ['', ''], ['', '']]);
  assert.deepEqual(resizePlayers(players, 3)[0], ['A', 'B', '']);
});

test('nama kosong, variasi huruf, Unicode kanonis, dan nama lintas role', () => {
  const { errors, warnings } = validatePlayers([
    ['  Åsa ', 'A\u030Asa'], ['Budi', ' '], ['Citra', 'Budi'], ['Deni', 'Eka'], ['Fajar', 'Gita'],
  ]);
  assert.deepEqual([...errors.keys()], ['0-0', '0-1', '1-1']);
  assert.deepEqual([...warnings[0].roles], [1, 2]);
});

test('Fisher–Yates hanya mengubah salinan dan memilih dari indeks tersisa', () => {
  const original = ['a', 'b', 'c', 'd'];
  const samples = [0.8, 0.4, 0.2];
  assert.deepEqual(shuffle(original, () => samples.shift()), ['c', 'a', 'b', 'd']);
  assert.deepEqual(original, ['a', 'b', 'c', 'd']);
  assert.equal(samples.length, 0);
});

for (const count of [2, 4, 10, 20]) {
  test(`undi ${count} tim tanpa pemain hilang atau muncul dua kali pada role yang sama`, () => {
    const players = roles.map(({ name }) => Array.from({ length: count }, (_, index) => `${name} ${index + 1}`));
    const teams = drawTeams(players);
    assert.equal(teams.length, count);
    assert.ok(teams.every((team) => team.length === 5));
    players.forEach((lane, index) => assert.deepEqual(new Set(teams.map((team) => team[index])), new Set(lane)));
    assert.equal(formatTeams(teams).split('\n\n').length, count + 1);
  });
}

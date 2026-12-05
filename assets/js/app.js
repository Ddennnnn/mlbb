import { Announcement } from './announcement.js';
import {
  drawTeams, formatTeams, MAX_TEAMS, MIN_TEAMS, resizePlayers, roles, validatePlayers, validTeamCount,
} from './randomizer.mjs';
import { clearState, initialState, loadState, saveState } from './storage.mjs';
import { methodsView, playersView, renderSteps, resultsView, setupView, stageView } from './ui.js';

const hero = document.querySelector('#hero');
const view = document.querySelector('#view');
const steps = document.querySelector('#steps');
const toast = document.querySelector('#toast');
const dialog = document.querySelector('#confirmation');
const views = {
  setup: () => setupView(state.draftCount ?? state.count),
  players: () => playersView(state),
  methods: () => methodsView(state.mode),
  stage: () => stageView(state.mode),
  results: () => resultsView(state.teams),
};

let state = loadState();
let announcement;
let attemptedValidation = false;
let confirmationAction;
let toastTimer;
let storageWarningShown = false;

function notify(message) {
  clearTimeout(toastTimer);
  toast.textContent = message;
  toast.hidden = false;
  toastTimer = setTimeout(() => {
    toast.hidden = true;
    toast.textContent = '';
  }, 3500);
}

function persist() {
  if (!saveState(state) && !storageWarningShown) {
    storageWarningShown = true;
    notify('Penyimpanan browser tidak tersedia. Draft dan hasil akan hilang jika halaman dimuat ulang.');
  }
}

function render(focusHeading = true) {
  announcement?.stop();
  announcement = undefined;
  attemptedValidation = false;
  hero.hidden = state.screen !== 'setup';
  document.body.dataset.screen = state.screen;
  renderSteps(steps, state.screen);
  view.innerHTML = views[state.screen]();

  if (state.screen === 'setup') updateCount();
  if (state.screen === 'players') updatePlayerFeedback();
  if (state.screen === 'stage') {
    announcement = new Announcement(view.querySelector('#arena'), state.teams, state.mode, () => go('results'));
  }

  if (focusHeading) {
    window.scrollTo(0, 0);
    const target = view.querySelector('#page-title, #arena') ?? hero.querySelector('h1');
    target.tabIndex = -1;
    target.focus({ preventScroll: true });
  }
}

function go(screen) {
  state.screen = screen;
  persist();
  render();
}

function updateCount(message = '') {
  const field = view.querySelector('#team-count');
  const count = Number(field.value);
  const valid = validTeamCount(field.value);
  view.querySelector('#total-players').textContent = valid ? count * roles.length : '—';
  view.querySelector('[data-action="minus"]').disabled = valid && count <= MIN_TEAMS;
  view.querySelector('[data-action="plus"]').disabled = valid && count >= MAX_TEAMS;
  field.setAttribute('aria-invalid', String(Boolean(message)));
  const error = view.querySelector('#count-error');
  error.hidden = !message;
  error.textContent = message;
}

function setDraftCount(field) {
  state.draftCount = field.value;
  updateCount();
  persist();
}

function playerFieldChanged(field) {
  state.players[Number(field.dataset.lane)][Number(field.dataset.player)] = field.value;
  state.teams = null;
  persist();
  updatePlayerFeedback();
}

function updatePlayerFeedback() {
  const { errors, warnings } = validatePlayers(state.players);
  const filled = state.players.flat().filter((name) => name.trim()).length;
  view.querySelector('#player-count').textContent = `${filled} / ${state.count * roles.length} pemain terisi`;

  const warning = view.querySelector('#duplicate-warning');
  warning.hidden = warnings.length === 0;
  warning.textContent = warnings.length ? `${warnings.length} nama muncul di lebih dari satu role.` : '';

  if (attemptedValidation) {
    for (const field of view.querySelectorAll('[data-player]')) {
      const id = `${field.dataset.lane}-${field.dataset.player}`;
      const message = errors.get(id);
      field.setAttribute('aria-invalid', String(Boolean(message)));
      const feedback = view.querySelector(`#error-${id}`);
      feedback.textContent = message ?? '';
      feedback.hidden = !message;
    }
    const feedback = view.querySelector('#player-error');
    feedback.hidden = errors.size === 0;
    feedback.textContent = errors.size ? 'Lengkapi nama pemain dan periksa duplikat di setiap role.' : '';
  }
  return { errors, warnings };
}

function confirmAction(title, message, label, action) {
  if (dialog.open) return;
  dialog.querySelector('#confirm-title').textContent = title;
  dialog.querySelector('#confirm-message').textContent = message;
  dialog.querySelector('#confirm-action').textContent = label;
  confirmationAction = action;
  dialog.returnValue = 'cancel';
  dialog.showModal();
}

dialog.addEventListener('close', () => {
  const action = confirmationAction;
  confirmationAction = undefined;
  if (dialog.returnValue === 'confirm') action?.();
});

function generate() {
  state.players = state.players.map((lane) => lane.map((name) => name.trim()));
  state.teams = drawTeams(state.players);
  go('methods');
}

function reset() {
  if (!clearState()) {
    notify('Data browser belum dapat dihapus. Coba reset kembali.');
    return;
  }
  clearTimeout(toastTimer);
  toast.hidden = true;
  toast.textContent = '';
  storageWarningShown = false;
  state = initialState();
  render();
}

async function copyResults() {
  const teams = state.teams;
  const text = formatTeams(teams);
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    if (state.teams !== teams || state.screen !== 'results') return;
    const field = document.createElement('textarea');
    field.className = 'clipboard-fallback';
    field.value = text;
    field.readOnly = true;
    document.body.append(field);
    const focused = document.activeElement;
    field.select();
    let copied = false;
    try {
      copied = document.execCommand('copy');
    } catch {
      // The browser may deny both clipboard mechanisms.
    } finally {
      field.remove();
      focused?.focus({ preventScroll: true });
    }
    if (!copied) {
      notify('Clipboard tidak dapat diakses. Izinkan penyalinan di pengaturan browser.');
      return;
    }
  }
  if (state.teams === teams && state.screen === 'results') notify('Semua hasil disalin.');
}

view.addEventListener('input', ({ target }) => {
  if (target.id === 'team-count') setDraftCount(target);
  if (target.matches('[data-player]')) playerFieldChanged(target);
});

view.addEventListener('focusout', ({ target }) => {
  if (target.matches('[data-player]') && target.value !== target.value.trim()) {
    target.value = target.value.trim();
    playerFieldChanged(target);
  }
});

view.addEventListener('change', ({ target }) => {
  if (target.name === 'mode') {
    state.mode = target.value;
    persist();
  }
});

view.addEventListener('submit', (event) => {
  event.preventDefault();
  const form = event.target;
  if (form.id === 'setup-form') {
    const field = form.querySelector('#team-count');
    if (!validTeamCount(field.value)) {
      updateCount(`Masukkan jumlah tim berupa angka bulat dari ${MIN_TEAMS} sampai ${MAX_TEAMS}.`);
      field.focus();
      return;
    }
    state.count = Number(field.value);
    state.draftCount = String(state.count);
    state.players = resizePlayers(state.players, state.count);
    state.teams = null;
    go('players');
  } else if (form.id === 'players-form') {
    attemptedValidation = true;
    const { errors, warnings } = updatePlayerFeedback();
    if (errors.size) {
      view.querySelector('[data-player][aria-invalid="true"]').focus();
      return;
    }
    if (warnings.length) {
      const examples = warnings.slice(0, 4).map(({ name }) => `“${name}”`).join(', ');
      const remaining = warnings.length > 4 ? ` dan ${warnings.length - 4} nama lain` : '';
      confirmAction('Periksa nama pemain', `${examples}${remaining} muncul di lebih dari satu role. Lanjutkan jika data sudah benar.`, 'Tetap Generate', generate);
    } else {
      generate();
    }
  } else if (form.id === 'methods-form') {
    state.mode = new FormData(form).get('mode');
    go('stage');
  }
});

const actions = {
  setup: () => go('setup'),
  players: () => go('players'),
  pause: () => announcement?.togglePause(),
  replay: () => announcement?.restart(),
  skip: () => go('results'),
  'replay-stage': () => go('stage'),
  methods: () => go('methods'),
  redraw: generate,
  copy: copyResults,
  reset: () => confirmAction('Reset semua data?', 'Daftar pemain dan hasil pengundian akan dihapus dari browser ini.', 'Reset Semua', reset),
};

view.addEventListener('click', ({ target }) => {
  const action = target.closest('[data-action]')?.dataset.action;
  if (action === 'minus' || action === 'plus') {
    const field = view.querySelector('#team-count');
    const current = validTeamCount(field.value) ? Number(field.value) : state.count;
    const step = action === 'plus' ? 1 : -1;
    field.value = Math.min(MAX_TEAMS, Math.max(MIN_TEAMS, current + step));
    setDraftCount(field);
  } else {
    actions[action]?.();
  }
});

render(false);

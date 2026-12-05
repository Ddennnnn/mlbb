import { MAX_TEAMS, MIN_TEAMS, roles } from './randomizer.mjs';

const stepNames = ['Jumlah Tim', 'Input Pemain', 'Pengumuman', 'Hasil Akhir'];
const stepFor = { setup: 0, players: 1, methods: 2, stage: 2, results: 3 };

export function icon(name, file = 'interface') {
  return `<svg class="icon" aria-hidden="true"><use href="assets/images/${file}.svg#${name}"></use></svg>`;
}

export function roleIcon(index) {
  return `<span class="role-icon role-${index}">${icon(roles[index].icon, 'roles')}</span>`;
}

export function number(value) {
  return String(value).padStart(2, '0');
}

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char]);
}

export function renderSteps(element, screen) {
  const active = stepFor[screen];
  element.innerHTML = stepNames.map((title, index) => `
    <li ${index === active ? 'aria-current="step"' : ''} class="${index < active ? 'done' : ''}">
      <span class="step-number">${index < active ? icon('check') : number(index + 1)}</span>
      <span>${title}</span>
    </li>`).join('');
}

function pageTitle(title, description) {
  return `
    <div class="page-heading">
      <h1 id="page-title" tabindex="-1">${title}</h1>
      <p>${description}</p>
    </div>`;
}

function action(label, graphic, value, style = 'secondary') {
  return `<button type="button" class="button ${style}" data-action="${value}">${icon(graphic)}${label}</button>`;
}

export function setupView(count) {
  return `
    <div class="setup-grid">
      <section class="panel setup-panel" aria-labelledby="setup-title">
        <div class="panel-heading">
          <span class="heading-icon">${icon('users')}</span>
          <div><h2 id="setup-title">Konfigurasi Pengundian</h2><p>Tentukan berapa tim yang akan dibentuk.</p></div>
        </div>
        <form id="setup-form" novalidate>
          <div class="setup-fields">
            <div>
              <label for="team-count">Jumlah tim</label>
              <div class="number-control">
                <button type="button" data-action="minus" aria-label="Kurangi jumlah tim">${icon('minus')}</button>
                <input type="text" inputmode="numeric" id="team-count" value="${escapeHtml(String(count))}" aria-describedby="count-hint count-error" autocomplete="off">
                <button type="button" data-action="plus" aria-label="Tambah jumlah tim">${icon('plus')}</button>
              </div>
              <p class="hint" id="count-hint">Min. ${MIN_TEAMS} tim · Maks. ${MAX_TEAMS} tim</p>
            </div>
            <div class="setup-summary">
              <span>${icon('users')} Total pemain</span>
              <strong id="total-players"></strong>
            </div>
          </div>
          <p id="count-error" class="feedback error" role="alert" hidden></p>
          <button class="button primary create-button" type="submit">Buat Form Pemain ${icon('arrow-right')}</button>
        </form>
      </section>
      <aside class="panel roles-panel" aria-labelledby="roles-title">
        <div class="panel-heading">
          <span class="heading-icon">${icon('layers')}</span>
          <div><h2 id="roles-title">Role Tim</h2><p>Satu pemain dari setiap role.</p></div>
        </div>
        <ul class="role-list">${roles.map((role, index) => `
          <li>${roleIcon(index)}<span><strong>${role.name}</strong><small>${role.description}</small></span></li>`).join('')}
        </ul>
      </aside>
    </div>`;
}

export function playersView({ count, players }) {
  return `
    ${pageTitle('Input Pemain', `Isi ${count} nama untuk setiap role. Draft tersimpan di browser ini.`)}
    <form id="players-form" novalidate>
      <div class="player-grid">
        ${roles.map((role, lane) => `
          <fieldset class="panel player-panel role-${lane}">
            <legend>${role.name}</legend>
            <div class="lane-heading" aria-hidden="true">${roleIcon(lane)}<strong>${role.name}</strong></div>
            ${players[lane].map((name, index) => {
              const id = `${lane}-${index}`;
              return `
                <div class="player-field">
                  <label for="player-${id}"><span class="visually-hidden">${role.name} pemain </span>${number(index + 1)}</label>
                  <input required type="text" autocomplete="off" data-lane="${lane}" data-player="${index}"
                    id="player-${id}" value="${escapeHtml(name)}" placeholder="Nama pemain" aria-describedby="error-${id}">
                  <small class="error" id="error-${id}" hidden></small>
                </div>`;
            }).join('')}
          </fieldset>`).join('')}
      </div>
      <div class="form-bar">
        <div>
          <p class="form-count" id="player-count" aria-live="off"></p>
          <p class="feedback error" id="player-error" role="alert" hidden></p>
          <p class="feedback warning" id="duplicate-warning" role="status" hidden></p>
        </div>
        <div class="actions">
          ${action('Kembali', 'arrow-left', 'setup')}
          <button type="submit" class="button primary">${icon('shuffle')} Generate Tim</button>
        </div>
      </div>
    </form>`;
}

const methods = [
  { mode: 'team', icon: 'users', title: 'Per Tim', description: 'Pengumuman pemain akan ditampilkan satu tim secara lengkap sebelum dilanjutkan ke tim berikutnya.' },
  { mode: 'lane', icon: 'layers', title: 'Per Lane', description: 'Pengumuman akan dilakukan berdasarkan role, mulai dari Explane hingga Roamer.' },
];

export function methodsView(mode) {
  return `
    ${pageTitle('Metode Pengumuman', 'Pilih urutan penampilan roster di panggung.')}
    <form id="methods-form">
      <fieldset class="method-grid">
        <legend class="visually-hidden">Metode pengumuman</legend>
        ${methods.map((method) => `
          <label class="method-option">
            <input type="radio" name="mode" value="${method.mode}" ${method.mode === mode ? 'checked' : ''} class="visually-hidden">
            <span class="panel method-card">
              <span class="selection-dot" aria-hidden="true">${icon('check')}</span>
              <span class="method-icon">${icon(method.icon)}</span>
              <strong>${method.title}</strong>
              <span class="method-description">${method.description}</span>
            </span>
          </label>`).join('')}
      </fieldset>
      <div class="form-bar">
        <p class="form-count">${icon('check')} Roster siap diumumkan</p>
        <div class="actions">
          ${action('Kembali', 'arrow-left', 'players')}
          <button class="button primary" type="submit">${icon('play')} Mulai Pengumuman</button>
        </div>
      </div>
    </form>`;
}

export function stageView(mode) {
  return `
    <section class="arena" id="arena" aria-label="Panggung pengumuman">
      <div class="arena-lights" aria-hidden="true"></div>
      <div class="arena-top">
        <span class="eyebrow"><span></span> ${mode === 'team' ? 'PENGUMUMAN PER TIM' : 'PENGUMUMAN PER LANE'}</span>
        <span class="arena-counter" id="arena-counter"></span>
      </div>
      <div class="arena-content" id="arena-content"></div>
      <p class="visually-hidden" id="arena-live" aria-live="polite" aria-atomic="true"></p>
      <div class="arena-controls">
        <div class="arena-track" id="arena-track" aria-hidden="true"></div>
        <div class="actions">
          ${action('Pause', 'pause', 'pause')}
          ${action('Ulangi', 'rotate-ccw', 'replay')}
          ${action('Skip pengumuman', 'skip-forward', 'skip')}
        </div>
      </div>
    </section>`;
}

export function resultsView(teams) {
  return `
    ${pageTitle('Final Team Lineup', `${teams.length} tim · ${teams.length * roles.length} pemain · 5 role per tim`)}
    <div class="results-actions actions">
      ${action('Copy Semua Hasil', 'copy', 'copy', 'primary')}
      ${action('Ulangi Pengumuman', 'rotate-ccw', 'replay-stage')}
      ${action('Ganti Metode', 'layers', 'methods')}
      ${action('Acak Ulang', 'shuffle', 'redraw')}
      ${action('Reset Semua', 'trash-2', 'reset', 'danger')}
    </div>
    <div class="results-grid">
      ${teams.map((team, index) => `
        <article class="panel result-panel role-${index % roles.length}" style="--entrance-delay:${Math.min(index, 8) * 52}ms">
          <div class="result-heading">
            ${icon('trophy')}<h2>Tim ${number(index + 1)}</h2>
          </div>
          <ul>${team.map((name, lane) => `
            <li>${roleIcon(lane)}<span><small>${roles[lane].name}</small><strong>${escapeHtml(name)}</strong></span></li>`).join('')}
          </ul>
        </article>`).join('')}
    </div>`;
}

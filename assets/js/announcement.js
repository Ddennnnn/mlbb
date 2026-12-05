import { roles } from './randomizer.mjs';
import { icon, number, roleIcon } from './ui.js';

const firstReveal = 370;
const revealGap = 310;
const exitTime = 380;
const pageSize = 5;

function buildScenes(teams, mode) {
  if (mode === 'team') {
    return teams.map((team, index) => ({
      title: `Tim ${number(index + 1)}`,
      step: index,
      entries: team.map((name, lane) => ({ name, label: roles[lane].name, lane })),
    }));
  }

  return roles.flatMap((role, lane) => {
    const pages = Math.ceil(teams.length / pageSize);
    return Array.from({ length: pages }, (_, page) => ({
      title: role.name,
      step: lane,
      lane,
      page: pages > 1 ? `${page + 1} / ${pages}` : '',
      entries: teams.slice(page * pageSize, (page + 1) * pageSize).map((team, index) => ({
        name: team[lane],
        label: `Tim ${number(page * pageSize + index + 1)}`,
        lane,
      })),
    }));
  });
}

export class Announcement {
  constructor(arena, teams, mode, finish) {
    this.arena = arena;
    this.content = arena.querySelector('#arena-content');
    this.counter = arena.querySelector('#arena-counter');
    this.live = arena.querySelector('#arena-live');
    this.track = arena.querySelector('#arena-track');
    this.pauseButton = arena.querySelector('[data-action="pause"]');
    this.scenes = buildScenes(teams, mode);
    this.total = mode === 'team' ? teams.length : roles.length;
    this.mode = mode;
    this.finish = finish;
    this.restart();
  }

  schedule(delay, callback) {
    this.remaining = delay;
    this.callback = callback;
    this.resumeTimer();
  }

  resumeTimer() {
    this.deadline = performance.now() + this.remaining;
    this.timer = setTimeout(() => {
      this.timer = null;
      this.callback();
    }, this.remaining);
  }

  stop() {
    clearTimeout(this.timer);
    this.timer = null;
    this.callback = null;
  }

  setPaused(paused) {
    this.paused = paused;
    this.arena.classList.toggle('is-paused', paused);
    this.pauseButton.innerHTML = paused ? `${icon('play')}Play` : `${icon('pause')}Pause`;
  }

  togglePause() {
    if (this.paused) {
      this.setPaused(false);
      this.resumeTimer();
    } else {
      this.remaining = Math.max(0, this.deadline - performance.now());
      clearTimeout(this.timer);
      this.timer = null;
      this.setPaused(true);
    }
  }

  restart() {
    this.stop();
    this.setPaused(false);
    this.setProgress(-1);
    this.live.textContent = 'Bersiap untuk pengumuman.';
    this.content.innerHTML = `
      <div class="scene arena-intro">
        <img src="assets/images/mark.svg" alt="" width="70" height="70">
        <h1>Get Ready</h1>
      </div>`;
    this.schedule(1700, () => this.exit(() => this.show(0)));
  }

  setProgress(step) {
    this.counter.textContent = `${number(step + 1)} / ${number(this.total)}`;
    this.track.innerHTML = Array.from({ length: this.total }, (_, index) =>
      `<span class="${index < step ? 'complete' : ''} ${index === step ? 'current' : ''}"></span>`
    ).join('');
  }

  exit(next) {
    this.content.firstElementChild.classList.add('is-exiting');
    this.schedule(exitTime, next);
  }

  show(index) {
    const scene = this.scenes[index];
    if (!scene) {
      this.stop();
      this.finish();
      return;
    }

    this.setProgress(scene.step);
    this.content.innerHTML = `
      <div class="scene ${this.mode === 'lane' ? `lane-scene role-${scene.lane}` : 'team-scene'}">
        <div class="scene-heading">
          ${this.mode === 'lane' ? roleIcon(scene.lane) : icon('trophy')}
          <h1>${scene.title}</h1>
          ${scene.page ? `<span class="scene-page">Bagian ${scene.page}</span>` : ''}
        </div>
        <ul class="reveal-grid">
          ${scene.entries.map((entry, slot) => `
            <li class="reveal-player role-${entry.lane}" style="--reveal-delay:${firstReveal + slot * revealGap}ms">
              ${roleIcon(entry.lane)}
              <div><small>${entry.label}</small><strong></strong></div>
            </li>`).join('')}
        </ul>
      </div>`;

    this.content.querySelectorAll('.reveal-player strong').forEach((element, slot) => {
      element.textContent = scene.entries[slot].name;
    });
    this.live.textContent = `${scene.title}${scene.page ? `, bagian ${scene.page}` : ''}. ${scene.entries.map((entry) =>
      `${entry.label}, ${entry.name}`).join('. ')}`;

    const readingTime = 1650;
    const sceneDuration = firstReveal + (scene.entries.length - 1) * revealGap + readingTime;
    this.schedule(sceneDuration, () => this.exit(() => this.show(index + 1)));
  }
}

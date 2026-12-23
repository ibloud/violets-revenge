import { attachToFrame } from './vendor/game-host.js';
import { accounts, makeReviewHost } from './encounter.mjs';

const account = document.getElementById('account');
const failure = document.getElementById('fail-next');
const frame = document.getElementById('game');
const status = document.getElementById('host-status');
const consent = document.getElementById('consent');
let revision = 0;

function ask(_record, player) {
  document.getElementById('consent-detail').textContent =
    `Save one test completion for ${player.handle} in this page’s memory? Reloading clears it.`;
  consent.returnValue = 'decline';
  consent.showModal();
  return new Promise(resolve => {
    consent.addEventListener('close', () => resolve(consent.returnValue === 'approve'), { once: true });
  });
}

const review = makeReviewHost({
  player: () => accounts[account.value] ?? null,
  generation: () => revision,
  ask,
  persist: async () => {
    const succeeds = !failure.checked;
    failure.checked = false;
    return succeeds;
  },
});
const host = attachToFrame(frame, {
  ...review.options,
  save: {
    ...review.options.save,
    async write(request) {
      const answer = await review.options.save.write(request);
      if (answer.ok) status.textContent = `${review.records.length} test save(s) in memory.`;
      return answer;
    },
  },
});
account.addEventListener('change', () => {
  revision++;
  if (consent.open) consent.close('decline');
  host.playerChanged();
});
frame.src = './game.html?review-host';

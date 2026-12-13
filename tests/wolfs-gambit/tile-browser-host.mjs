import { TileMothership } from '@dasl/tile-loader';
import { CARTileLoader } from '@dasl/tile-loader/car';
import { tileData } from '@dasl/tile-loader/data';
import { createGameHost } from '../../review/wolfs-gambit/vendor/game-host.js';
import { accounts, makeReviewHost, tile as syntheticTile } from '../../review/wolfs-gambit/encounter.mjs';

const port = new URL(location.href).searchParams.get('loader');
const mothership = new TileMothership({ loadDomain: `http://load.localhost:${port}` });
mothership.init();
mothership.addLoader(new CARTileLoader());

try {
  const tile = await mothership.loadTile(new URL('/wolfs-gambit.tile', location.href).href);
  if (!tile) throw new Error('CAR loader rejected the tile.');
  const data = tileData(tile);
  let player = null;
  let revision = 0;
  const review = makeReviewHost({
    gameIdentity: { ...syntheticTile, cid: tile.cid },
    player: () => player,
    generation: () => revision,
    ask: async () => document.getElementById('approve').checked,
  });
  const host = createGameHost({ ...review.options, send: payload => data.send(payload) });
  data.onData(async payload => {
    await host.handle(payload);
    document.getElementById('records').textContent = String(review.records.length);
  });
  document.getElementById('account').addEventListener('click', () => {
    revision++;
    player = accounts.a;
    host.playerChanged();
  });
  document.getElementById('mount').append(tile.renderContent());
} catch (error) {
  document.getElementById('error').textContent = error.message;
  throw error;
}

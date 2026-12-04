import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGameHost} from '../../review/wolfs-gambit/vendor/game-host.js';
import {createGameClient} from '../../review/wolfs-gambit/vendor/game-client.js';
import {makeEncounter,makeReviewHost,accounts,collection,tile,result} from '../../review/wolfs-gambit/encounter.mjs';
const tick=()=>new Promise(r=>setTimeout(r,0));
async function setup({account=null,answer=true,persist}={}) {
  let player=account, revision=0, prompts=0, client;
  const review=makeReviewHost({player:()=>player,generation:()=>revision,ask:async()=>{prompts++;return typeof answer==='function'?await answer():answer;},persist});
  const host=createGameHost({...review.options,send:m=>queueMicrotask(()=>client.handle(structuredClone(m)))});
  client=createGameClient({send:m=>queueMicrotask(()=>host.handle(structuredClone(m))),timeoutMs:1000});
  client.hello();await tick();
  return {client,review,host,get prompts(){return prompts;},switchTo(p){player=p;revision++;host.playerChanged();}};
}
const save=(s,record={...result},c=collection)=>s.client.save({collection:c,record});
test('guest completes encounter without host or account',async()=>{const e=makeEncounter(),c=createGameClient();assert.equal(e.record(),null);e.complete();assert.deepEqual(e.record(),result);assert.equal((await c.save({collection,record:e.record()})).ok,false);e.reset();assert.equal(e.completed,false);});
test('anonymous host cannot save or prompt',async()=>{const s=await setup();assert.equal(s.client.player,null);assert.equal((await save(s)).error,'declined');assert.equal(s.prompts,0);assert.equal(s.review.records.length,0);});
test('declining consent does not write',async()=>{const s=await setup({account:accounts.a,answer:false});assert.equal((await save(s)).error,'declined');assert.equal(s.prompts,1);assert.equal(s.review.records.length,0);});
test('consented synthetic save uses host supplied provenance and rejects duplicates',async()=>{const s=await setup({account:accounts.a});assert.equal((await save(s)).ok,true);assert.deepEqual(s.review.records[0].record.game,tile);assert.equal(s.review.records[0].did,accounts.a.did);assert.equal((await save(s)).error,'invalid');assert.equal(s.review.records.length,1);});
test('unapproved collection and forged fields fail before consent',async()=>{const s=await setup({account:accounts.a});assert.equal((await save(s,result,'actor.rpg.stats')).error,'not-allowed');assert.equal((await save(s,{...result,game:{uri:'fake'}})).error,'invalid');assert.equal(s.prompts,0);});
test('switching accounts during approval cancels save',async()=>{let approve;const s=await setup({account:accounts.a,answer:()=>new Promise(r=>{approve=r;})});const p=save(s);await tick();s.switchTo(accounts.b);approve(true);assert.equal((await p).error,'declined');assert.equal(s.review.records.length,0);await tick();assert.equal(s.client.player.did,accounts.b.did);});
test('failed synthetic write never reports success',async()=>{const s=await setup({account:accounts.a,persist:async()=>false});assert.equal((await save(s)).error,'failed');assert.equal(s.review.records.length,0);});

test('offers host capabilities and retrieves a synthetic character only for Alice', async () => {
  const s = await setup({ account: accounts.a });
  assert.equal(s.client.hostVersion, 1);
  assert.equal(s.client.canSave(collection), true);
  assert.equal(s.client.canSave('actor.rpg.stats'), false);
  assert.equal(s.client.offers('character'), true);
  assert.equal(s.client.character.did, accounts.a.did);
  assert.deepEqual(s.client.character.entry, { name: 'Tavern Scout', stats: { focus: 1 } });
  const states = [];
  s.client.on('character-status', state => states.push(state));
  s.switchTo(accounts.b);
  await tick();
  assert.deepEqual(states, ['loading', 'no-sprite']);
});

test('an exception during storage leaves no record and permits a fresh approved retry', async () => {
  let attempts = 0;
  const s = await setup({
    account: accounts.a,
    persist: async () => {
      if (++attempts === 1) throw Error('synthetic write failure');
      return true;
    },
  });
  assert.equal((await save(s)).error, 'failed');
  assert.equal(s.review.records.length, 0);
  assert.equal((await save(s)).ok, true);
  assert.equal((await save(s)).error, 'invalid');
  assert.equal(s.review.records.length, 1);
  assert.equal(s.prompts, 2);
});

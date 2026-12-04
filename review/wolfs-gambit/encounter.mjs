// Isolated transport fixture: no story canon or shared deck rules.
export const collection = 'com.example.violet.review'; // synthetic only, never publish
export const tile = Object.freeze({uri:'at://did:example:violet/ing.dasl.masl/review',cid:'synthetic-review-v1'});
export const accounts = Object.freeze({
  a:Object.freeze({did:'did:example:alice',handle:'alice.example'}),
  b:Object.freeze({did:'did:example:bob',handle:'bob.example'})
});
// The kit expects sprite metadata. This one-pixel PNG and entry are synthetic.
export function testCharacter(account) {
  if (account.did !== accounts.a.did) return null;
  return {
    image: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aHxoAAAAASUVORK5CYII=',
    frameWidth: 1, frameHeight: 1, sheetWidth: 1, sheetHeight: 1,
    from: 'compendium',
    entry: { name: 'Tavern Scout', stats: { focus: 1 } },
  };
}

export const result = Object.freeze({encounter:'wolves-gambit-review',completed:true});
export function makeEncounter() {
  let completed = false;
  return {complete(){completed=true;}, reset(){completed=false;}, get completed(){return completed;}, record(){return completed ? {...result}:null;}};
}
export function makeReviewHost({player, ask, persist, generation=()=>0, gameIdentity=tile}) {
  const records=[];
  return {records, options:{
    tile:()=>({...gameIdentity}), player, character: testCharacter,
    save:{collections:t=>t.uri===gameIdentity.uri && t.cid===gameIdentity.cid ? [collection]:[],
      async write({collection:requested,record,game,status}) {
        if(requested!==collection || game.uri!==gameIdentity.uri || game.cid!==gameIdentity.cid) return {ok:false,error:'not-allowed'};
        if(!record || Object.keys(record).length!==2 || record.encounter!==result.encounter || record.completed!==true) return {ok:false,error:'invalid'};
        const account=player(), started=generation();
        if(!account) return {ok:false,error:'declined'};
        if(records.some(r=>r.did===account.did && r.record.encounter===record.encounter)) return {ok:false,error:'invalid'};
        status('asking');
        if(!await ask({...record},account) || generation()!==started || player()?.did!==account.did) return {ok:false,error:'declined'};
        status('saving');
        const entry={did:account.did,record:{$type:collection,...record,game:{...gameIdentity},createdAt:new Date().toISOString()}};
        try {
          if (persist && !await persist(entry)) return { ok:false, error:'failed' };
        } catch {
          return { ok:false, error:'failed' };
        }
        records.push(entry);
        return {ok:true,uri:`at://${account.did}/${collection}/review-${records.length}`,handle:account.handle};
      }
    }
  }};
}

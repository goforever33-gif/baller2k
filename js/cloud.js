'use strict';
// 進度存到玩家自己的 Claude 帳號（只有本人讀得到），換裝置或遊戲更新都不會不見。
// 連不上、沒登入時照常玩，進度先留在這台裝置，下次連上再合併。
{
  const S = G.store, sleep = ms => new Promise(r => setTimeout(r, ms));
  const W = G.cloud = { state: 'wait', cb: null }; let ref = null, timer = 0, busy = false, again = false, sent = '', read = false, tries = 0;
  const say = s => { if (W.state !== s) { W.state = s; } if (W.cb) W.cb(false); };
  const sync = async () => { // 先讀再合併再寫；沒有確實讀到之前絕不寫入
    if (!ref) return; if (busy) { again = true; return; } busy = true; again = false;
    try {
      const s = await ref.get(); if (s.metadata && s.metadata.fromCache) throw { code: 'unavailable' }; read = true; const was = S.sig(); if (s.exists) { S.absorb(s.data()); sent = S.sig(S.clean(s.data())); } if (S.sig() !== was) { S.put(); if (W.cb) W.cb(true); }
      const now = S.sig(); if (now !== sent) { await ref.set(JSON.parse(JSON.stringify(S.progress()))); sent = now; } tries = 0; say('yes');
    } catch (e) { const c = e && e.code; if (read && c === 'invalid_argument' || c === 'revoked' || c === 'not_granted' || c === 'capability_disabled' || /permission|denied|forbidden/.test(String(c))) { ref = null; say('no'); } else { say('late'); if (tries++ < 6) { clearTimeout(timer); timer = setTimeout(sync, 4000 * tries + Math.random() * 1500); } } }
    busy = false; if (again) W.push();
  };
  W.push = () => { if (!ref || S.sig() === sent) return; clearTimeout(timer); timer = setTimeout(sync, 1200); };
  W.init = async () => {
    try { if (window.claude && claude.use) { const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]), id = db && user ? await user.id() : null; if (id) ref = db.doc('data/users/' + id + '/progress'); } } catch (e) { }
    if (!ref) return say('no'); await sync(); document.addEventListener('visibilitychange', () => { if (document.hidden) { if (S.sig() !== sent) sync(); } else sync(); });
  };
}

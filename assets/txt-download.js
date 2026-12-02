/* Public source manuscripts, not rendered HTML. */
(function () {
  'use strict';
  function manuscript(raw) {
    const match = raw.match(/^\uFEFF?---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/);
    if (!match) throw new Error('原稿の形式が不正です');
    return raw.slice(match[0].length);
  }
  function compile(entries, bodies) {
    return entries.map((e,i) => '＝＝＝＝＝＝＝＝＝＝＝＝＝＝\n'+e.title+'\n＝＝＝＝＝＝＝＝＝＝＝＝＝＝\n\n'+bodies[i]).join('\n\n');
  }
  function collectEntries(button) {
    const scope = button.dataset.txt === 'chapter' ? button.closest('[data-chapter]') : button.closest('[data-series]');
    const nodes = button.dataset.txt === 'single' ? [button] : Array.from(scope.querySelectorAll('[data-txt="single"]'));
    return nodes.map(n=>({title:n.dataset.title,path:n.dataset.path,order:Number(n.dataset.order)}));
  }
  async function exportText(entries, single, revision, fetcher = fetch) {
    if (!entries.length) throw new Error('原稿がありません');
    const bodies = await Promise.all(entries.map(e=>loadManuscript(e.path,revision,fetcher)));
    return single ? bodies[0] : compile(entries,bodies);
  }
  async function loadManuscript(path, revision, fetcher = fetch) {
    if (!/^content\/_stories\/[\w./%-]+\.html$/u.test(path) && !path.startsWith('content/_stories/')) throw new Error('原稿のパスが不正です');
    if (path.split('/').some(p=>p==='..'||p==='.'||!p)) throw new Error('原稿のパスが不正です');
    const url = 'https://raw.githubusercontent.com/BrightBlue-Novel/bright-blue/'+encodeURIComponent(revision)+'/'+path.split('/').map(encodeURIComponent).join('/');
    const response = await fetcher(url,{cache:'no-store'});
    if (!response.ok) throw new Error('原稿を取得できませんでした');
    return manuscript(await response.text());
  }
  async function showManuscript(node, revision, fetcher = fetch) {
    node.textContent = await loadManuscript(node.dataset.path,revision,fetcher);
  }
  if (typeof module !== 'undefined') { module.exports = {manuscript,compile,loadManuscript,showManuscript,collectEntries,exportText}; return; }
  const revision = document.documentElement.dataset.revision || 'main';
  const reader = document.querySelector('[data-manuscript]');
  const readerReady = reader ? showManuscript(reader,revision).then(()=>true).catch(()=>{
    reader.textContent='原稿を読み込めませんでした。ページを再読み込みしてください。';
    return false;
  }) : Promise.resolve(false);
  document.addEventListener('click', async event => {
    const button = event.target.closest('[data-txt]');
    if (!button) return;
    button.disabled = true;
    try {
      const entries = collectEntries(button);
      const output = reader && button.dataset.txt === 'single' && reader.dataset.path === entries[0].path && await readerReady
        ? reader.textContent
        : await exportText(entries,button.dataset.txt === 'single',revision);
      const name = button.dataset.filename.replace(/[\\/:*?"<>|]/g,'_');
      const url = URL.createObjectURL(new Blob([output],{type:'text/plain;charset=utf-8'}));
      const link = document.createElement('a'); link.href=url; link.download=name+'.txt'; document.body.append(link); link.click(); link.remove();
      setTimeout(()=>URL.revokeObjectURL(url),30000);
    } catch (e) { alert('TXTの保存に失敗しました。'+e.message); }
    finally { button.disabled=false; }
  });
})();

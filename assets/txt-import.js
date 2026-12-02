(function(){
'use strict';
function decode(bytes, encoding='utf-8'){
  return new TextDecoder(encoding,{fatal:true}).decode(bytes);
}
function renderPreview(nodes, values){
  nodes.title.textContent=values.title || '（タイトル未入力）';
  nodes.meta.textContent=[values.series,values.chapter].filter(Boolean).join(' / ');
  nodes.body.textContent=values.body;
}
if(typeof module!=='undefined'){module.exports={decode,renderPreview};return;}
const file=document.getElementById('file'), body=document.getElementById('body'), encoding=document.getElementById('encoding'), status=document.getElementById('status');
const title=document.getElementById('story-title'), series=document.getElementById('story-series'), chapter=document.getElementById('story-chapter');
const preview=document.getElementById('preview'), toggle=document.getElementById('preview-toggle');
function refreshPreview(){
  renderPreview({title:document.getElementById('preview-title'),meta:document.getElementById('preview-meta'),body:document.getElementById('preview-body')},{title:title.value,series:series.value,chapter:chapter.value,body:body.value});
}
toggle.addEventListener('click',()=>{
  preview.hidden=!preview.hidden;
  toggle.setAttribute('aria-expanded',String(!preview.hidden));
  toggle.textContent=preview.hidden?'公開前プレビュー':'プレビューを閉じる';
  if(!preview.hidden){refreshPreview();preview.scrollIntoView({block:'start'});}
});
for(const field of [title,series,chapter,body])field.addEventListener('input',refreshPreview);
let busy=false;
document.getElementById('load').addEventListener('click',async()=>{
  if(busy)return;
  if(!file.files.length){status.textContent='TXTファイルを選択してください。';return;}
  if(body.value && !confirm('現在の編集内容を置き換えますか？'))return;
  busy=true;
  try{
    const selected=file.files[0];
    const value=decode(await selected.arrayBuffer(),encoding.value);
    body.value=value;
    refreshPreview();
    status.textContent=selected.name+' を読み込みました。まだ投稿されていません。';
  }catch(e){status.textContent='読み込みに失敗しました。文字コードを変更して再試行してください。';}
  finally{busy=false;}
});
document.getElementById('copy').addEventListener('click',async()=>{
  try{await navigator.clipboard.writeText(body.value);status.textContent='本文をコピーしました。Pages CMSの本文欄に貼り付けてください。';}
  catch(e){body.focus();body.select();status.textContent='自動コピーできませんでした。選択した本文を手動でコピーしてください。';}
});
window.addEventListener('beforeunload',e=>{if(body.value || title.value || series.value || chapter.value){e.preventDefault();e.returnValue='';}});
})();

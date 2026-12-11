const STORAGE_KEY = location.pathname.endsWith("/test.html") ? "hobby-hub-items-test-v1" : "hobby-hub-items-v1";
const categories = {game:"🎮 ゲーム",manga:"📚 漫画",anime:"✨ アニメ",movie:"🎬 映像作品"};
const notionLinks = {game:"https://app.notion.com/p/4269be1fd8f581918ec2e356a49c1261",manga:"https://app.notion.com/p/42d9be1fd8f58177bde8dc11d515faa9",anime:"https://app.notion.com/p/4269be1fd8f58054a1bad26c8e1edd60",movie:"https://app.notion.com/p/42e9be1fd8f5812db7f6f9661625a6f6"};
const $ = (id) => document.getElementById(id);
let items = loadItems();
let activeCategory = "all";
let toastTimer;

function loadItems(){try{const value=JSON.parse(localStorage.getItem(STORAGE_KEY)||"[]");return Array.isArray(value)?value:[]}catch{return []}}
function saveItems(){localStorage.setItem(STORAGE_KEY,JSON.stringify(items))}
function showToast(message){const el=$("toast");el.textContent=message;el.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove("show"),2300)}
function safeText(value){return String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function validLink(value){try{const u=new URL(value);return ["http:","https:"].includes(u.protocol)?u.href:""}catch{return ""}}
function render(){
  $("totalCount").textContent=items.length;
  $("progressCount").textContent=items.filter(x=>x.status==="進行中").length;
  $("doneCount").textContent=items.filter(x=>x.status==="完了").length;
  for(const key of Object.keys(categories))$(key+"Count").textContent=items.filter(x=>x.category===key).length+" ITEMS";
  const title=activeCategory==="all"?"最近のコレクション":categories[activeCategory]+"のコレクション";
  $("collectionTitle").textContent=title;
  const query=$("searchInput").value.trim().toLowerCase(), status=$("statusFilter").value, sort=$("sortSelect").value;
  let shown=items.filter(x=>(activeCategory==="all"||x.category===activeCategory)&&(status==="all"||x.status===status)&&(!query||(x.title+" "+(x.note||"")).toLowerCase().includes(query)));
  shown.sort((a,b)=>sort==="rating"?(b.rating||0)-(a.rating||0):sort==="title"?a.title.localeCompare(b.title,"ja"):(b.updatedAt||0)-(a.updatedAt||0));
  $("itemGrid").innerHTML=shown.length?shown.map(item=>{const stars=item.rating?"★".repeat(item.rating)+"☆".repeat(5-item.rating):"未評価";const customLink=validLink(item.link);const link=customLink||notionLinks[item.category]||"";const linkLabel=customLink?"関連リンク ↗":"Notionの詳細記録 ↗";return `<article class="item-card" data-id="${safeText(item.id)}" tabindex="0" role="button" aria-label="${safeText(item.title)}を編集"><div class="item-card-top"><span class="item-category">${categories[item.category]||"作品"}</span><span class="status-pill" data-status="${safeText(item.status)}">${safeText(item.status)}</span></div><h3>${safeText(item.title)}</h3><div class="stars">${stars}</div>${item.note?`<p class="item-note">${safeText(item.note)}</p>`:""}${link?`<a href="${safeText(link)}" target="_blank" rel="noopener noreferrer">${linkLabel}</a>`:""}</article>`}).join(""):`<div class="empty-state"><span>🌱</span><strong>${items.length?"条件に合う作品がありません":"ここからコレクションを育てよう"}</strong><p>${items.length?"検索や絞り込み条件を変えてみてください。":"「作品を追加」から、好きな作品を登録できます。"}</p></div>`;
}
function openDialog(item){
  $("itemForm").reset();$("itemId").value=item?.id||"";$("dialogTitle").textContent=item?"作品を編集":"作品を追加";
  $("itemTitle").value=item?.title||"";$("itemCategory").value=item?.category|| (activeCategory==="all"?"game":activeCategory);
  $("itemStatus").value=item?.status||"未着手";$("itemRating").value=String(item?.rating||0);
  $("itemNote").value=item?.note||"";$("itemLink").value=item?.link||"";
  $("deleteButton").hidden=!item;$("itemDialog").showModal();
}
$("addButton").addEventListener("click",()=>openDialog());
$("closeDialog").addEventListener("click",()=>$("itemDialog").close());
$("itemDialog").addEventListener("click",e=>{if(e.target===$("itemDialog"))$("itemDialog").close()});
$("itemForm").addEventListener("submit",e=>{
  e.preventDefault();const id=$("itemId").value||("item-"+Date.now());
  const old=items.find(x=>x.id===id);
  const item={id,title:$("itemTitle").value.trim(),category:$("itemCategory").value,status:$("itemStatus").value,rating:Number($("itemRating").value),note:$("itemNote").value.trim(),link:validLink($("itemLink").value.trim()),updatedAt:Date.now(),createdAt:old?.createdAt||Date.now()};
  if(!item.title)return;
  if(old)items=items.map(x=>x.id===id?item:x);else items.unshift(item);
  saveItems();render();$("itemDialog").close();showToast(old?"作品を更新しました":"作品を追加しました");
});
$("deleteButton").addEventListener("click",()=>{
  const id=$("itemId").value;if(!id||!confirm("この作品を削除しますか？"))return;
  items=items.filter(x=>x.id!==id);saveItems();render();$("itemDialog").close();showToast("作品を削除しました");
});
$("itemGrid").addEventListener("click",e=>{const card=e.target.closest(".item-card");if(card&&!e.target.closest("a"))openDialog(items.find(x=>x.id===card.dataset.id))});
$("itemGrid").addEventListener("keydown",e=>{if((e.key==="Enter"||e.key===" ")&&e.target.matches(".item-card")){e.preventDefault();openDialog(items.find(x=>x.id===e.target.dataset.id))}});
document.querySelectorAll(".category-card").forEach(btn=>btn.addEventListener("click",()=>{activeCategory=btn.dataset.category;render();$("collectionSection").scrollIntoView({behavior:"smooth",block:"start"})}));
$("showAllButton").addEventListener("click",()=>{activeCategory="all";render();$("collectionSection").scrollIntoView({behavior:"smooth",block:"start"})});
["searchInput","statusFilter","sortSelect"].forEach(id=>$(id).addEventListener(id==="searchInput"?"input":"change",render));
$("exportButton").addEventListener("click",()=>{
  const blob=new Blob([JSON.stringify({app:"Hobby Hub",version:1,exportedAt:new Date().toISOString(),items},null,2)],{type:"application/json"});
  const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="hobby-hub-backup.json";a.click();URL.revokeObjectURL(url);showToast("バックアップを書き出しました");
});
$("importButton").addEventListener("click",()=>$("importFile").click());
$("importFile").addEventListener("change",async e=>{
  const file=e.target.files?.[0];if(!file)return;
  try{const data=JSON.parse(await file.text());const incoming=Array.isArray(data)?data:data.items;if(!Array.isArray(incoming)||!incoming.every(x=>x&&typeof x.title==="string"&&categories[x.category]))throw new Error("invalid");
    if(!confirm("現在の作品データをバックアップの内容に置き換えます。よろしいですか？"))return;
    items=incoming.map(x=>({id:String(x.id||("item-"+Date.now()+Math.random())),title:x.title.slice(0,100),category:x.category,status:["未着手","進行中","完了","保留"].includes(x.status)?x.status:"未着手",rating:Math.max(0,Math.min(5,Number(x.rating)||0)),note:String(x.note||"").slice(0,500),link:validLink(x.link||""),createdAt:Number(x.createdAt)||Date.now(),updatedAt:Number(x.updatedAt)||Date.now()}));
    saveItems();render();showToast("バックアップを復元しました");
  }catch{showToast("読み込めませんでした。JSONファイルを確認してください");}
  finally{e.target.value=""}
});
render();

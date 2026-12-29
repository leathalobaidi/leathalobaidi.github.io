// Public pages use a selection of scans. Studio access keeps the full set separate.
let studioPlates=null;
const studioReady=async()=>{
  const token=location.hash.match(/^#(archive|portraits|syria|collection|exhibition)~([\w-]{43})$/);
  if(!token)return;
  // The access material stays in the fragment, never in a request or persistent storage.
  history.replaceState(null,'','#'+token[1]);
  const notice=document.querySelector('#studio-loading');
  notice.hidden=false;
  try{
    const raw=Uint8Array.from(atob(token[2].replaceAll('-','+').replaceAll('_','/')+'='),s=>s.charCodeAt(0));
    const key=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['decrypt']);
    const scans=new Map();
    async function unpack(number){
      const res=await fetch('plates-'+number+'.bin',{credentials:'omit'});
      if(!res.ok)throw new Error();
      const data=new Uint8Array(await res.arrayBuffer());
      const bytes=new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:data.subarray(0,12)},key,data.subarray(12)));
      const end=bytes.indexOf(10);
      const manifest=JSON.parse(new TextDecoder().decode(bytes.subarray(0,end)));
      let start=end+1;
      for(const [name,length] of manifest){
        const src=new Blob([bytes.subarray(start,start+length)],{type:'image/webp'});
        scans.set(name,URL.createObjectURL(src));start+=length;
      }
      if(start!==bytes.length)throw new Error();
    }
    await unpack(0);
    notice.querySelector('span').textContent='Loading the world index…';
    await unpack(1);
    if(scans.size!==210)throw new Error();
    studioPlates=scans;
    document.documentElement.classList.add('studio-edition');
    notice.hidden=true;
  }catch{
    notice.innerHTML='<p>The studio scans could not open. Check your connection and reopen the full private link.</p><button>View the artist’s edition</button>';
    await new Promise(resolve=>notice.querySelector('button').onclick=resolve);
    notice.hidden=true;
  }
};
(async()=>{
  await studioReady();
  const asset=document.createElement('script');
  asset.src='exhibition.js?v=2';
  asset.onload=()=>{
    if(location.hash && !['#collection','#syria','#portraits','#originals','#world-originals'].includes(location.hash)){
      const target=document.getElementById(location.hash.slice(1));
      if(target)target.scrollIntoView({behavior:'instant'});
    }
    if(location.hash==='#exhibition')scrollTo({top:0,behavior:'instant'});
    document.documentElement.classList.remove('starting');
  };
  asset.onerror=()=>{document.documentElement.classList.remove('starting');document.querySelector('#studio-loading').hidden=false;document.querySelector('#studio-loading').textContent='The exhibition could not load. Please refresh the page.'};
  document.body.append(asset);
})();

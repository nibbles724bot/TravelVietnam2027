(() => {
  'use strict';
  const photos = window.VN_PLACE_PHOTOS || [];
  const weakTerms = new Set(['飯店入住、休息','飯店早餐','早餐、退房','早餐、出發','先到飯店寄放行李','按摩','河岸散步','必要時取皮拖鞋']);
  const normalize = value => value.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  function match(event) {
    const title = event.querySelector('h3')?.textContent || '';
    const heading = normalize(title);
    const query = [...event.querySelectorAll('a[href*="google.com/maps"]')].map(link => {
      const url = new URL(link.href);
      return [url.searchParams.get('query'),url.searchParams.get('destination'),url.searchParams.get('cid')].filter(Boolean).join(' ');
    }).join(' ');
    if (/Restaurants near|Restaurants Cam/i.test(query)) return null;
    const destination = normalize(query);
    let best;
    for (const photo of photos) {
      let score = 0;
      for (const term of photo.matchTerms || []) {
        if (weakTerms.has(term)) continue;
        const key = normalize(term);
        if (!key) continue;
        if (heading.includes(key)) score += 120 + Math.min(key.length,60);
        if (destination.includes(key)) score += 220 + Math.min(key.length,60);
      }
      if (!score) continue;
      if (/前往|出發|取行李|離開|退房/.test(title)) score -= 75;
      if (/辦理報到|辦理登機|頂樓泳池/.test(title)) score += 50;
      if (!best || score > best.score) best = {photo,event,score};
    }
    return best || null;
  }
  let dialog;
  let trigger;
  function photoDialog() {
    if (dialog) return dialog;
    dialog = document.createElement('dialog');
    dialog.id = 'place-photo-dialog';
    dialog.className = 'place-photo-dialog';
    dialog.setAttribute('aria-labelledby','place-photo-title');
    const close = document.createElement('button');
    close.type = 'button'; close.className = 'photo-close'; close.textContent = '×';
    close.setAttribute('aria-label','關閉照片');
    const title = document.createElement('h3');title.id = 'place-photo-title';
    const img = document.createElement('img');img.decoding = 'async';
    const credit = document.createElement('p');credit.className = 'small photo-credit';
    close.addEventListener('click',()=>dialog.close());
    dialog.addEventListener('click',event=>{
      if(event.target!==dialog)return;
      const rect=dialog.getBoundingClientRect();
      if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)dialog.close();
    });
    dialog.addEventListener('close',()=>trigger?.focus({preventScroll:true}));
    dialog.append(close,title,img,credit);document.body.append(dialog);
    return dialog;
  }
  function creditFor(photo) {
    if(photo.userProvided)return document.createDocumentFragment();
    const label=document.createElement('span');label.textContent='照片來源：';
    const link=document.createElement(photo.sourceUrl?'a':'span');link.textContent=photo.credit;
    if(photo.sourceUrl){link.href=photo.sourceUrl;link.target='_blank';link.rel='noopener noreferrer';}
    const fragment=document.createDocumentFragment();fragment.append(label,link);
    if(photo.licenseUrl){const license=document.createElement('a');license.href=photo.licenseUrl;license.target='_blank';license.rel='noopener noreferrer';license.textContent=photo.license;fragment.append(' · ',license);}
    return fragment;
  }
  function addPhoto(event,photo) {
    const body=event.querySelector('h3')?.parentElement;if(!body)return;
    const figure=document.createElement('figure');figure.className='place-photo';figure.dataset.photoId=photo.id;
    if(photo.display==='thumbnail'||photo.id==='dragon-bridge')figure.classList.add('place-photo--thumbnail');
    const button=document.createElement('button');button.type='button';button.className='photo-open';
    const alt=photo.alt?.zh||photo.alt?.['zh-Hant']||photo.id;
    button.setAttribute('aria-label','查看 '+alt+' 的照片');
    const img=document.createElement('img');img.src=photo.localsrc||photo.src;
    if(photo.srcset)img.srcset=photo.srcset;
    img.sizes=figure.classList.contains('place-photo--thumbnail')?'132px':'(max-width:640px) 240px, 320px';
    img.width=photo.width||480;img.height=photo.height||300;img.alt=alt;img.loading='lazy';img.decoding='async';img.fetchPriority='low';
    img.addEventListener('error',()=>{figure.hidden=true;figure.dataset.retryPhoto='true';});
    button.append(img);
    button.addEventListener('click',()=>{
      trigger=button;const modal=photoDialog();
      modal.querySelector('h3').textContent=alt;
      const full=modal.querySelector('img');full.src=navigator.onLine ? (photo.localsrc||photo.src) : (img.currentSrc||photo.localsrc||photo.src);full.alt=alt;full.width=photo.width||480;full.height=photo.height||300;
      const credit=modal.querySelector('.photo-credit');credit.replaceChildren(creditFor(photo));credit.hidden=!credit.hasChildNodes();modal.showModal();
    });
    const caption=document.createElement('figcaption');caption.append(creditFor(photo));figure.append(button);if(caption.hasChildNodes())figure.append(caption);body.append(figure);
  }
  window.addEventListener('online',()=>{
    for(const figure of document.querySelectorAll('.place-photo[data-retry-photo]')){
      delete figure.dataset.retryPhoto;figure.hidden=false;const img=figure.querySelector('img');img.src=img.getAttribute('src');
    }
  });
  for(const section of document.querySelectorAll('#days > section')) {
    const chosen=new Map();
    for(const event of section.querySelectorAll('.event')) {
      const candidate=match(event);if(!candidate)continue;
      const previous=chosen.get(candidate.photo.id);
      if(!previous||candidate.score>previous.score)chosen.set(candidate.photo.id,candidate);
    }
    for(const {photo,event} of chosen.values())addPhoto(event,photo);
    // The Han Market stop includes a separately named café inside the market.
    const market=[...section.querySelectorAll('.event')].find(event=>event.querySelector('h3')?.textContent==='韓市場');
    const trinh=photos.find(photo=>photo.id==='trinh-han-market');
    if(market&&trinh)addPhoto(market,trinh);
  }
})();

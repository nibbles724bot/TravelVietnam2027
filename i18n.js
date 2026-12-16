(() => {
  'use strict';
  const supported = ['zh-Hant', 'en', 'vi'];
  const messages = window.VN_TRANSLATIONS || {};
  const textSources = new WeakMap();
  const attributeSources = new WeakMap();
  const missing = new Set();
  const attributes = ['aria-label', 'alt', 'title', 'placeholder'];
  const picker = document.getElementById('language-select');
  const languagePicker = document.getElementById('language-picker');
  const languageTrigger = document.getElementById('language-trigger');
  const languageMenu = document.getElementById('language-menu');
  const languageCurrent = document.getElementById('language-current');
  const languageOptions = [...document.querySelectorAll('[data-language-option]')];
  let language = 'zh-Hant';
  let phrasePattern;
  const hasChinese = value => /[\u3400-\u9fff]/u.test(value);
  const escapeRegExp = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const excluded = node => node.parentElement?.closest('script, style, textarea, [translate="no"]');
  const names = {en: 'English', vi: 'Tiếng Việt', 'zh-Hant': '繁體中文'};
  function rebuildPhrases() {
    const keys = Object.keys(messages).filter(key => key.length > 1 && hasChinese(key)).sort((a,b) => b.length-a.length);
    phrasePattern = keys.length ? new RegExp(keys.map(escapeRegExp).join('|'), 'gu') : null;
  }
  function pair(en, vi) { return language === 'vi' ? vi : en; }
  function displayDate(value) { const [month,day]=value.split('/'); return language==='vi' ? `${day.padStart(2,'0')}/${month.padStart(2,'0')}` : value; }
  function format(source) {
    let m;
    if ((m = source.match(/^已準備 (\d+) \/ (\d+) 項 · 剩餘 (\d+) 項$/))) return pair(`Packed ${m[1]} / ${m[2]} · ${m[3]} remaining`, `Đã chuẩn bị ${m[1]} / ${m[2]} · Còn ${m[3]} món`);
    if ((m = source.match(/^已完成 (\d+) \/ (\d+)$/))) return pair(`Completed ${m[1]} / ${m[2]}`, `Đã xong ${m[1]} / ${m[2]}`);
    if ((m = source.match(/^還有 (\d+) 項待處理$/))) return pair(`${m[1]} ${m[1] === '1' ? 'task' : 'tasks'} remaining`, `Còn ${m[1]} việc cần làm`);
    if ((m = source.match(/^(\d+) 項待處理／共 (\d+) 項$/))) return pair(`${m[1]} remaining / ${m[2]} total`, `Còn ${m[1]} / tổng ${m[2]} việc`);
    if ((m = source.match(/^已完成 (\d+) 項$/))) return pair(`${m[1]} completed`, `Đã xong ${m[1]} việc`);
    if ((m = source.match(/^(\d+) 項(待確認|待處理|待辦)$/))) return pair(`${m[1]} ${m[2] === '待確認' ? 'to confirm' : 'to do'}`, `${m[1]} ${m[2] === '待確認' ? 'cần xác nhận' : 'việc cần làm'}`);
    if ((m = source.match(/^(\d+) 項$/))) return pair(`${m[1]} ${m[1] === '1' ? 'item' : 'items'}`, `${m[1]} mục`);
    if ((m = source.match(/^(\d+) 段路線$/))) return pair(`${m[1]} route ${m[1] === '1' ? 'segment' : 'segments'}`, `${m[1]} chặng`);
    if ((m = source.match(/^(\d+) 天$/))) return pair(`${m[1]} ${m[1] === '1' ? 'day' : 'days'}`, `${m[1]} ngày`);
    if ((m = source.match(/^(\d{4}) 年 (\d{1,2}) 月$/))) return language === 'vi' ? `Tháng ${m[2]}, ${m[1]}` : new Intl.DateTimeFormat('en', {month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(Date.UTC(Number(m[1]), Number(m[2])-1, 1)));
    if ((m = source.match(/^已切換到第 (\d+) 天$/))) return pair(`Switched to Day ${m[1]}`, `Đã chuyển sang ngày ${m[1]}`);
    if ((m = source.match(/^(← )?第 (\d+) 天( →)?$/))) return `${m[1] || ''}${pair('Day', 'Ngày')} ${m[2]}${m[3] || ''}`;
    if ((m = source.match(/^第 (\d+) 天 (.+)$/))) return pair(`Day ${m[1]} ${translate(m[2])}`, `Ngày ${m[1]} ${translate(m[2])}`);
    if ((m = source.match(/^已開啟(.+)$/))) return pair(`Opened ${translate(m[1])}`, `Đã mở ${translate(m[1])}`);
    if ((m = source.match(/^標記已處理：(.+)$/))) return pair(`Mark complete: ${translate(m[1])}`, `Đánh dấu đã xong: ${translate(m[1])}`);
    if ((m = source.match(/^開啟第 (\d+) 天所有景點的 Google 地圖$/))) return pair(`Open all Day ${m[1]} places in Google Maps`, `Mở tất cả địa điểm ngày ${m[1]} trên Google Maps`);
    if ((m = source.match(/^在 Google 地圖開啟(.+)的(開車路線|步行路線)$/))) return pair(`Open ${translate(m[1])} ${m[2] === '開車路線' ? 'driving' : 'walking'} directions in Google Maps`, `Mở đường ${m[2] === '開車路線' ? 'đi ô tô' : 'đi bộ'} cho ${translate(m[1])} trên Google Maps`);
    if ((m = source.match(/^開啟 (.+) 的(.+)$/))) return pair(`Open ${translate(m[2])} for ${translate(m[1])}`, `Mở ${translate(m[2])} cho ${translate(m[1])}`);
    if ((m = source.match(/^查看 (.+) 的照片$/))) return pair(`View photo of ${translate(m[1])}`, `Xem ảnh ${translate(m[1])}`);
    if ((m = source.match(/^致電 (.+)：(.+)$/))) return pair(`Call ${translate(m[1])}: ${m[2]}`, `Gọi ${translate(m[1])}: ${m[2]}`);
    if ((m = source.match(/^複製 (.+) 的越南文地址$/))) return pair(`Copy the Vietnamese address of ${translate(m[1])}`, `Sao chép địa chỉ tiếng Việt của ${translate(m[1])}`);
    if ((m = source.match(/^建議 (\d{2}\/\d{2}) 前(.+)$/))) return pair(`Suggested by ${displayDate(m[1])}: ${translate(m[2])}`, `Gợi ý trước ${displayDate(m[1])}: ${translate(m[2])}`);
    if ((m = source.match(/^(\d{2}\/\d{2}) 再次確認$/))) return pair(`Reconfirm on ${displayDate(m[1])}`, `Xác nhận lại vào ${displayDate(m[1])}`);
    return null;
  }
  function translate(raw) {
    if (language === 'zh-Hant' || !raw) return raw;
    const trimmed = raw.trim();
    if (!trimmed) return raw;
    let value = messages[trimmed]?.[language];
    if (value === undefined) value = format(trimmed);
    if (value == null) value = phrasePattern ? trimmed.replace(phrasePattern, key => messages[key][language] || key) : trimmed;
    value = value.replace(/(\d+) 項待處理/g, (_, count) => pair(`${count} to do`, `${count} việc cần làm`));
    if (hasChinese(value)) missing.add(trimmed);
    return raw.slice(0, raw.indexOf(trimmed)) + value + raw.slice(raw.indexOf(trimmed) + trimmed.length);
  }
  function translateText(node) {
    if (excluded(node)) return;
    const current = node.nodeValue;
    let record = textSources.get(node);
    if (!record || current !== record.rendered) record = {source: current, rendered: current};
    const rendered = translate(record.source);
    record.rendered = rendered;
    textSources.set(node, record);
    if (current !== rendered) node.nodeValue = rendered;
  }
  function translateAttribute(element, attribute) {
    if (element.closest('[translate="no"]')) return;
    const current = element.getAttribute(attribute);
    if (current === null) return;
    const records = attributeSources.get(element) || {};
    let record = records[attribute];
    if (!record || current !== record.rendered) record = {source: current, rendered: current};
    record.rendered = translate(record.source);
    records[attribute] = record;
    attributeSources.set(element, records);
    if (current !== record.rendered) element.setAttribute(attribute, record.rendered);
  }
  function visit(root) {
    if (root.nodeType === Node.TEXT_NODE) return translateText(root);
    if (![Node.ELEMENT_NODE, Node.DOCUMENT_NODE].includes(root.nodeType)) return;
    if (root.nodeType === Node.ELEMENT_NODE) {
      if (root.matches('script,style,textarea,[translate="no"]')) return;
      for (const attribute of attributes) translateAttribute(root, attribute);
    }
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        if (node.nodeType === Node.ELEMENT_NODE && node.matches('script,style,textarea,[translate="no"]')) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    let node;
    while ((node = walker.nextNode())) {
      if (node.nodeType === Node.TEXT_NODE) translateText(node);
      else for (const attribute of attributes) translateAttribute(node, attribute);
    }
  }
  function sourceText(root) {
    if (!root) return '';
    if (root.nodeType === Node.TEXT_NODE) return textSources.get(root)?.source ?? root.nodeValue;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let result = '', node;
    while ((node = walker.nextNode())) result += textSources.get(node)?.source ?? node.nodeValue;
    return result;
  }
  function setLanguage(next, {save = true, announce = true} = {}) {
    if (!supported.includes(next)) next = 'zh-Hant';
    language = next;
    missing.clear();
    document.documentElement.lang = next;
    if (picker) picker.value = next;
    if (languageCurrent) { languageCurrent.textContent = names[next]; languageCurrent.lang = next; }
    for (const option of languageOptions) option.setAttribute('aria-checked', String(option.dataset.languageOption === next));
    visit(document.documentElement);
    if (save) { try { localStorage.setItem('vn2027-language', next); } catch {} }
    const url = new URL(location.href);
    if (save || url.searchParams.has('lang')) {
      if (next === 'zh-Hant') url.searchParams.delete('lang');
      else url.searchParams.set('lang', next);
      if (url.href !== location.href) history.replaceState(history.state, '', url.href);
    }
    const status = document.getElementById('language-status');
    if (status && announce) status.textContent = next === 'zh-Hant' ? `語言已切換為${names[next]}` : next === 'vi' ? `Đã chuyển sang ${names[next]}` : `Language changed to ${names[next]}`;
    document.dispatchEvent(new CustomEvent('trip-language-change', {detail:{language:next}}));
  }
  function addMessages(extra) {
    Object.assign(messages, extra);
    rebuildPhrases();
    visit(document.documentElement);
  }
  rebuildPhrases();
  window.VNI18n = {setLanguage, sourceText, addMessages, translate, get language() {return language;}, getMissing() {return [...missing];}};
  const queryLanguage = new URLSearchParams(location.search).get('lang');
  try { language = queryLanguage || localStorage.getItem('vn2027-language') || 'zh-Hant'; } catch { language = queryLanguage || 'zh-Hant'; }
  setLanguage(language, {save:!!queryLanguage, announce:false});
  picker?.addEventListener('change', () => setLanguage(picker.value));
  function closeLanguageMenu(restoreFocus = false) {
    if (!languageMenu || languageMenu.hidden) return;
    languageMenu.hidden = true;
    languageTrigger?.setAttribute('aria-expanded', 'false');
    if (restoreFocus) languageTrigger?.focus({preventScroll:true});
  }
  function openLanguageMenu(index) {
    if (!languageMenu) return;
    languageMenu.hidden = false;
    languageTrigger.setAttribute('aria-expanded', 'true');
    const selected = languageOptions.findIndex(option => option.dataset.languageOption === language);
    languageOptions[index ?? Math.max(selected, 0)]?.focus({preventScroll:true});
  }
  languageTrigger?.addEventListener('click', () => {
    if (languageMenu.hidden) openLanguageMenu();
    else closeLanguageMenu(true);
  });
  languageTrigger?.addEventListener('keydown', event => {
    if (!['ArrowDown','ArrowUp'].includes(event.key)) return;
    event.preventDefault();
    openLanguageMenu(event.key === 'ArrowUp' ? languageOptions.length - 1 : undefined);
  });
  for (const option of languageOptions) {
    option.addEventListener('click', () => {
      setLanguage(option.dataset.languageOption);
      closeLanguageMenu(true);
    });
  }
  languagePicker?.addEventListener('keydown', event => {
    if (languageMenu.hidden) return;
    if (event.key === 'Escape') {
      event.preventDefault();event.stopPropagation();closeLanguageMenu(true);return;
    }
    if (event.key === 'Tab') {
      requestAnimationFrame(() => closeLanguageMenu());return;
    }
    if (!languageMenu.contains(event.target)) return;
    const index = languageOptions.indexOf(document.activeElement);
    const destinations = {ArrowDown:(index+1)%languageOptions.length,ArrowUp:(index-1+languageOptions.length)%languageOptions.length,Home:0,End:languageOptions.length-1};
    if (!(event.key in destinations)) return;
    event.preventDefault();languageOptions[destinations[event.key]]?.focus();
  });
  document.addEventListener('pointerdown', event => {
    if (!languagePicker?.contains(event.target)) closeLanguageMenu();
  });
  languagePicker?.addEventListener('focusout', event => {
    if (!languagePicker.contains(event.relatedTarget)) closeLanguageMenu();
  });

  window.addEventListener('popstate', () => {
    const explicitLanguage = new URLSearchParams(location.search).get('lang');
    if (supported.includes(explicitLanguage) && explicitLanguage !== language) setLanguage(explicitLanguage, {announce:false});
  });
  window.addEventListener('storage', event => {
    if (event.key === 'vn2027-language') setLanguage(event.newValue || 'zh-Hant', {save:false});
  });
  const observer = new MutationObserver(records => {
    for (const record of records) {
      if (record.type === 'characterData') translateText(record.target);
      else if (record.type === 'attributes') translateAttribute(record.target, record.attributeName);
      else for (const node of record.addedNodes) visit(node);
    }
  });
  observer.observe(document.documentElement, {subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:attributes});
})();

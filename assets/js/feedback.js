/* Right-side floating quick menu (피드백 · 맨 위로) and the feedback popup (user 2026-12-22).
   The popup is just a text box and file attachments (user 2026-12-22) and reuses the survey dialog's look
   (.sv classes from survey.css + C's sticker overrides).
   Like the survey, nothing is sent anywhere yet: the text and the attached files' names/sizes stay in this browser
   (localStorage 'polyFeedback.v1'); the files themselves are not kept. */
(() => {
  const KEY = 'polyFeedback.v1';
  const MAX_FILES = 5, MAX_MB = 10;
  const save = rec => { try { const a = JSON.parse(localStorage.getItem(KEY) || '[]'); a.push(rec); localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) {} };
  const ICON = {
    chat: '<path d="M5 5.5h14a2 2 0 0 1 2 2V15a2 2 0 0 1-2 2h-7l-4.5 3.5V17H5a2 2 0 0 1-2-2V7.5a2 2 0 0 1 2-2Z"/><path d="M8 10h8M8 13h5"/>',
    up: '<path d="M12 19V5M6 11l6-6 6 6"/>',
    clip: '<path d="M20 11.5l-7.8 7.8a5 5 0 0 1-7.1-7.1L13 4.3a3.3 3.3 0 0 1 4.7 4.7l-7.9 7.9a1.7 1.7 0 0 1-2.4-2.4L14.6 7.3"/>',
    file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z"/><path d="M14 3v5h5"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>'
  };
  const svg = (k, cls = '') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`;
  const size = b => b < 1024 * 1024 ? Math.max(1, Math.round(b / 1024)) + 'KB' : (b / 1024 / 1024).toFixed(1) + 'MB';

  /* ---------- the quick menu ---------- */
  const quick = document.createElement('nav');
  quick.className = 'quick';
  quick.setAttribute('aria-label', '퀵메뉴');
  quick.innerHTML = `
    <button class="qk qk-fb" type="button">${svg('chat', 'qk-ic')}<span>피드백</span></button>
    <a class="qk qk-top" href="#top" aria-label="맨 위로">${svg('up', 'qk-ic')}</a>`;
  document.body.appendChild(quick);
  const hero = document.querySelector('.hero');
  if (hero) new IntersectionObserver(([e]) => quick.classList.toggle('is-past', !e.isIntersecting), { rootMargin: '-120px 0px 0px 0px' }).observe(hero);

  /* ---------- the popup: text + attachments ---------- */
  const dlg = document.createElement('dialog');
  dlg.className = 'sv fb';
  dlg.setAttribute('aria-labelledby', 'fbTitle');
  dlg.innerHTML = `
    <form class="sv-card" method="dialog" novalidate>
      <button class="sv-x" type="button" value="close" aria-label="닫기">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
      <div class="sv-head">
        <span class="sv-kind">피드백</span>
        <h2 id="fbTitle">이 페이지, <b>어떠셨어요?</b></h2>
        <p>좋았던 점도 고칠 점도 모두 반가워요. 화면 캡처를 붙여 주시면 더 좋아요.</p>
      </div>
      <label class="sv-q sv-note">
        <span class="sv-legend">내용</span>
        <textarea name="text" rows="5" maxlength="1000" placeholder="예) 1분 맛보기 영상이 휴대폰에서 조금 작게 보여요."></textarea>
      </label>
      <div class="sv-q">
        <span class="sv-legend">첨부 파일 <small>(선택 · 이미지·PDF, 최대 ${MAX_FILES}개, 각 ${MAX_MB}MB)</small></span>
        <label class="fb-drop">
          <input type="file" name="files" accept="image/*,application/pdf" multiple>
          ${svg('clip', 'fb-drop-ic')}<span><b>파일 선택</b> 또는 여기에 끌어다 놓기</span>
        </label>
        <ul class="fb-files" aria-live="polite"></ul>
      </div>
      <p class="sv-err" role="alert"></p>
      <div class="sv-actions">
        <button class="sv-later" type="button" value="later">다음에 할게요</button>
        <button class="sv-send" type="submit">보내기<span class="sv-go" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span></button>
      </div>
    </form>
    <div class="sv-card sv-thanks" hidden>
      <img class="sv-big" src="assets/img/emoji3d/party.webp" width="96" height="96" alt="" aria-hidden="true">
      <h2>고마워요!</h2>
      <p>보내 주신 의견은 페이지를 다듬는 데 꼭 참고할게요.</p>
      <div class="sv-actions"><button class="sv-later" type="button" value="done">닫기</button></div>
    </div>`;
  document.body.appendChild(dlg);
  const form = dlg.querySelector('form'), thanks = dlg.querySelector('.sv-thanks'), err = dlg.querySelector('.sv-err');
  const drop = dlg.querySelector('.fb-drop'), input = drop.querySelector('input'), list = dlg.querySelector('.fb-files');
  let files = [];

  function render() {
    list.innerHTML = '';
    files.forEach((f, i) => {
      const li = document.createElement('li');
      const isImg = f.type.startsWith('image/');
      li.innerHTML = `<span class="fb-thumb">${isImg ? '<img alt="">' : svg('file', 'fb-file-ic')}</span>
        <span class="fb-name"><b></b><small>${size(f.size)}</small></span>
        <button type="button" class="fb-rm" aria-label="첨부 삭제">${svg('x')}</button>`;
      li.querySelector('b').textContent = f.name;
      if (isImg) { const url = URL.createObjectURL(f); const img = li.querySelector('img'); img.src = url; img.onload = () => URL.revokeObjectURL(url); }
      li.querySelector('.fb-rm').addEventListener('click', () => { files.splice(i, 1); render(); });
      list.appendChild(li);
    });
    drop.classList.toggle('is-full', files.length >= MAX_FILES);
  }
  function add(picked) {
    err.textContent = '';
    for (const f of picked) {
      if (!/^image\//.test(f.type) && f.type !== 'application/pdf') { err.textContent = '이미지나 PDF만 첨부할 수 있어요.'; continue; }
      if (f.size > MAX_MB * 1024 * 1024) { err.textContent = `${MAX_MB}MB보다 큰 파일은 첨부할 수 없어요.`; continue; }
      if (files.length >= MAX_FILES) { err.textContent = `파일은 ${MAX_FILES}개까지 첨부할 수 있어요.`; break; }
      if (!files.some(g => g.name === f.name && g.size === f.size)) files.push(f);
    }
    render();
  }
  input.addEventListener('change', () => { add([...input.files]); input.value = ''; });
  ['dragenter', 'dragover'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.add('is-over'); }));
  ['dragleave', 'drop'].forEach(t => drop.addEventListener(t, () => drop.classList.remove('is-over')));
  drop.addEventListener('drop', e => { e.preventDefault(); add([...e.dataTransfer.files]); });

  function open() {
    form.reset(); files = []; render(); err.textContent = ''; form.hidden = false; thanks.hidden = true;
    dlg.showModal();
    dlg.classList.remove('is-in'); void dlg.offsetWidth; dlg.classList.add('is-in');
  }
  quick.querySelector('.qk-fb').addEventListener('click', open);
  form.querySelector('textarea').addEventListener('input', () => { err.textContent = ''; });
  dlg.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (b && ['close', 'later', 'done'].includes(b.value)) { e.preventDefault(); dlg.close(); }
    else if (e.target === dlg) dlg.close();
  });
  form.addEventListener('submit', e => {
    e.preventDefault();
    const text = (new FormData(form).get('text') || '').trim();
    if (!text && !files.length) { err.textContent = '내용을 적거나 파일을 첨부해 주세요.'; form.querySelector('textarea').focus(); return; }
    save({ page: 'C', text, files: files.map(f => ({ name: f.name, size: f.size, type: f.type })), at: new Date().toISOString() });
    form.hidden = true; thanks.hidden = false; thanks.querySelector('.sv-later').focus();
  });
  window.PolyFeedback = { open, responses: () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { return []; } } };
})();

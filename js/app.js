/* ═══════════════════════════════════════════════════════════════════════
   المحرّك المشترك: يقرأ window.LESSONS (اللي بتملأه ملفات lessons/*.js)
   ويبني التابات، الشرح، والأسئلة تلقائيًا.
   ═══════════════════════════════════════════════════════════════════════ */

const TOPICS = window.LESSONS || [];

const SKETCHES = [
  `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><g fill="none" stroke="#4a3520" stroke-width="2" stroke-linecap="round"><path d="M30 25 Q50 10 70 25"/><path d="M30 25 V75 M70 25 V75"/><path d="M35 55 H65"/><circle cx="50" cy="55" r="4" fill="#4a3520"/></g></svg>`,
  `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><g fill="none" stroke="#4a3520" stroke-width="2" stroke-linecap="round"><circle cx="50" cy="50" r="28"/><path d="M50 22 V78 M22 50 H78"/><circle cx="50" cy="50" r="5" fill="#4a3520"/></g></svg>`,
  `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><g fill="none" stroke="#4a3520" stroke-width="2" stroke-linecap="round"><rect x="20" y="30" width="24" height="42"/><rect x="56" y="20" width="24" height="52"/><path d="M20 82 H80" stroke-dasharray="4 4"/></g></svg>`,
  `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><g fill="none" stroke="#4a3520" stroke-width="2" stroke-linecap="round"><path d="M15 70 Q30 40 45 55 T75 30 T95 45"/><circle cx="15" cy="70" r="4" fill="#4a3520"/><circle cx="95" cy="45" r="4" fill="#4a3520"/></g></svg>`
];

const topicsEl = document.getElementById('topics');
const topicContentEl = document.getElementById('topicContent');
const overlayEl = document.getElementById('overlay');
const sheetEl = document.getElementById('sheet');
const sheetContentEl = document.getElementById('sheetContent');
const closeBtn = document.getElementById('close');

const cardFilters = {};

/* بناء تابات الدروس */
TOPICS.forEach(t => {
  const btn = document.createElement('button');
  btn.className = 'topic-tab';
  btn.dataset.id = t.id;
  btn.textContent = t.label;
  btn.addEventListener('click', () => openTopic(t.id));
  topicsEl.appendChild(btn);
});

function openTopic(id){
  const topic = TOPICS.find(t => t.id === id);
  if(!topic) return;

  document.querySelectorAll('.topic-tab').forEach(t => {
    t.classList.toggle('active', t.dataset.id === id);
  });

  topicContentEl.innerHTML = '';

  if(topic.placeholder){
    topicContentEl.innerHTML = `
      <div class="placeholder">
        <h3>${topic.label}</h3>
        <p>${topic.placeholder}</p>
      </div>`;
    return;
  }

  const subtabsEl = document.createElement('div');
  subtabsEl.className = 'subtabs';
  topicContentEl.appendChild(subtabsEl);

  const subsectionsEl = document.createElement('div');
  subsectionsEl.className = 'subsections';
  topicContentEl.appendChild(subsectionsEl);

  const subtabDefs = [];
  if(topic.cards && topic.cards.length){
    subtabDefs.push({ id:'explain', label:'📜 الشرح' });
  }
  (topic.quizzes || []).forEach(q => {
    subtabDefs.push({ id:q.id, label:q.label });
  });

  subtabDefs.forEach(def => {
    const subtab = document.createElement('button');
    subtab.className = 'subtab';
    subtab.dataset.id = def.id;
    subtab.textContent = def.label;
    subtab.addEventListener('click', () => openSubtab(topic.id, def.id, subtabsEl, subsectionsEl));
    subtabsEl.appendChild(subtab);

    const section = document.createElement('div');
    section.className = 'subsection';
    section.id = `sub-${topic.id}-${def.id}`;
    subsectionsEl.appendChild(section);

    if(def.id === 'explain'){
      buildExplainSection(topic, section);
    } else {
      const quiz = (topic.quizzes || []).find(q => q.id === def.id);
      if(quiz) buildQuizSection(topic, quiz, section);
    }
  });

  if(subtabDefs.length){
    openSubtab(topic.id, subtabDefs[0].id, subtabsEl, subsectionsEl);
  }
}

function openSubtab(topicId, subtabId, subtabsEl, subsectionsEl){
  subtabsEl.querySelectorAll('.subtab').forEach(t => {
    t.classList.toggle('active', t.dataset.id === subtabId);
  });
  subsectionsEl.querySelectorAll('.subsection').forEach(s => {
    s.classList.remove('sub-on');
  });
  const target = document.getElementById(`sub-${topicId}-${subtabId}`);
  if(target) target.classList.add('sub-on');
  window.scrollTo({top:0, behavior:'smooth'});
}

/* قسم الشرح */
function buildExplainSection(topic, container){
  const filtersEl = document.createElement('div');
  filtersEl.className = 'filters';
  container.appendChild(filtersEl);

  const gridEl = document.createElement('div');
  gridEl.className = 'grid';
  container.appendChild(gridEl);

  const countEl = document.createElement('div');
  countEl.className = 'count-line';
  countEl.innerHTML = 'عدد البطاقات: <span>0</span>';
  container.appendChild(countEl);

  const tags = ['الكل', ...new Set(topic.cards.map(c => c.tag))];
  cardFilters[topic.id] = 'الكل';

  tags.forEach(t => {
    const chip = document.createElement('button');
    chip.className = 'chip' + (t === 'الكل' ? ' active' : '');
    chip.textContent = t;
    chip.addEventListener('click', () => {
      cardFilters[topic.id] = t;
      filtersEl.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      renderCards(topic, gridEl, countEl);
    });
    filtersEl.appendChild(chip);
  });

  renderCards(topic, gridEl, countEl);
}

function renderCards(topic, gridEl, countEl){
  gridEl.innerHTML = '';
  let visible = 0;
  const filter = cardFilters[topic.id];
  topic.cards.forEach((item, i) => {
    if(filter !== 'الكل' && item.tag !== filter) return;
    visible++;
    const card = document.createElement('div');
    card.className = 'card';
    card.style.animationDelay = (visible * 0.04) + 's';
    card.innerHTML = `
      <div class="tag">${item.tag}</div>
      <h3>${item.title}</h3>
      <div class="mini">${item.quick}</div>
      <div class="sketch">${SKETCHES[i % SKETCHES.length]}</div>
    `;
    card.addEventListener('click', () => openSheet(item));
    gridEl.appendChild(card);
  });
  countEl.querySelector('span').textContent = visible;
}

function openSheet(item){
  sheetContentEl.innerHTML = `
    <div class="tag">${item.tag}</div>
    <h2>${item.title}</h2>
    <div class="rule"></div>
    <div class="quick">${item.quick}</div>
    <p>${item.body}</p>
    <ul>${item.points.map(p => `<li>${p}</li>`).join('')}</ul>
    <div class="note">${item.note}</div>
  `;
  overlayEl.classList.add('on');
  document.body.style.overflow = 'hidden';
  sheetEl.scrollTop = 0;
}
function closeSheet(){
  overlayEl.classList.remove('on');
  document.body.style.overflow = '';
}
closeBtn.addEventListener('click', closeSheet);
overlayEl.addEventListener('click', e => { if(e.target === overlayEl) closeSheet(); });
document.addEventListener('keydown', e => { if(e.key === 'Escape') closeSheet(); });

/* بناء بطاقات الأسئلة */
function buildQuizSection(topic, sec, container){
  let html = `<div class="note-top">${sec.note || ''}</div>`;
  sec.questions.forEach((q, i) => {
    if(sec.type === 'mcq'){
      html += `
      <div class="qcard">
        <div class="qnum">سؤال ${i+1}</div>
        <div class="qtext">${q.q}</div>
        <div class="choices">
          ${q.choices.map((c, ci) => `
            <div class="choice" data-q="${i}" data-c="${ci}">${String.fromCharCode(1571 + ci)} - ${c}</div>
          `).join('')}
        </div>
        <div class="feedback" id="fb-${topic.id}-${sec.id}-${i}"></div>
      </div>`;
    } else if(sec.type === 'tf'){
      html += `
      <div class="qcard">
        <div class="qnum">عبارة ${i+1}</div>
        <div class="qtext">${q.q}</div>
        <div class="tf-row">
          <button class="tf-btn" data-q="${i}" data-v="true">✓</button>
          <button class="tf-btn" data-q="${i}" data-v="false">✗</button>
        </div>
        ${q.correction ? `<button class="reveal-btn" data-reveal="tf-${topic.id}-${sec.id}-${i}">التصويب</button>` : ''}
        ${q.correction ? `<div class="answer-box" id="tf-${topic.id}-${sec.id}-${i}"><strong>التصويب:</strong> ${q.correction}</div>` : ''}
        <div class="feedback" id="fb-${topic.id}-${sec.id}-${i}"></div>
      </div>`;
    } else {
      html += `
      <div class="qcard">
        <div class="qnum">سؤال ${i+1}</div>
        <div class="qtext">${q.q}</div>
        <button class="reveal-btn" data-reveal="rv-${topic.id}-${sec.id}-${i}">اعرض الإجابة</button>
        <div class="answer-box" id="rv-${topic.id}-${sec.id}-${i}">${q.a}</div>
      </div>`;
    }
  });
  container.innerHTML = html;
  attachQuizHandlers(topic, sec, container);
}

function attachQuizHandlers(topic, sec, container){
  if(sec.type === 'mcq'){
    container.querySelectorAll('.choice').forEach(el => {
      el.addEventListener('click', () => {
        const qi = +el.dataset.q, ci = +el.dataset.c;
        const q = sec.questions[qi];
        const card = el.closest('.qcard');
        if(card.dataset.answered) return;
        card.dataset.answered = '1';
        card.querySelectorAll('.choice').forEach(c => {
          c.classList.add('disabled');
          if(+c.dataset.c === q.answer) c.classList.add('correct');
        });
        const fb = document.getElementById(`fb-${topic.id}-${sec.id}-${qi}`);
        if(ci === q.answer){
          el.classList.add('correct');
          fb.className = 'feedback on good';
          fb.textContent = '✓ إجابة صحيحة';
        } else {
          el.classList.add('wrong');
          fb.className = 'feedback on bad';
          fb.textContent = `✗ إجابة غير صحيحة — الصواب: ${String.fromCharCode(1571 + q.answer)} - ${q.choices[q.answer]}`;
        }
      });
    });
  }
  if(sec.type === 'tf'){
    container.querySelectorAll('.tf-btn').forEach(el => {
      el.addEventListener('click', () => {
        const qi = +el.dataset.q;
        const q = sec.questions[qi];
        const card = el.closest('.qcard');
        if(card.dataset.answered) return;
        card.dataset.answered = '1';
        const chosen = el.dataset.v === 'true';
        card.querySelectorAll('.tf-btn').forEach(b => {
          b.classList.add('disabled');
          if((b.dataset.v === 'true') === q.answer) b.classList.add('correct');
        });
        const fb = document.getElementById(`fb-${topic.id}-${sec.id}-${qi}`);
        if(chosen === q.answer){
          fb.className = 'feedback on good';
          fb.textContent = '✓ إجابة صحيحة';
        } else {
          el.classList.add('wrong');
          fb.className = 'feedback on bad';
          fb.textContent = `✗ إجابة غير صحيحة — الصواب: ${q.answer ? '✓' : '✗'}`;
        }
      });
    });
  }
  container.querySelectorAll('.reveal-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const box = document.getElementById(btn.dataset.reveal);
      if(!box) return;
      box.classList.toggle('on');
      btn.textContent = box.classList.contains('on') ? 'أخفِ الإجابة' : 'اعرض الإجابة';
    });
  });
}

/* البدء: افتح أول درس */
if(TOPICS.length){
  openTopic(TOPICS[0].id);
} else {
  topicContentEl.innerHTML = `<div class="placeholder"><h3>لا توجد دروس</h3><p>أضف ملفات في <code>lessons/</code> ثم اربطها في <code>index.html</code>.</p></div>`;
}

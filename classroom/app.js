import { icon } from './icons.js';
import { image, fromFile, canvas } from './fish.js';
import { photo, findMarks, cut, maskAnimal, identify, coloredExample } from './scan.js';
import { setScene, setWorks, setPause, setNumbers, pick } from './stage.js';
import { guide, groups, byId } from './guide.js';
import { worksheet } from './print.js';
import { names as oldNames, sheet as oldSheet, example } from './animals.js';
const $ = (s) => document.querySelector(s);
const modal = $('#modal'),
  studentPage = $('#student'),
  toast = $('#notice');
const visiting = new URLSearchParams(location.search).has('join');
const link = new URLSearchParams(location.hash.slice(1));
const join = visiting ? link.get('room') || 'invalid' : null;
let teacher = null;
const validId = /^[A-Za-z0-9_-]{20,200}$/;

const button = (id, label, symbol, style = '') =>
  `<button id="${id}" class="${style}">${icon(symbol)}${label}</button>`;
function action(id, symbol, label, show = true) {
  const btn = $('#' + id);
  btn.innerHTML = icon(symbol) + (show ? label : '');
  btn.title = label;
  btn.setAttribute('aria-label', label);
}
let timer, updateInvite;
function notice(msg) {
  (modal.open ? modal : document.body).append(toast);
  toast.textContent = msg;
  toast.className = 'show';
  clearTimeout(timer);
  timer = setTimeout(() => (toast.className = ''), 3600);
}
function panel(title, body, wide = false) {
  updateInvite = null;
  document.body.append(toast);
  modal.className = wide ? 'wide' : '';
  modal.innerHTML = `<div class="heading"><h1 id="title">${title}</h1><button id="close" aria-label="닫기">${icon('x')}</button></div>${body}`;
  $('#close').onclick = () => modal.close();
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
}
modal.onclose = () => {
  updateInvite = null;
  document.body.append(toast);
  modal.innerHTML = '';
};
modal.onclick = (e) => {
  if (e.target === modal) {
    const r = modal.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      modal.close();
  }
};

async function api(data) {
  const app = visiting ? link.get('app') : teacher?.app;
  if (!app || !validId.test(app)) throw Error('410');
  if (visiting && !['status', 'send'].includes(data.action)) throw Error('403');
  const payload = JSON.stringify(visiting ? data : { ...data, owner: teacher.owner });
  for (let attempt = 0; attempt < 3; attempt++) {
    const r = await fetch('https://script.google.com/macros/s/' + app + '/exec', {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      body: payload,
      signal: AbortSignal.timeout(38000),
    });
    if (!r.ok) throw Error(r.status);
    let out;
    try {
      out = await r.json();
    } catch {
      throw Error('503');
    }
    if (out.error === 429 && attempt < 2) {
      await new Promise((done) => setTimeout(done, 500 + Math.random() * 1800));
      continue;
    }
    if (out.error) throw Error(out.error);
    return out;
  }
}
const err = (e) =>
  ({
    403: '교사 관리 키를 다시 확인해 주세요.',
    422: '도안 종류와 사진을 확인하고 다시 찍어 주세요.',
    429: '여러 명이 보내고 있어요. 잠시 뒤 다시 눌러 주세요.',
    503: visiting
      ? '선생님께 QR 연결을 확인해 달라고 해 주세요.'
      : '설치 안내에서 setup 실행과 웹 앱 배포 권한을 확인해 주세요.',
    410: '수업이 끝났어요. 새 QR 코드를 받아 주세요.',
    409: '지금은 작품을 받지 않아요. 선생님께 알려 주세요.',
    413: '사진 용량이 커요. 다시 찍어 주세요.',
  })[e.message] || '연결을 확인하고 다시 시도해 주세요.';
const query = new URLSearchParams(location.search);
let habitat = query.get('habitat') === 'river' ? 'river' : 'water';
const mixed = () => habitat === 'river';
const demos = {};
const names = { ...oldNames, ...Object.fromEntries(guide.map((a) => [a.id, a.name])) };
const sheet = (k) => (byId[k] ? worksheet(k) : oldSheet(k));
function switchHabitat(mode) {
  habitat = mode;
  document.body.classList.toggle('river', mixed());
  if (!demos[mode]) {
    const roster = mixed()
      ? [
          ['swallow', 0],
          ['swallow', 3],
          ['swallow', 2],
          ['otter', 1],
          ['otter', 5],
          ['otter', 4],
          ['fish', 0],
          ['fish', 1],
          ['fish', 2],
          ['fish', 3],
        ]
      : [0, 4, 1, 2, 3, 6, 5].map((i) => ['fish', i]);
    demos[mode] = roster.map(([kind, index], i) => ({ num: i + 1, kind, sprite: example(kind, index) }));
  }
  demo = demos[mode];
  for (const btn of document.querySelectorAll('[data-mode]')) {
    btn.setAttribute('aria-pressed', btn.dataset.mode === mode);
  }
  $('#sheet').innerHTML = sheet('pirami');
  changeScene(0);
  render();
}
function picker(selected, printing = false) {
  const options = guide.filter((a) => printing || mixed() || a.zone === 'water');
  const choices = Object.entries(groups)
    .map(([g, label]) => {
      const list = options.filter((a) => a.group === g);
      if (!list.length) return '';
      return `<optgroup label="${label}">${list.map((a) => `<option value="${a.id}">${String(byId[a.id].num).padStart(2, '0')} · ${a.name}</option>`).join('')}</optgroup>`;
    })
    .join('');
  return `<select class="kind" aria-label="동물 도안">${choices}<optgroup label="이전 도안">${(printing || mixed() ? ['fish', 'swallow', 'otter'] : ['fish']).map((k) => `<option value="${k}">기존 · ${names[k]}</option>`).join('')}</optgroup></select>`.replace(
    'value="' + selected + '"',
    'selected value="' + selected + '"',
  );
}
function bindPicker(fn) {
  $('.kind').onchange = (e) => fn(e.target.value);
}
function printDialog(kind = 'beodeulchi') {
  panel(
    '동물 색칠 도안',
    `${picker(kind, true)}<div class="preview">${sheet(kind)}</div>
 <p>한 장에 한 마리씩, A4 가로로 인쇄하세요. <a target="_blank" rel="noopener" href="animals.pdf">39종 PDF</a> · <a target="_blank" rel="noopener" href="index39.pdf">한눈에 보기</a><br>검은 네모와 아래쪽 동그라미가 잘리지 않게 해 주세요.</p>
 <div class="row">${button('goPrint', '한 장 인쇄', 'printer', 'teal')}${button('allPrint', '39종 모두 인쇄', 'printer')}</div>`,
    true,
  );
  bindPicker(printDialog);
  const print = async (kinds) => {
    $('#sheet').innerHTML = kinds.map((k) => '<div class="page">' + sheet(k) + '</div>').join('');
    await document.fonts.ready;
    modal.close();
    window.print();
  };
  $('#goPrint').onclick = () => print([kind]);
  $('#allPrint').onclick = () => print(guide.map((a) => a.id));
}
async function scanResult(pic, points, chosen) {
  const kind = chosen || identify(pic, points);
  if (!kind) {
    show(
      '동물을 골라 주세요',
      `<p>도안의 번호나 이름을 찾아보세요.</p>${picker('beodeulchi')}${button('match', '내 그림 확인', 'check', 'teal block')}`,
    );
    $('#match').onclick = () => scanResult(pic, points, $('.kind').value);
    return;
  }
  if (!mixed() && kind !== 'fish' && byId[kind]?.zone !== 'water') {
    shoot();
    notice('물속 수업이에요. 물속 동물 도안을 찍어 주세요.');
    return;
  }
  const sprite = await cut(pic, points, kind);
  confirmAnimal(sprite, kind, pic, points);
}

const scenes = [
  ['day', '대천천'],
  ['sunset', '노을 진 대천천'],
  ['night', '달빛 대천천'],
];
let custom,
  scene = 0;
function changeScene(i) {
  scene = i;
  setScene(scenes[i]?.[0] || 'custom', i === 3 ? custom : null, mixed());
  $('#place').innerHTML = icon('map-pin') + (scenes[i]?.[1] || '내 배경') + (mixed() ? ' 강변' : '');
}
function backgrounds() {
  panel(
    '배경 바꾸기',
    `<div class="scenes">${[...scenes, ['custom', '내 사진']]
      .map(
        ([key, name], i) =>
          `<button class="option ${i === scene ? 'selected' : ''}" data-i="${i}"><div class="scene ${key}">${i === 3 && !custom ? icon('image-plus') : ''}</div>${name}${i === scene ? icon('check') : ''}</button>`,
      )
      .join('')}</div>
 <input type="file" accept="image/*" id="file" hidden><p>${mixed() ? '하늘, 땅, 물이 위에서부터 약 3분의 1씩 보이는 사진이 좋아요.' : '가로로 긴 사진이 잘 어울려요.'} 내 사진은 이 화면에서만 사용해요.</p>${custom ? button('replace', '다른 사진 고르기', 'images', 'block') : ''}`,
    true,
  );
  if (custom) {
    $('.scene.custom').style.backgroundImage = 'url(' + custom + ')';
    $('#replace').onclick = () => $('#file').click();
  }
  modal.querySelectorAll('.option').forEach(
    (el) =>
      (el.onclick = () => {
        let i = Number(el.dataset.i);
        if (i === 3 && !custom) return $('#file').click();
        changeScene(i);
        modal.close();
      }),
  );
  $('#file').onchange = async (e) => {
    if (!e.target.files.length) return;
    try {
      const src = await fromFile(e.target.files[0]),
        s = Math.min(1, 2400 / src.width, 1600 / src.height);
      const temp = canvas(src.width * s, src.height * s);
      temp.getContext('2d').drawImage(src, 0, 0, temp.width, temp.height);
      custom = temp.toDataURL('image/jpeg', 0.9);
      changeScene(3);
      modal.close();
    } catch {
      notice('다른 사진을 골라 주세요.');
    }
  };
}
let room = null,
  works = [],
  demo = [],
  total = 0,
  accepting = true,
  review = false;
function render() {
  const items = room ? works.filter((w) => w.visible) : demo;
  $('#modes').hidden = !!room;
  setWorks(items);
  $('#count').innerHTML =
    icon('fish') + (room ? items.length + '마리' : '예시 ' + items.length + '마리');
  action('classroom', 'qr-code', room ? '참여 QR' : '수업 시작');
  action(
    'add',
    room ? 'users-round' : 'camera',
    room ? '작품 관리 ' + works.length + '/25' : '내 그림 넣기',
  );
  if (room && !items.length && !$('#empty')) {
    const el = document.createElement('div');
    el.id = 'empty';
    $('#water').append(el);
  }
  if (!room || items.length) $('#empty')?.remove();
  else
    $('#empty').textContent = works.length
      ? '작품 관리에서 그림을 공개해 주세요'
      : '첫 번째 그림을 기다리고 있어요';
}
function reset() {
  teacher = null;
  total = 0;
  offline = false;
  room = null;
  works = [];
  modal.close();
  render();
}
let syncing = false,
  seq = 0,
  applied = 0,
  offline = false;
async function sync(action = 'list', extra = {}) {
  const current = room,
    request = ++seq;
  if (!current || (action === 'list' && syncing)) return;
  if (action === 'list') syncing = true;
  try {
    const data = await api({ ...room, action, known: works.length, ...extra });
    if (current !== room || request < applied) return;
    applied = request;
    offline = false;
    total = data.total;
    accepting = data.open;
    review = data.review;
    let changed = works.length !== data.works.length;
    data.works.forEach(({ visible, art, kind = 'fish' }, i) => {
      let w = works[i];
      if (!w) {
        if (
          !Object.hasOwn(names, kind) ||
          typeof art !== 'string' ||
          !/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(art)
        )
          throw Error(422);

        w = works[i] = { num: i + 1, kind, art };
        image(art)
          .then(async (img) => {
            w.sprite = await maskAnimal(img, kind);
            if (w.visible) w.until = performance.now() + 5000;
          })
          .catch(() => notice('그림을 읽을 수 없어요.'));
      }
      if (w.visible !== visible) {
        changed = true;
        w.visible = visible;
        if (visible) w.until = performance.now() + 5000;
      }
    });
    render();
    updateInvite?.();
    if ($('#collection') && (changed || action === 'open')) manage();
  } catch (e) {
    if (current !== room) return;
    if (['410', '403'].includes(e.message)) {
      reset();
      notice(err(e));
      return;
    }
    if (!offline || action !== 'list') notice(err(e));
    offline = true;
    updateInvite?.();
  } finally {
    if (action === 'list') syncing = false;
    if (current === room && !offline && total > works.length) setTimeout(() => sync(), 180);
  }
}
function connect() {
  panel(
    '교사 계정 연결',
    `<div class="login">
 <p>개인 구글 계정에 만든 수업 관리표를 연결하세요. 학생들은 QR로 바로 참여해요.</p>
 <a class="help" href="setup.html" target="_blank" rel="noopener">처음이신가요? 설치 안내와 코드 열기 ↗</a>
 <label for="url">웹 앱 URL</label>
 <input id="url" type="url" placeholder="https://script.google.com/macros/s/…/exec" autocomplete="off" spellcheck="false">
 <label for="key">교사 관리 키</label>
 <input id="key" type="password" placeholder="교사 설정 탭의 B5 셀" autocomplete="off">
 <p class="hint">화면 공유를 끄고 본인이 배포한 주소만 입력하세요. 관리 키는 이 화면을 새로고침하거나 수업을 끝내면 지워져요.</p>
 ${button('connect', '연결하고 수업 준비', 'arrow-right', 'teal block')}</div>`,
    true,
  );
  $('#connect').onclick = async (e) => {
    const btn = e.currentTarget;
    const app = $('#url')
      .value.trim()
      .match(/^https:\/\/script\.google\.com\/macros\/s\/([\w-]{20,200})\/exec$/)?.[1];
    const owner = $('#key').value.trim();
    if (!app) return notice('/exec로 끝나는 웹 앱 URL을 확인하세요.');
    if (!/^[a-f0-9]{64}$/.test(owner)) return notice('교사 설정 탭의 B5 셀을 복사해 주세요.');
    const config = { app, owner };
    teacher = config;
    btn.disabled = true;
    btn.textContent = '연결하는 중…';
    try {
      const data = await api({ action: 'connect' });
      if (teacher !== config || !btn.isConnected || !modal.open) {
        if (teacher === config) teacher = null;
        return;
      }
      if (!Object.hasOwn(data, 'room')) throw Error(503);
      if (data.room) await resume(data.room);
      else start();
    } catch (e) {
      if (teacher === config) teacher = null;
      notice(err(e));
      btn.disabled = false;
      btn.textContent = '다시 연결';
    }
  };
}
async function resume(next) {
  if (!/^[a-f0-9]{32}$/.test(next.id)) throw Error(503);
  room = next;
  accepting = room.open;
  review = room.review;
  total = 0;
  works = [];
  if (habitat !== room.habitat) switchHabitat(room.habitat);
  render();
  invite();
  await sync();
}
function start() {
  if (room) return invite();
  if (!teacher) return connect();
  panel(
    '새 수업 시작',
    `<p>${mixed() ? '강변 전체에서 도감 속 동물 39종을 모두 만날 수 있어요.' : '물고기와 물속 작은 동물, 붉은귀거북을 만날 수 있어요.'} 최대 25명이 참여할 수 있어요.</p>
 <h3>보낸 그림을 언제 보여 줄까요?</h3>
 <label><input type="radio" name="review" value="no">보내면 바로</label>
 <label><input type="radio" name="review" value="yes" checked>선생님이 확인한 뒤</label>
 <p class="hint">QR은 4시간 동안 유효해요. 잘라낸 작품은 비공개 시트에 보관하고 종료 시 또는 만료 후 정리해요.</p>
 ${button('begin', '참여 QR 만들기', 'qr-code', 'teal block')}<button id='disconnect'>연결 해제</button>`,
  );
  $('#disconnect').onclick = reset;
  $('#begin').onclick = async (e) => {
    e.currentTarget.disabled = true;
    try {
      const next = await api({
        action: 'create',
        habitat,
        review: $('input[name=review]:checked').value === 'yes',
      });
      await resume(next);
    } catch (e) {
      notice(err(e));
      if ($('#begin')) $('#begin').disabled = false;
    }
  };
}

function invite() {
  const u = new URL('./', location.href);
  u.searchParams.set('join', '1');
  u.hash = new URLSearchParams({ app: teacher.app, room: room.id }).toString();
  panel(
    mixed() ? '강변 전체 · 참여 QR' : '물속 · 참여 QR',
    `
 <div class="join-grid">
 <div id="code-box"><div id="qr"></div><button id="enlarge">${icon('maximize')}QR 크게 보기</button></div>
 <div class="connection">
 <h3>갤럭시 탭으로 참여해요</h3>
 <p>카메라로 QR을 비추고 링크를 누르세요. 구글 로그인 없이 도안을 찍어 보낼 수 있어요.</p>
 <div id="entry" role="status"></div>
 <p class="hint">${new Date(room.until).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })}까지 · ${review ? '선생님 확인 후 공개' : '보내면 바로 공개'}<br>이 QR은 우리 반에서만 사용해요.</p>
 </div></div>
 <div class="row">${button('copy', '링크 복사', 'copy')}${button('test', '학생 화면', 'arrow-right')}</div>
 ${button('watch', '생태관 보기', 'fish', 'teal block')}`,
  );
  modal.classList.add('lan');
  const code = window.qrcode(0, 'M');
  code.addData(u.href);
  code.make();
  $('#qr').innerHTML = code.createSvgTag({ cellSize: 7, margin: 28, scalable: true });
  function zoom(on) {
    modal.classList.toggle('zoom', on);
    $('#enlarge').innerHTML = icon(on ? 'minimize' : 'maximize') + (on ? '작게 보기' : 'QR 크게 보기');
  }
  $('#enlarge').onclick = () => zoom(!modal.classList.contains('zoom'));
  updateInvite = () => {
    const active = accepting && !offline && total < 25 && Date.now() < room.until;
    $('#qr').hidden = $('#enlarge').hidden = $('#copy').disabled = $('#test').disabled = !active;
    if (!active) zoom(false);
    $('#entry').classList.toggle('received', active);
    $('#entry').textContent = offline
      ? '연결을 다시 확인하고 있어요'
      : total >= 25
        ? '25명 모두 제출했어요'
        : !active
          ? '참여가 닫혀 있어요'
          : '작품 ' + total + ' / 25 · 참여 중';
  };
  updateInvite();
  $('#copy').onclick = async () => {
    try {
      await navigator.clipboard.writeText(u.href);
      notice('참여 링크를 복사했어요.');
    } catch {
      window.prompt('참여 링크를 복사해 주세요.', u.href);
    }
  };
  $('#test').onclick = () => window.open(u.href, '_blank', 'noopener');
  $('#watch').onclick = () => modal.close();
}
function manage() {
  const offset = $('#collection')?.scrollTop || 0;
  panel(
    '작품 관리 · ' + works.length + '/25',
    `<div class="row">${button('open', accepting ? '참여 닫기' : '참여 열기', accepting ? 'lock' : 'lock-open')}${button('invite', '참여 QR', 'qr-code', 'teal')}</div>
 <p>${accepting ? '참여 중' : '참여 마감'} · ${review ? '선생님 확인 후 공개' : '제출 즉시 공개'}</p>
 <div id="collection">${works.map((w, i) => `<button data-work="${i}"><img src="${w.art}" alt="${names[w.kind]}"><span>${w.num}번 ${names[w.kind]} · ${w.visible ? '공개' : '숨김'}</span></button>`).join('') || '<p>아직 도착한 그림이 없어요.</p>'}</div>
 ${button('end', '수업 끝내기', 'log-out', 'danger block')}`,
    true,
  );
  $('#collection').scrollTop = offset;
  modal
    .querySelectorAll('[data-work]')
    .forEach((el) => (el.onclick = () => inspect(works[el.dataset.work])));
  $('#invite').onclick = invite;
  $('#open').onclick = () => sync('open', { open: !accepting });
  $('#end').onclick = () => {
    panel(
      '수업을 끝낼까요?',
      `<p>참여 QR을 닫고 시트의 수업 작품을 모두 지워요. 구글 버전 기록에는 남을 수 있어요.</p><div class="row">${button('cancel', '돌아가기', 'arrow-left')}${button('confirm', '삭제하고 종료', 'trash', 'danger')}</div>`,
    );
    $('#cancel').onclick = manage;
    $('#confirm').onclick = async () => {
      try {
        await api({ ...room, action: 'end' });
        reset();
        notice('수업을 끝내고 그림을 삭제했어요.');
      } catch (e) {
        notice(err(e));
      }
    };
  };
}
function inspect(w) {
  panel(
    w.num + '번 ' + names[w.kind],
    `<div id="big" class="art"></div><p>어떤 색과 무늬가 보이나요?</p><div class="row">${room ? button('back', '작품 목록', 'arrow-left') + button('toggle', w.visible ? '숨기기' : '공개하기', w.visible ? 'eye-off' : 'eye', 'teal') : button('back', '생태관으로', 'fish', 'teal')}</div>`,
    true,
  );
  if (w.sprite) $('#big').append(w.sprite);
  $('#back').onclick = room ? manage : () => modal.close();
  if (room)
    $('#toggle').onclick = async () => {
      $('#toggle').disabled = true;
      await sync('toggle', { index: w.num - 1, visible: !w.visible });
      if (room) manage();
    };
}

let student;
function show(title, body) {
  if (!join) return panel(title, body, true);
  studentPage.innerHTML = `<div class="card"><img class="mini" src="logo.svg" alt=""><h1>${title}</h1>${body}</div>`;
}
function shoot(kind = 'pirami') {
  show(
    '내 그림 넣기',
    `${picker(kind)}<div class="preview">${sheet(kind)}</div>
 <p>${mixed() ? '도안 한 장을 찍으면 어떤 동물인지 찾아요.' : '물속 동물 도안을 찍어요.'}<br>검은 네모 4개가 모두 보이게 해 주세요.</p>
 ${button('capture', '사진 찍기', 'camera', 'teal block large')}
 <div class="row">${button('choose', '사진 고르기', 'images')}${join ? '' : button('try', '예시로 체험', 'sparkles')}</div>
 <input id="camera" type="file" accept="image/*" capture="environment" hidden>
 <input id="album" type="file" accept="image/*" hidden>`,
  );
  bindPicker(shoot);
  $('#capture').onclick = () => $('#camera').click();
  $('#choose').onclick = () => $('#album').click();
  if (!join)
    $('#try').onclick = async () =>
      confirmAnimal(byId[kind] ? await coloredExample(kind) : example(kind, 5), kind);
  $('#camera').onchange = $('#album').onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const pic = await photo(file);
      const points = findMarks(pic);
      if (points) {
        try {
          return await scanResult(pic, points);
        } catch {}
      }
      manual(pic);
    } catch (e) {
      console.error(e);
      notice('사진을 읽지 못했어요. 다시 골라 주세요.');
    }
  };
}
function manual(pic) {
  show(
    '네모를 눌러 주세요',
    `<p id="guide"></p><div id="adjust"></div>
 <div class="row">${button('undo', '되돌리기', 'rotate-ccw')}${button('again', '다시 찍기', 'camera')}</div>`,
  );
  const board = canvas(pic.width, pic.height),
    c = board.getContext('2d'),
    points = [];
  $('#adjust').append(board);
  function redraw() {
    $('#guide').textContent =
      points.length +
      1 +
      '. ' +
      ['작은 동그라미 옆 왼쪽 위 네모', '오른쪽 위 네모', '오른쪽 아래 네모', '왼쪽 아래 네모'][
        points.length
      ] +
      '의 가운데를 눌러요.';
    c.drawImage(pic, 0, 0);
    points.forEach(({ x, y }, i) => {
      const r = pic.width * 0.03;
      c.fillStyle = '#03948a';
      c.beginPath();
      c.arc(x, y, r, 0, 7);
      c.fill();
      c.fillStyle = 'white';
      c.font = r * 1.3 + 'px bold';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(i + 1, x, y);
    });
  }
  board.onclick = async (e) => {
    const r = board.getBoundingClientRect();
    points.push({
      x: ((e.clientX - r.left) / r.width) * pic.width,
      y: ((e.clientY - r.top) / r.height) * pic.height,
    });
    if (points.length === 4) {
      try {
        return await scanResult(pic, points);
      } catch {
        points.length = 0;
        notice('네모 위치를 다시 확인해 주세요.');
      }
    }
    redraw();
  };
  $('#undo').onclick = () => {
    points.pop();
    redraw();
  };
  $('#again').onclick = () => shoot();
  redraw();
}
function confirmAnimal(sprite, kind, pic, points) {
  show(
    '내 그림이 잘 보이나요?',
    `${pic ? picker(kind) : ''}<div class="art" id="result"></div>
 <p>얼굴과 이름이 없는지 확인해요. 이 그림만 생태관에 보내요.</p>${button('send', '생태관에 보내기', 'send', 'teal large block')}
 <div class="row">${button('again', '다시 찍기', 'camera')}${pic ? button('adjustMarks', '위치 맞추기', 'scan-line') : ''}</div>`,
  );
  $('#result').append(sprite);
  if (pic) bindPicker((k) => scanResult(pic, points, k));
  if (pic) $('#adjustMarks').onclick = () => manual(pic);
  $('#again').onclick = () => shoot(kind);
  $('#send').onclick = async (e) => {
    if (!join) {
      if (demo.length >= 25) demo.pop();
      demo.push({ sprite, kind, num: demo.length + 1, until: performance.now() + 5500 });
      modal.close();
      render();
      notice('내 그림은 ' + demo.length + '번이에요!');
      return;
    }
    const btn = e.currentTarget;
    btn.disabled = true;
    btn.textContent = '보내는 중…';
    try {
      const flat = canvas(720, sprite.height),
        ctx = flat.getContext('2d');
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, 720, sprite.height);
      ctx.drawImage(sprite, 0, 0);
      const art = flat.toDataURL('image/jpeg', 0.94);
      done(await api({ action: 'send', id: join, student, art, kind }));
    } catch (e) {
      btn.disabled = false;
      btn.textContent = '다시 보내기';
      notice(err(e));
    }
  };
}
function done(data) {
  show(
    '그림을 보냈어요!',
    `<div class="number">${data.num}번</div><p>${data.visible ? '전자칠판에서 내 그림을 찾아보세요.' : '선생님이 보여 줄 때까지 기다려요.'}</p>${button('retry', '다시 확인', 'refresh-cw', 'block')}`,
  );
  $('#retry').onclick = enter;
}
async function enter() {
  try {
    const status = await api({ action: 'status', id: join, student });
    habitat = status.habitat || 'water';
    if (status.num) return done(status);
    if (status.open) return shoot();
    throw Error('409');
  } catch (e) {
    show(err(e), button('retry', '다시 확인', 'refresh-cw', 'teal block'));
    $('#retry').onclick = enter;
  }
}
function soundscape() {
  const ac = new AudioContext(),
    b = ac.createBuffer(1, ac.sampleRate * 5, ac.sampleRate),
    d = b.getChannelData(0);
  let prior = 0;
  for (let i = 0; i < d.length; i++) {
    prior = (prior + 0.025 * (Math.random() * 2 - 1)) * 0.98;
    d[i] = prior * 0.46;
  }
  const src = ac.createBufferSource();
  src.buffer = b;
  src.loop = true;
  src.connect(ac.destination);
  src.start();
  setInterval(() => {
    if (ac.state !== 'running' || document.hidden) return;
    const o = ac.createOscillator(),
      g = ac.createGain(),
      t = ac.currentTime;
    o.frequency.value = 350 + Math.random() * 450;
    o.frequency.exponentialRampToValueAtTime(o.frequency.value * 1.42, t + 0.09);
    g.gain.value = 0.0001;
    g.gain.exponentialRampToValueAtTime(0.034, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
    o.connect(g).connect(ac.destination);
    o.start();
    o.stop(t + 0.2);
  }, 1850);
  return ac;
}
function board() {
  $('#water').hidden = false;
  for (const el of document.querySelectorAll('[data-icon]'))
    el.insertAdjacentHTML('afterbegin', icon(el.dataset.icon));
  $('#print').onclick = () => printDialog();
  for (const btn of document.querySelectorAll('[data-mode]'))
    btn.onclick = () => {
      if (room) return;
      const mode = btn.dataset.mode;
      if (mode === habitat) return;
      const url = new URL(location.href);
      if (mode === 'water') url.searchParams.delete('habitat');
      else url.searchParams.set('habitat', mode);
      history.replaceState(null, '', url);
      switchHabitat(mode);
    };
  $('#background').onclick = backgrounds;
  $('#classroom').onclick = start;
  $('#add').onclick = () => (room ? manage() : shoot());
  let paused = false,
    numbers = false,
    audio;
  action('pause', 'pause', '멈추기', false);
  action('sound', 'volume-x', '물소리 켜기', false);
  action('numbers', 'hash', '번호 보기', false);
  action('full', 'maximize', '전체 화면', false);
  $('#pause').onclick = () => {
    setPause((paused = !paused));
    action('pause', paused ? 'play' : 'pause', paused ? '다시 움직이기' : '멈추기', false);
  };
  $('#numbers').onclick = () => {
    setNumbers((numbers = !numbers));
    $('#numbers').classList.toggle('active', numbers);
    action('numbers', 'hash', numbers ? '번호 숨기기' : '번호 보기', false);
  };
  $('#sound').onclick = async () => {
    if (!audio) {
      audio = soundscape();
      await audio.resume();
    } else if (audio.state === 'running') await audio.suspend();
    else await audio.resume();
    const on = audio.state === 'running';
    action('sound', on ? 'volume-2' : 'volume-x', on ? '물소리 끄기' : '물소리 켜기', false);
  };
  $('#full').onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (document.documentElement.requestFullscreen)
        await document.documentElement.requestFullscreen();
      else throw Error();
    } catch {
      document.body.classList.toggle('focus');
      fullscreen();
    }
  };
  function fullscreen() {
    const on = !!document.fullscreenElement || document.body.classList.contains('focus');
    document.body.classList.toggle('view', on);
    action('full', on ? 'minimize' : 'maximize', on ? '전체 화면 닫기' : '전체 화면', false);
  }
  document.addEventListener('fullscreenchange', fullscreen);
  pick(inspect);
  switchHabitat(room?.habitat || habitat);
  if (room) sync();
  setInterval(() => {
    if (room && !document.hidden) sync();
  }, 4500);
  document.addEventListener('visibilitychange', () => {
    if (room && !document.hidden) sync();
  });
}
if (join) {
  studentPage.hidden = false;
  $('#water').hidden = true;
  show('수업에 연결하고 있어요…', '<p>잠시만 기다려 주세요.</p>');
  const k = 'student-' + join;
  student =
    localStorage.getItem(k) ||
    Array.from(crypto.getRandomValues(new Uint8Array(16)), (x) => x.toString(16).padStart(2, '0')).join(
      '',
    );
  localStorage.setItem(k, student);
  enter();
} else board();

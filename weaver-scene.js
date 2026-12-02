/* 제품 히어로 · 층으로 나눈 3D 장면의 등장 (anime.js v4)
   Blender 원본 장면을 층마다 투명하게 렌더한 그림(.scene-layer)을 겹쳐 두고 네 막으로 보여 줍니다.
     0 도입   (영상) 정면의 랙에서 트레이가 앞으로 빠져나오고, 랙이 사라지며 카메라가 돌아 지금 구도에 안착
     1 도착   (영상이 없을 때) 배경의 빛이 오르고 트레이가 어둠에서 떠오름
     2 펼침   01 → 02 → 04가 트레이 높이에서 제자리로(스프링). 층이 켜질 때 잠깐 밝게 빛나고,
              트레이는 아래층이 빠져나갈 때 살짝 밀림. 왼쪽 단계 목록의 같은 번호가 함께 켜짐
     3 측정   빛 머리가 측정선을 아래에서 위로 그리며 지나가는 높이마다 마디가 울리고 가지 · 번호가 나옴
     4 마무리 유리와 금속 위로 빛이 한 번 쓸고 지나감
   이후: 몇 초마다 측정선을 따라 빛 한 줄기가 오르고(화면에 보일 때만), 단계 목록 · 번호에 올리면 그 층만 강조.
   - 층의 접힌 자리(data-from="x y s")는 렌더 카메라로 계산한 값: 층 높이를 트레이 높이로 내렸을 때의
     이동(자기 너비 · 높이에 대한 %)과 크기 비율.
   - 스크립트 · anime.js가 없거나 동작 줄이기 설정이면 완성된 장면을 그대로 둡니다. */
(() => {
  'use strict';
  const root = document.documentElement;
  const stages = [...document.querySelectorAll('[data-scene-layers]')];
  const A = window.anime;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finish = () => {
    root.classList.remove('scene-js');
    stages.forEach(s => { s.classList.add('scene-ready', 'scene-done'); const v = s.querySelector('.scene-intro'); if (v) v.remove(); });
  };
  if (!stages.length || !A || !A.createTimeline || reduced) { finish(); return; }
  const { createTimeline, animate, svg, set, spring, stagger } = A;
  const NS = 'http://www.w3.org/2000/svg';
  const mk = (tag, attrs, parent) => { const el = document.createElementNS(NS, tag); for (const k in attrs) el.setAttribute(k, attrs[k]); parent.appendChild(el); return el; };

  stages.forEach(stage => {
    const q = s => [...stage.querySelectorAll(s)];
    const hero = stage.closest('section');
    const bgStart = stage.querySelector('.scene-bg-start');
    const bg = stage.querySelector('.scene-bg');
    const tray = stage.querySelector('.scene-layer[data-anchor]');
    const layers = q('.scene-layer:not([data-anchor]):not([data-clean])');
    // 유리판의 빛 · 그림자가 없는 트레이(도입 영상의 마지막 프레임과 같은 그림) — 유리판이 펼쳐질 때 원래 트레이로 넘어감
    const trayClean = stage.querySelector('.scene-layer[data-clean]');
    const trays = trayClean ? [trayClean, tray] : [tray];           // 문서 순서: 01, 02, 04
    const byStep = [layers[0], layers[1], tray, layers[2]];          // 단계 번호 순서: 01 02 03 04
    const measure = stage.querySelector('.scene-measure');
    const spine = measure.querySelector('.spine');
    const branches = q('.scene-measure .branch');
    const nodes = q('.scene-measure .node');
    const arrows = q('.scene-measure .arrow');
    const pins = q('.scene-pin');
    const legend = hero ? [...hero.querySelectorAll('.scene-legend li')] : [];

    // ── 보조 요소: 빛 머리 · 마디의 울림 · 대기 중 오르는 빛 · 층 위를 쓰는 빛
    const [ax, ay, bx, by] = spine.getAttribute('points').split(/[ ,]+/).map(Number);
    const fx = mk('g', { class: 'scene-fx' }, measure);
    const pulse = mk('polyline', { class: 'pulse', points: spine.getAttribute('points') }, fx);
    const rings = nodes.map(n => {
      const w = +n.getAttribute('width'), h = +n.getAttribute('height');
      return mk('rect', { class: 'ring', x: n.getAttribute('x'), y: n.getAttribute('y'), width: w, height: h, rx: n.getAttribute('rx') }, fx);
    });
    const head = mk('circle', { class: 'head', cx: ax, cy: ay, r: 2.4 }, fx);
    const glints = byStep.map(img => {
      const g = document.createElement('i');
      g.className = 'scene-glint';
      g.setAttribute('aria-hidden', 'true');
      g.style.cssText = img.getAttribute('style');
      g.appendChild(document.createElement('b'));
      stage.insertBefore(g, img.nextSibling);
      return g;
    });
    const sweeps = glints.map(g => g.firstChild);
    const setMasks = () => glints.forEach((g, i) => {
      const src = byStep[i].currentSrc || byStep[i].src;
      g.style.webkitMaskImage = g.style.maskImage = `url("${src}")`;
    });

    // ── 시작 상태(스크립트가 잡은 뒤 클래스를 걷어 깜박임 없이 넘김)
    const from = (el, i) => el.dataset.from.split(' ')[i];
    set(layers, {
      opacity: 0,
      translateX: el => from(el, 0) + '%',
      translateY: el => from(el, 1) + '%',
      scale: el => Number(from(el, 2)) * .985,
      filter: 'blur(3px) brightness(1)'
    });
    set(trays, { opacity: 0, translateY: '5%', scale: .965, filter: 'blur(0px) brightness(.35)' });
    set(bg, { opacity: 0 });
    if (bgStart) set(bgStart, { opacity: 0 });
    const spineD = svg.createDrawable(spine);
    const branchD = branches.map(b => svg.createDrawable(b));
    const pulseD = svg.createDrawable(pulse);
    set([spineD, ...branchD, pulseD], { draw: '0 0' });
    set(nodes, { opacity: 0, scale: 0 });
    set(rings, { opacity: 0, scale: 1 });
    set(head, { opacity: 0 });
    set(arrows, { opacity: 0, translateY: 5 });
    set(pins, { opacity: 0, translateX: 8, clipPath: 'inset(0% 0% 0% 100% round 6px)' });
    set(glints, { opacity: 0 });
    set(sweeps, { translateX: '-110%' });
    set(legend, { '--p': 0 });
    stage.classList.add('scene-ready');
    root.classList.remove('scene-js');

    // ── 타임라인
    // 참고: anime.js 공식 예제(v4 로고 · onscroll-sticky · svg-line-drawing)의 방식대로
    //  라벨로 막을 나누고 막끼리 40~60% 겹쳐 2.8초 안에 내용이 다 서고, 빛 쓸기는 그 뒤의 여운.
    //  층은 outExpo 대신 낮은 되튐의 스프링(bounce .12)으로 앉히고, 먼 층일수록 조금 더 길게.
    //  도입 영상이 있으면 1막(도착)은 영상이 대신하고, 영상의 마지막 프레임(= 트레이 층과 같은 그림)에서 2막부터 이어감.
    const SPINE = 900, P = 3, DRAW = `inOut(${P})`;
    const y0 = ay, y1 = by;
    // inOut(P)의 역함수: 선 끝(머리)이 그 높이에 닿는 시점
    const inv = f => f < .5 ? Math.pow(2 * f, 1 / P) / 2 : 1 - Math.pow(2 * (1 - f), 1 / P) / 2;
    const frac = y => Math.min(1, Math.max(0, (y0 - y) / (y0 - y1)));
    const build = arrival => {
    const tl = createTimeline({ autoplay: false, defaults: { ease: 'outExpo' } });

    // 1 도착
    if (arrival) {
      if (bgStart) tl.add(bgStart, { opacity: 1, duration: 900, ease: 'out(2)' }, 0);
      tl.add(trays, {
        translateY: '0%', scale: 1, ease: spring({ bounce: .1, duration: 1100 }),
        filter: { to: 'blur(0px) brightness(1)', duration: 1000, ease: 'out(3)' }
      }, 80);
      tl.add(trays[0], { opacity: 1, duration: 560, ease: 'out(2)' }, 80);
      tl.label('unfold', 650);
    } else {
      tl.label('unfold', 160);
    }

    // 2 펼침: 01 → 02 → 04 (130ms 간격, 이동 거리에 비례해 880~1000ms)
    const STEP = 130;
    const travel = layers.map(el => Math.abs(parseFloat(from(el, 1))));
    const far = Math.max(...travel);
    layers.forEach((el, i) => {
      tl.add(el, {
        translateX: '0%', translateY: '0%', scale: 1,
        ease: spring({ bounce: .12, duration: Math.round(860 + 140 * travel[i] / far) }),
        opacity: { to: 1, duration: 360, ease: 'out(2)' },
        // 들어올 때 흐림이 걷히며 화면이 한 번 켜지듯 밝아졌다 가라앉음
        filter: [{ to: 'blur(0px) brightness(1.45)', duration: 320, ease: 'out(2)' }, { to: 'blur(0px) brightness(1)', duration: 700, ease: 'inOut(2)' }]
      }, `unfold+=${i * STEP}`);
    });
    // 아래층(01 · 02)이 빠져나갈 때 트레이가 살짝 밀렸다 돌아옴 / 04가 떠날 때 반대로
    if (trayClean) {
      tl.add(tray, { opacity: [0, 1], duration: 1100, ease: 'inOut(2)' }, 'unfold+=60');
      tl.add(trayClean, { opacity: 0, duration: 1 }, 'unfold+=1200');
    }
    // 카메라가 막 멈춘 뒤(영상 모드)엔 반동을 절반으로 — 카메라가 흔들린 것처럼 보이지 않게
    const nudge = arrival ? 1 : .5;
    tl.add(trays, { translateY: [{ to: `${-.9 * nudge}%`, duration: 200, ease: 'out(2)' }, { to: '0%', ease: spring({ bounce: .3, duration: 700 }) }] }, 'unfold+=30');
    tl.add(trays, { translateY: [{ to: `${.6 * nudge}%`, duration: 180, ease: 'out(2)' }, { to: '0%', ease: spring({ bounce: .3, duration: 650 }) }] }, `unfold+=${2 * STEP + 30}`);
    tl.add(bg, { opacity: 1, duration: 1300, ease: 'inOut(2)' }, 'unfold+=40');
    // 왼쪽 단계 목록: 그 층이 켜질 때 같은 번호의 윗줄이 채워짐(트레이는 도착 때)
    const legendAt = ['unfold', `unfold+=${STEP}`, arrival ? 200 : 0, `unfold+=${2 * STEP}`];
    legend.forEach((li, i) => tl.add(li, { '--p': 1, duration: 760, ease: 'inOut(3)' }, legendAt[i]));

    // 3 측정: 빛 머리가 선 끝을 이끌고, 지나가는 높이마다 마디가 울림(04가 앉기 전에 시작해 겹침)
    tl.label('measure', 'unfold+=720');
    const T0 = tl.labels.measure;
    tl.add(spineD, { draw: ['0 0', '0 1'], duration: SPINE, ease: DRAW }, 'measure');
    tl.add(head, { cx: [ax, bx], cy: [ay, by], duration: SPINE, ease: DRAW }, 'measure');
    tl.add(head, { opacity: [0, 1], duration: 120, ease: 'linear' }, 'measure');
    tl.add(head, { opacity: [1, 0], duration: 260, ease: 'in(2)' }, `measure+=${SPINE - 260}`);
    const at = y => T0 + inv(frac(y)) * SPINE;
    nodes.forEach((n, i) => {
      const t = at(+n.dataset.y);
      tl.add(n, { opacity: { to: 1, duration: 90, ease: 'linear' }, scale: [0, 1], ease: spring({ bounce: .3, duration: 450 }) }, t - 20);
      tl.add(rings[i], { opacity: [.85, 0], scale: [1, 3.2], duration: 760, ease: 'out(3)' }, t);
      if (branchD[i]) tl.add(branchD[i], { draw: ['0 0', '0 1'], duration: 480, ease: 'out(3)' }, t + 20);
      if (pins[i]) tl.add(pins[i], { opacity: { to: 1, duration: 200, ease: 'linear' }, translateX: 0, clipPath: 'inset(0% 0% 0% 0% round 6px)', duration: 520, ease: 'out(4)' }, t + 40);
    });
    arrows.forEach(a => tl.add(a, { opacity: 1, translateY: 0, duration: 420, ease: 'out(3)' }, at(+a.dataset.y) - 60));

    // 4 여운: 위층부터 빛이 한 번 쓸고 지나감(마스크는 고정, 안쪽 빛만 transform으로 이동)
    tl.label('glint', `measure+=${SPINE - 150}`);
    tl.add(glints, { opacity: [{ to: .72, duration: 160, ease: 'linear' }, { to: 0, duration: 300, delay: 560, ease: 'linear' }], delay: stagger(120, { from: 'last' }) }, 'glint');
    tl.add(sweeps, { translateX: ['-110%', '260%'], duration: 1020, ease: 'inOut(3)', delay: stagger(120, { from: 'last' }) }, 'glint');
    tl.then(onDone);
    return tl;
    };

    // ── 끝난 뒤: 상호작용 · 대기 중 오르는 빛
    let idle = null, visible = true, focusIdx = -1;
    const pulseOnce = () => {
      if (!visible || document.hidden || focusIdx >= 0) return;
      animate(pulseD, { draw: ['0 0', '0 .1', '.9 1', '1 1'], duration: 2100, ease: 'inOut(1.6)' });
      nodes.forEach((n, i) => {
        const d = inv(frac(+n.dataset.y)) * 2100 * .92;
        animate(rings[i], { opacity: [.55, 0], scale: [1, 2.6], duration: 800, delay: d, ease: 'out(3)' });
      });
    };
    const focus = i => {
      if (i === focusIdx) return;
      focusIdx = i;
      byStep.forEach((el, k) => animate(el, { opacity: i < 0 || k === i ? 1 : .28, filter: `blur(0px) brightness(${i >= 0 && k === i ? 1.12 : 1})`, duration: 420, ease: 'out(3)' }));
      [...nodes, ...branches, ...pins].forEach(el => el.classList.remove('is-on'));
      legend.forEach((li, k) => li.classList.toggle('is-on', k === i));
      stage.classList.toggle('is-focusing', i >= 0);
      if (i >= 0) [nodes[i], branches[i], pins[i]].forEach(el => el && el.classList.add('is-on'));
    };
    function onDone() {
      stage.classList.add('scene-done');
      byStep.forEach(el => { el.style.willChange = 'auto'; });
      setTimeout(pulseOnce, 1400);
      idle = setInterval(pulseOnce, 6400);
      legend.forEach((li, i) => {
        li.addEventListener('pointerenter', () => focus(i));
        li.addEventListener('pointerleave', () => focus(-1));
      });
      pins.forEach((p, i) => {
        p.style.pointerEvents = 'auto';
        p.addEventListener('pointerenter', () => focus(i));
        p.addEventListener('pointerleave', () => focus(-1));
      });
    }

    // ── 시작: 그림이 다 내려오고 장면이 화면에 충분히 들어왔을 때
    // (좁은 화면에선 장면이 글 아래에 있어 스크롤해 내려왔을 때, 이미 지나쳐 올라가 있으면 완성 상태로)
    const imgs = q('img');
    const ready = Promise.all(imgs.map(img => img.decode ? img.decode().catch(() => {}) : Promise.resolve()));
    // 검토용: ?scene-at=1800 이면 그 시점(ms)에 멈춘 장면
    const reviewAt = new URLSearchParams(location.search).get('scene-at');
    // 도입 영상(정면 랙 → 트레이가 빠져나옴 → 카메라가 돌아 지금 구도로)
    const intro = stage.querySelector('.scene-intro');
    const review = reviewAt !== null && /^\d+$/.test(reviewAt);
    let useIntro = !!intro && !review && !!intro.canPlayType && intro.canPlayType('video/mp4') !== '';
    if (intro && !useIntro) intro.remove();
    if (useIntro) stage.classList.add('has-intro');
    const dropIntro = () => { if (intro && intro.isConnected) intro.remove(); stage.classList.remove('has-intro'); };
    // 영상 없이 시작(재생 실패 · 느린 연결): 1막 도착부터
    const playFull = () => {
      dropIntro();
      // 영상을 쓰려다 넘어온 경우 트레이가 제자리에 놓여 있으므로 도착 전 위치로 되돌린 뒤 만듦
      set(trays, { opacity: 0, translateY: '5%', scale: .965, filter: 'blur(0px) brightness(.35)' });
      build(true).play();
    };
    const playIntro = () => {
      let settled = false;
      // 트레이는 영상 뒤에서 미리 제자리에(투명) — 타임라인의 트윈은 만들 때의 값에서 출발하므로
      // 숨김 위치(아래 5%)에서 만들면 영상이 끝난 직후 트레이가 한 번 튀어 보임
      set(trays, { translateY: '0%', scale: 1, filter: 'blur(0px) brightness(1)' });
      const tl = build(false);
      const guard = setTimeout(() => { if (!settled) { settled = true; playFull(); } }, 3500);
      const reveal = () => {
        if (settled) return; settled = true; clearTimeout(guard);
        set(trays, { translateY: '0%', scale: 1, filter: 'blur(0px) brightness(1)' });
        set(trays[0], { opacity: 1 });
        if (bgStart) set(bgStart, { opacity: 1 });
        animate(intro, { opacity: 0, duration: 420, ease: 'out(2)' }).then(dropIntro);
        tl.play();
      };
      // 재생이 시작되면 첫 대기 시한을 풀고, 중간에 멈춰 끝나지 않을 때를 위해 영상 길이 + 2.5초 뒤엔 넘어감
      intro.addEventListener('playing', () => { clearTimeout(guard); setTimeout(reveal, ((intro.duration || 3.2) * 1000) + 2500); }, { once: true });
      intro.addEventListener('ended', reveal, { once: true });
      intro.addEventListener('error', () => { if (!settled) { settled = true; clearTimeout(guard); playFull(); } }, { once: true });
      const pr = intro.play();
      if (pr && pr.catch) pr.catch(() => { if (!settled) { settled = true; clearTimeout(guard); playFull(); } });
    };
    const finishNow = () => { dropIntro(); const tl = build(true); tl.seek(tl.duration); };
    const start = () => {
      setMasks();
      if (review) {
        const tl = build(true); tl.seek(Math.min(+reviewAt, tl.duration));
        // 검토 모드라는 걸 화면에 표시(주소에 남아 있으면 새로고침해도 재생되지 않으므로)
        const tag = document.createElement('div');
        tag.textContent = `검토 모드 · ${reviewAt}ms에 멈춤 — 주소의 scene-at을 지우면 재생`;
        tag.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:9999;padding:6px 10px;border-radius:8px;background:rgba(255,75,75,.92);color:#fff;font:600 12px/1.3 system-ui,sans-serif;pointer-events:none';
        document.body.appendChild(tag);
        return;
      }
      const go = () => (useIntro ? playIntro() : playFull());
      if (!('IntersectionObserver' in window)) { go(); return; }
      let started = false;
      // 시작 조건: 장면의 34% 또는 화면 높이의 30% 이상이 보일 때(장면이 화면보다 커도 시작되게).
      // 새로고침으로 스크롤이 복원돼 장면 윗부분을 이미 지나쳤으면(위가 화면 밖 · 아래가 화면 중간 위) 완성 상태로.
      new IntersectionObserver(([e]) => {
        visible = e.isIntersecting;
        if (started) return;
        const r = e.boundingClientRect, vh = innerHeight;
        if (r.top < 0 && r.bottom < vh * .5) { started = true; finishNow(); return; }
        if (e.isIntersecting && e.intersectionRect.height >= Math.min(r.height * .34, vh * .3)) { started = true; go(); }
      }, { threshold: [0, .05, .1, .15, .2, .25, .3, .34, .4, .5, .75, 1] }).observe(stage);
    };
    Promise.race([ready, new Promise(r => setTimeout(r, 2500))]).then(() => requestAnimationFrame(start));
  });
})();

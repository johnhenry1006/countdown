import fs from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';
import assert from 'node:assert/strict';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.json': 'application/json; charset=utf-8',
};

async function startDistServer(distDir) {
  const indexPath = path.join(distDir, 'index.html');
  const server = http.createServer(async (req, res) => {
    let pathname = '/';
    try {
      pathname = decodeURIComponent((req.url || '/').split('?')[0]);
    } catch {}
    const safeRel = pathname.replace(/^\/+/, '');
    const candidate = path.resolve(distDir, safeRel);
    let filePath = indexPath;
    if (candidate.startsWith(distDir + path.sep)) {
      try {
        const stat = await fs.stat(candidate);
        if (stat.isFile()) filePath = candidate;
      } catch {}
    }
    const ext = path.extname(filePath);
    res.writeHead(200, {'Content-Type': MIME[ext] || 'application/octet-stream'});
    res.end(await fs.readFile(filePath));
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const {port} = server.address();
  return {
    baseUrl: `http://127.0.0.1:${port}/`,
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}

const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'countdown-smoke-'));
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const localServer = process.env.COUNTDOWN_BASE_URL
  ? null
  : await startDistServer(path.resolve('dist'));
const chrome = spawn(
  process.env.CHROME_BIN || 'google-chrome',
  [
    '--headless',
    '--no-sandbox',
    '--disable-dev-shm-usage',
    '--remote-debugging-port=0',
    '--no-first-run',
    '--user-data-dir=' + dir + '/chrome',
    'about:blank',
  ],
  {stdio: 'ignore'},
);

try {
  let port;
  for (let i = 0; i < 60 && !port; i++) {
    try {
      port = (await fs.readFile(dir + '/chrome/DevToolsActivePort', 'utf8')).split('\n')[0];
    } catch {
      await pause(100);
    }
  }
  assert(port, 'Chrome debug port');
  const [tab] = await fetch('http://127.0.0.1:' + port + '/json/list').then((r) => r.json());
  const ws = new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, {once: true});
    ws.addEventListener('error', reject, {once: true});
  });
  try {
    const waiting = new Map();
    const errors = [];
    let seq = 0;
    ws.addEventListener('message', (evt) => {
      const v = JSON.parse(evt.data);
      if (v.method === 'Runtime.exceptionThrown') errors.push(v.params.exceptionDetails.text);
      if (v.id) {
        const [ok, no] = waiting.get(v.id);
        waiting.delete(v.id);
        v.error ? no(v.error) : ok(v.result);
      }
    });
    const send = (method, params = {}) =>
      new Promise((ok, no) => {
        waiting.set(++seq, [ok, no]);
        ws.send(JSON.stringify({id: seq, method, params}));
      });
    const evaluate = async (expression) => {
      const reply = await send('Runtime.evaluate', {
        expression,
        returnByValue: true,
        userGesture: true,
      });
      if (reply.exceptionDetails) throw new Error(reply.exceptionDetails.exception?.description);
      return reply.result.value;
    };
    async function waitFor(expression, ms = 5500) {
      for (let i = 0; i < ms / 40; i++) {
        try {
          if (await evaluate(expression)) return;
        } catch {}
        await pause(40);
      }
      throw Error('Timed out: ' + expression);
    }
    const shot = async (name) => {
      if (!process.env.CAPTURE_DIR) return;
      const {data} = await send('Page.captureScreenshot', {format: 'png'});
      await fs.writeFile(path.join(process.env.CAPTURE_DIR, name + '.png'), Buffer.from(data, 'base64'));
    };
    const selector = (id) => "document.getElementById('" + id + "')";
    const click = (id) => evaluate(selector(id) + '.click()');
    const isOpen = selector('celebration') + '.open';
    const focus = (id) => 'document.activeElement.id==="' + id + '"';
    const expectText = async (id, text) => assert.equal(await evaluate(selector(id) + '.textContent'), text);
    async function expectTextAfter(id, text) {
      await waitFor(selector(id) + '.textContent===' + JSON.stringify(text));
    }
    const navTo = async (routePath, pageId) => {
      await evaluate(`document.querySelector('header nav a[href="${routePath}"]').click()`);
      await waitFor(`location.pathname===${JSON.stringify(routePath)} && !!document.getElementById(${JSON.stringify(pageId)})`);
    };

    await send('Runtime.enable');
    await send('Emulation.setDeviceMetricsOverride', {width: 1280, height: 800, deviceScaleFactor: 1, mobile: false});
    const site = process.env.COUNTDOWN_BASE_URL || localServer.baseUrl;

    // Legacy hash URL /#clock redirects cleanly to /clock
    await send('Page.navigate', {url: new URL('#clock', site).href});
    await waitFor('document.readyState==="complete" && location.pathname==="/clock" && !!document.querySelector("#clockDigits strong")');
    await evaluate('window.samePageMarker = true');
    await evaluate('document.querySelector("header .brand").click()');
    await waitFor('location.pathname==="/" && !!document.getElementById("home")');
    assert.equal(await evaluate('location.href'), site, 'The logo returns to the clean home URL');
    assert(await evaluate('window.samePageMarker === true'), 'Logo navigation does not reload the timers');
    await evaluate('history.back()');
    await waitFor('location.pathname==="/clock" && !!document.getElementById("clock")');

    assert(await evaluate('!document.querySelector("header .top") && !document.querySelector("header").textContent.includes("Bắt đầu ngay")'));
    assert(await evaluate('document.querySelectorAll("header nav a").length===5'));
    assert(
      await evaluate('!document.getElementById("clockDigits").closest(".panel").contains(document.getElementById("dateText"))'),
      'Live clock date sits outside the number panel',
    );

    const clockMetrics = (id, expectedCells) => evaluate(`(() => {
      const cells=[...document.querySelectorAll("#${id} .digit")], first=cells[0];
      const panel=first.closest(".panel");
      return {
        font:parseFloat(getComputedStyle(first.querySelector("strong")).fontSize),
        width:first.getBoundingClientRect().width,
        height:first.getBoundingClientRect().height,
        panel:panel.getBoundingClientRect().width,
        available:panel.parentElement.clientWidth,
        row:cells.length===${expectedCells} && cells.every(c=>c.offsetTop===first.offsetTop),
        overflow:document.documentElement.scrollWidth>innerWidth
      };
    })()`);
    function labelsBelowCards(id, count) {
      return evaluate(`(() => {
        const digits = document.getElementById('${id}');
        const panel = digits.closest('.panel').getBoundingClientRect();
        const cells = [...digits.querySelectorAll('.digit')];
        return cells.length === ${count} && cells.every((cell) => {
          const card = cell.getBoundingClientRect(), caption = cell.querySelector('small').getBoundingClientRect();
          const topPadding = card.top - panel.top, bottomPadding = panel.bottom - caption.bottom;
          return caption.top > card.bottom && caption.bottom < panel.bottom &&
            topPadding >= 24 && bottomPadding >= 10 && bottomPadding <= 12 &&
            Math.abs((caption.left+caption.right)-(card.left+card.right)) < 2;
        });
      })()`);
    }
    const digitRowWidth = (id) => evaluate(`(() => {
      const cells=document.querySelectorAll("#${id} .digit");
      return cells[cells.length-1].getBoundingClientRect().right - cells[0].getBoundingClientRect().left;
    })()`);

    const desktopClock = await clockMetrics('clockDigits', 3);
    assert.equal(desktopClock.panel, desktopClock.available, 'The live clock fills its content area');
    assert(
      desktopClock.font >= 145 && desktopClock.width > 310 && desktopClock.height === 200 &&
      desktopClock.row && !desktopClock.overflow,
      'Larger digits fill the existing desktop cards',
    );
    assert(await labelsBelowCards('clockDigits', 3), 'Desktop live-clock labels sit close to the bottom edge');
    const liveRowWidth = await digitRowWidth('clockDigits');
    const clockDate = () => evaluate(`(() => {
      const date = document.getElementById('dateText');
      const panel = document.getElementById('clockDigits').closest('.panel');
      const style = getComputedStyle(date);
      return {above:date.getBoundingClientRect().bottom < panel.getBoundingClientRect().top,
        font:parseFloat(style.fontSize), color:style.color, centered:style.textAlign==='center'};
    })()`);
    assert.deepEqual(await clockDate(), {above: true, font: 22, color: 'rgb(255, 222, 229)', centered: true});
    await shot('desktop-clock');

    await send('Emulation.setDeviceMetricsOverride', {width: 1903, height: 955, deviceScaleFactor: 1, mobile: false});
    const wideClock = await clockMetrics('clockDigits', 3);
    assert(wideClock.font >= 145 && wideClock.panel === wideClock.available && wideClock.height === 200 && wideClock.row && !wideClock.overflow);
    await shot('wide-desktop-clock');

    await send('Emulation.setDeviceMetricsOverride', {width: 390, height: 844, deviceScaleFactor: 1, mobile: true});
    const mobileClock = await clockMetrics('clockDigits', 3);
    assert(Math.abs(mobileClock.font - 25.74) < 0.05 && mobileClock.panel === mobileClock.available && mobileClock.row && !mobileClock.overflow);
    assert(await labelsBelowCards('clockDigits', 3), 'Mobile live-clock labels sit close to the bottom edge');
    assert.deepEqual(await clockDate(), {above: true, font: 18, color: 'rgb(255, 222, 229)', centered: true});
    await shot('mobile-clock');

    const remainingClocks = [
      ['/', 'home', 'homeDigits', 4, 124, 20],
      ['/timer', 'timer', 'timerDigits', 3, 152, 25.74],
      ['/event', 'event', 'eventDigits', 4, 124, 20],
    ];
    let timerRowWidth;
    for (const [routePath, page, id, cells, desktopFont, mobileFont] of remainingClocks) {
      await navTo(routePath, page);
      const mobile = await clockMetrics(id, cells);
      assert(Math.abs(mobile.font - mobileFont) < 0.05 && mobile.panel === mobile.available && mobile.row && !mobile.overflow);
      assert(await labelsBelowCards(id, cells), page + ' mobile labels sit close to the bottom edge');
      await shot('mobile-' + page + '-clock');
      await send('Emulation.setDeviceMetricsOverride', {width: 1280, height: 800, deviceScaleFactor: 1, mobile: false});
      const desktop = await clockMetrics(id, cells);
      assert.equal(desktop.panel, desktop.available, page + ' fills its content area');
      assert.equal(desktop.font, desktopFont, page + ' desktop digit size');
      assert(desktop.height === desktopClock.height && desktop.row && !desktop.overflow, page + ' uses the same card height as the live clock');
      assert(Math.abs((await digitRowWidth(id)) - liveRowWidth) < 1, page + ' aligns with the live clock row');
      if (page === 'timer') timerRowWidth = await digitRowWidth(id);
      assert(await labelsBelowCards(id, cells), page + ' desktop labels sit close to the bottom edge');
      await shot('desktop-' + page + '-clock');
      await send('Emulation.setDeviceMetricsOverride', {width: 390, height: 844, deviceScaleFactor: 1, mobile: true});
    }

    await send('Emulation.setDeviceMetricsOverride', {width: 1280, height: 800, deviceScaleFactor: 1, mobile: false});
    await navTo('/event', 'event');
    assert(await evaluate('!!document.getElementById("eventType")'), 'Event form has an occasion selector');
    assert(await evaluate('document.getElementById("eventSetup")?.open===false'), 'Event setup starts collapsed');
    await shot('event-collapsed');

    const setupOpen = selector('eventSetup') + '.open';
    const openSetup = async () => {
      if (!(await evaluate(setupOpen))) await click('eventSetupToggle');
      await waitFor(setupOpen);
    };
    await navTo('/', 'home');
    await click('eventSetupLink');
    await waitFor('location.pathname==="/event" && ' + setupOpen);

    const [x, y] = await evaluate('(()=>{const r=document.getElementById("eventDigits").closest(".panel").getBoundingClientRect();return [r.x+16,r.y+16]})()');
    await send('Input.dispatchMouseEvent', {type: 'mouseMoved', x, y});
    await waitFor('document.getElementById("eventDigits").closest(".panel").style.getPropertyValue("--glow")==="1"');
    await send('Input.dispatchMouseEvent', {type: 'mouseMoved', x: 1, y: 1});
    await waitFor('document.getElementById("eventDigits").closest(".panel").style.getPropertyValue("--glow")==="0"');

    // Observe the actual alarm oscillator without relying on private app state.
    await evaluate(`(() => {
      const start = OscillatorNode.prototype.start;
      window.alarmPulses = 0;
      OscillatorNode.prototype.start = function(...args) {
        if (this.frequency.value === 1320) window.alarmPulses++;
        return start.apply(this, args);
      };
      return true;
    })()`);

    const setInputValue = (id, value) => evaluate(`(() => {
      const el = document.getElementById(${JSON.stringify(id)});
      const proto = el.tagName === 'SELECT' ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
      const setter = Object.getOwnPropertyDescriptor(proto, 'value').set;
      setter.call(el, ${JSON.stringify(value)});
      el.dispatchEvent(new Event('input', {bubbles: true}));
      el.dispatchEvent(new Event('change', {bubbles: true}));
      return el.value;
    })()`);

    await evaluate(`(() => {
      const NativeDate=Date;
      window.advance=0;
      window.Date=class extends NativeDate {
        constructor(...args){super(...(args.length ? args : [NativeDate.now()+window.advance]));}
        static now(){return NativeDate.now()+window.advance;}
      };
      return true;
    })()`);

    async function arm(type) {
      await openSetup();
      assert.equal(await setInputValue('eventType', type), type);
      const futureIso = await evaluate(`(() => {
        const future = new Date(Date.now()+120000);
        return new Date(+future-future.getTimezoneOffset()*60000).toISOString().slice(0,16);
      })()`);
      await setInputValue('eventDate', futureIso);
      await evaluate('document.getElementById("eventForm").requestSubmit()');
      await waitFor('!' + setupOpen);
    }

    await setInputValue('eventDate', '2001-01-01T00:00');
    await evaluate('document.getElementById("eventForm").requestSubmit()');
    assert(await evaluate(setupOpen));
    await waitFor('!document.getElementById("eventFormError").hidden');
    await setInputValue('eventType', 'anniversary');
    await setInputValue('eventDisplayName', 'Linh & An <3');
    await shot('desktop-form');
    await click('eventPreview');
    await waitFor(isOpen);
    await expectText('greeting', 'Linh & An <3');
    await waitFor('document.querySelector(".anniversary-ribbons").naturalWidth===800');
    await click('return');
    await waitFor('!' + isOpen + ' && ' + focus('eventPreview'));
    assert(await evaluate(setupOpen), 'Preview does not collapse the form');

    await arm('birthday');
    await setInputValue('eventType', 'anniversary'); // Unapplied form edits must not change armed theme.
    await evaluate('window.advance += 180000');
    await waitFor(isOpen);
    await expectText('greeting', 'Chúc mừng sinh nhật');
    assert(await evaluate('document.getElementById("wish").hidden'));
    assert(await evaluate('document.getElementById("sound-and-effects").hidden'), 'The celebration has no settings buttons');
    await waitFor('document.getElementById("toggle-sound").getAttribute("aria-pressed")==="true"');
    assert(await evaluate('window.alarmPulses===0'), 'A celebration uses the track instead of the alarm');
    await pause(760);
    await shot('desktop-birthday');
    await click('return');
    await waitFor('!' + isOpen);
    await pause(560);
    assert(await evaluate('!' + isOpen), 'A completed event does not open twice');

    await arm('anniversary');
    await setInputValue('eventDisplayName', '');
    await evaluate('window.advance += 180000');
    await waitFor(isOpen);
    await expectText('greeting', 'Linh & An <3');
    await click('return');
    await waitFor('!' + isOpen);

    await openSetup();
    await click('eventPreview');
    await waitFor(isOpen);
    await expectText('greeting', 'Mừng ngày kỷ niệm');
    await click('return');
    await waitFor('!' + isOpen);

    await arm('generic');
    await evaluate('window.advance += 180000');
    await expectTextAfter('eventStatus', 'Sự kiện đã đến!');
    assert(await evaluate('!' + isOpen), 'Ordinary events keep the alarm without a modal');
    assert(await evaluate('window.alarmPulses>0'), 'Ordinary events play the existing alarm');

    await navTo('/timer', 'timer');
    const timerStatusIsEmpty = () => evaluate(`(() => {
      const status = document.getElementById('timerStatus');
      return status.textContent === '' && status.getBoundingClientRect().height === 0 &&
        getComputedStyle(status).position === 'absolute';
    })()`);
    assert(await timerStatusIsEmpty(), 'Idle timer status takes no space');
    await click('down');
    assert(await timerStatusIsEmpty(), 'Switching timer modes keeps the idle status empty');
    assert(Math.abs((await digitRowWidth('timerDigits')) - timerRowWidth) < 1, 'Countdown mode keeps the same width as stopwatch mode');
    assert(await labelsBelowCards('timerDigits', 3), 'Countdown mode keeps its labels below the cards');
    await setInputValue('hours', '999');
    await setInputValue('minutes', '59');
    await setInputValue('seconds', '59');
    assert(await evaluate(`(() => {
      const digit = document.querySelector('#timerDigits .digit'), card = digit.getBoundingClientRect();
      const range = document.createRange();
      range.selectNodeContents(digit.querySelector('strong'));
      const rects = range.getClientRects();
      return rects.length === 1 && rects[0].left >= card.left && rects[0].right <= card.right;
    })()`), 'Timer keeps 999h on one line');
    await setInputValue('hours', '0');
    await setInputValue('minutes', '0');
    await setInputValue('seconds', '1');
    await click('start');
    await expectTextAfter('timerStatus', 'Hết giờ!');
    await click('reset');
    assert(await timerStatusIsEmpty(), 'Reset clears the status without leaving a blank row');
    assert(await evaluate('!' + isOpen), 'A normal timer never opens the celebration');

    await navTo('/settings', 'settings');
    await click('stopSound');
    assert.equal(await evaluate('document.querySelectorAll(".celebration-settings button").length'), 1);
    assert(await evaluate('!document.getElementById("settingsFireworks")'));
    await click('settingsCelebrationSound');
    await expectText('settingsCelebrationSound', 'Âm thanh: Tắt');
    assert(await evaluate('JSON.parse(localStorage.getItem("countdown.settings")).celebrationAudioEnabled===false'));

    await navTo('/event', 'event');
    await openSetup();
    await setInputValue('eventType', 'newyear');
    await click('eventPreview');
    await waitFor(isOpen);
    await pause(250);
    assert(await evaluate('document.getElementById("toggle-fireworks").getAttribute("aria-pressed")==="true"'));
    assert(await evaluate('document.getElementById("toggle-sound").getAttribute("aria-pressed")==="false"'));
    await click('return');
    await waitFor('!' + isOpen);

    // Direct reload on clean URL /event (verifies SPA fallback)
    await send('Page.reload');
    await waitFor('document.readyState==="complete" && location.pathname==="/event" && !!document.getElementById("celebration") && !!document.getElementById("event")');
    await navTo('/settings', 'settings');
    assert(await evaluate('document.getElementById("settingsCelebrationSound").getAttribute("aria-pressed")==="false"'));
    if (await evaluate('document.querySelector(".sound-toggle").getAttribute("aria-pressed")==="true"')) {
      await evaluate('document.querySelector(".sound-toggle").click()');
    }

    await navTo('/event', 'event');
    await send('Emulation.setDeviceMetricsOverride', {width: 390, height: 844, deviceScaleFactor: 1, mobile: true});
    await send('Emulation.setEmulatedMedia', {features: [{name: 'prefers-reduced-motion', value: 'reduce'}]});
    await openSetup();
    await setInputValue('eventType', 'anniversary');
    await shot('mobile-form');
    await setInputValue('eventType', 'newyear');
    await click('eventPreview');
    await waitFor(isOpen);
    assert(await evaluate(selector('toggle-fireworks') + '.disabled'));
    assert(await evaluate(selector('toggle-sound') + '.disabled'));
    assert(await evaluate('document.documentElement.scrollWidth===innerWidth'));
    await send('Input.dispatchKeyEvent', {type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27});
    await send('Input.dispatchKeyEvent', {type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27});
    await waitFor('!' + isOpen + ' && ' + focus('eventPreview'));

    await send('Page.navigate', {url: site});
    await waitFor('document.readyState==="complete" && !!document.getElementById("home")');
    const expectedNewYear = await evaluate(`(() => {
      const NativeDate=Date, crossing=new NativeDate(NativeDate.now());
      crossing.setFullYear(crossing.getFullYear()+1,0,1); crossing.setHours(0,0,0,0);
      window.Date=class extends NativeDate {
        constructor(...args){super(...(args.length ? args : [+crossing+50]));}
        static now(){return +crossing+50;}
      };
      return crossing.getFullYear();
    })()`);
    await waitFor(isOpen);
    await expectText('greeting', 'Chúc mừng năm mới!');
    assert.equal(await evaluate('document.querySelector("#emblem .mark").textContent'), String(expectedNewYear));
    assert(await evaluate('getComputedStyle(document.documentElement).overflow==="hidden"'));
    await click('return');
    await waitFor('!' + isOpen);
    await pause(560);
    assert(await evaluate('!' + isOpen), 'Built-in New Year opens once');
    assert.deepEqual(errors, []);

    await navTo('/settings', 'settings');
    const {root} = await send('DOM.getDocument');
    const {nodeId} = await send('DOM.querySelector', {nodeId: root.nodeId, selector: '#wallpaperFile'});
    await send('DOM.setFileInputFiles', {nodeId, files: [path.resolve('public/assets/images/og-image.jpg')]});
    await waitFor('document.body.classList.contains("has-wallpaper")');
    await expectTextAfter('wallpaperStatus', 'Đã lưu hình nền trên trình duyệt này.');
    await setInputValue('wallpaperShade', '76');
    await waitFor('document.body.style.getPropertyValue("--wallpaper-shade")==="0.76"');
    await expectTextAfter('wallpaperStatus', 'Đã lưu hình nền trên trình duyệt này.');
    assert(await evaluate('document.getElementById("wallpaperShade").getBoundingClientRect().width>150'));
    await shot('wallpaper-settings');
    await send('DOM.setFileInputFiles', {nodeId, files: [path.resolve('README.md')]});
    await expectTextAfter('wallpaperStatus', 'Hãy chọn ảnh JPG, PNG hoặc WebP.');
    assert(await evaluate('document.body.classList.contains("has-wallpaper")'));

    await send('Page.reload');
    await waitFor('document.body.classList.contains("has-wallpaper") && document.getElementById("wallpaperShade").value==="76"');
    await navTo('/clock', 'clock');
    assert(await evaluate('getComputedStyle(document.body,"::before").backgroundImage.includes("blob:")'));
    await shot('wallpaper-live-clock');

    await navTo('/event', 'event');
    await openSetup();
    await setInputValue('eventType', 'newyear');
    await click('eventPreview');
    await waitFor(isOpen);
    assert(await evaluate('!getComputedStyle(document.getElementById("celebration")).backgroundImage.includes("blob:")'));
    await click('return');
    await waitFor('!' + isOpen);

    // Visit /effects-preview while wallpaper is active to verify shell isolation
    await send('Page.navigate', {url: new URL('effects-preview', site).href});
    await waitFor('document.title.includes("Xưởng hiệu ứng") && document.body.dataset.appShell==="preview" && !!document.getElementById("celebration")');
    assert(await evaluate('!getComputedStyle(document.body,"::before").backgroundImage.includes("blob:")'), 'Preview shell does not show custom wallpaper');
    await click('now');
    await waitFor(isOpen);
    await expectText('greeting', 'Chúc mừng năm mới!');
    await click('return');
    await waitFor('!' + isOpen);
    await evaluate('document.querySelector("header .back").click()');
    await waitFor('location.pathname==="/" && document.body.dataset.appShell==="main"');

    await navTo('/settings', 'settings');
    await click('wallpaperReset');
    await waitFor('!document.body.classList.contains("has-wallpaper")');
    await expectTextAfter('wallpaperStatus', 'Đã khôi phục hình nền mặc định.');
    await send('Page.reload');
    await waitFor('document.readyState==="complete" && document.getElementById("wallpaperReset").disabled');
    assert(await evaluate('!document.body.classList.contains("has-wallpaper")'));
    assert.deepEqual(errors, []);
    console.log('Chrome: clean URLs, SPA reload, wallpaper, clocks, events, settings, mobile, reduced motion, and demo.');
  } finally {
    ws.close();
  }
} finally {
  if (chrome.exitCode === null && chrome.signalCode === null) {
    const closed = new Promise((resolve) => chrome.once('close', resolve));
    chrome.kill();
    await closed;
  }
  await localServer?.close();
  await fs.rm(dir, {recursive: true, force: true, maxRetries: 3});
}

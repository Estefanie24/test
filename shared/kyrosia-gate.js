/* Kyrosia permission gate for the Argyria and Game Lab pages (Role 12).
 * Loaded as the FIRST script of each of those pages, so it can wrap the browser APIs before the
 * page's own code runs. It reads and writes the same consent records as the Kyrosia app
 * (IndexedDB "kyrosia", collection "kyrosia.consents", text version below), so a permission given
 * here also shows in Profile & Settings, and the other way round.
 *  - GPS (navigator.geolocation)          -> consent "location.use"
 *  - motion sensors (devicemotion / deviceorientation / iOS requestPermission / Generic Sensors)
 *                                          -> consent "motion.sensors"
 *  - saving Route Lab walks                -> consent "route.tracks.store" (called by Route Lab)
 * If a permission is not given, the page keeps working without that sensor (touch controls), and
 * the browser's own permission prompt is never shown before Kyrosia's.
 */
(function () {
  'use strict';
  var VERSION = 'draft-1';
  var COL = 'kyrosia.consents';
  var T = {
    en: {
      'location.use': ['Use your location (GPS)', 'This activity uses your phone’s location to measure distance and draw your route. Location is used on this device only and is not sent anywhere.'],
      'route.tracks.store': ['Save your walks', 'Save this walk (steps, distance and route points) on this device so you can see it later. Routes can show where you live or walk; you can delete them at any time in Profile & Settings.'],
      'motion.sensors': ['Use motion sensors', 'This activity reads your phone’s tilt and movement while you play. The readings are used live and never stored.'],
      allow: 'Allow', notNow: 'Not now', settings: 'Permissions are in Profile & Settings.',
      setup: 'Set up Kyrosia first', setupText: 'Open Kyrosia once to accept local storage, then come back.', open: 'Open Kyrosia'
    },
    es: {
      'location.use': ['Usar tu ubicación (GPS)', 'Esta actividad usa la ubicación del móvil para medir la distancia y dibujar tu ruta. La ubicación se usa solo en este dispositivo y no se envía a ningún sitio.'],
      'route.tracks.store': ['Guardar tus caminatas', 'Guarda esta caminata (pasos, distancia y puntos de la ruta) en este dispositivo para verla más tarde. Las rutas pueden mostrar dónde vives o caminas; puedes borrarlas cuando quieras en Perfil y ajustes.'],
      'motion.sensors': ['Usar los sensores de movimiento', 'Esta actividad lee la inclinación y el movimiento del móvil mientras juegas. Los datos se usan en directo y nunca se guardan.'],
      allow: 'Permitir', notNow: 'Ahora no', settings: 'Los permisos están en Perfil y ajustes.',
      setup: 'Configura Kyrosia primero', setupText: 'Abre Kyrosia una vez para aceptar el almacenamiento local y vuelve.', open: 'Abrir Kyrosia'
    },
    'zh-TW': { // draft, needs native review
      'location.use': ['使用你的位置（GPS）', '此活動會使用手機的位置來測量距離並畫出你的路線。位置只會在這台裝置上使用，不會傳送到任何地方。'],
      'route.tracks.store': ['儲存你的步行紀錄', '將這次步行（步數、距離與路線點）儲存在這台裝置上，方便之後查看。路線可能會顯示你住在哪裡或在哪裡走路；你可以隨時在「個人資料與設定」中刪除。'],
      'motion.sensors': ['使用動作感測器', '此活動會在你遊玩時讀取手機的傾斜與移動。數據只會即時使用，絕不儲存。'],
      allow: '允許', notNow: '暫時不要', settings: '權限位於「個人資料與設定」。',
      setup: '請先設定 Kyrosia', setupText: '請先開啟 Kyrosia 一次並同意本機儲存，然後再回來。', open: '開啟 Kyrosia'
    }
  };
  var ROOT = new URL('../', document.currentScript ? document.currentScript.src : location.href).href;

  // ---------- storage (same layout as src/core/data.mjs) ----------
  var dbp = null;
  function db() {
    return dbp || (dbp = new Promise(function (res, rej) {
      var r = indexedDB.open('kyrosia', 1);
      r.onupgradeneeded = function () { var s = r.result.createObjectStore('records', { keyPath: ['c', 'id'] }); s.createIndex('byCollection', 'c'); };
      r.onsuccess = function () { res(r.result); };
      r.onerror = function () { rej(r.error); };
    }));
  }
  function get(c, id) {
    return db().then(function (d) { return new Promise(function (res) {
      var q = d.transaction('records').objectStore('records').get([c, id]);
      q.onsuccess = function () { res(q.result ? q.result.v : null); }; q.onerror = function () { res(null); };
    }); }).catch(function () { return null; });
  }
  function put(c, id, v) {
    return db().then(function (d) { return new Promise(function (res, rej) {
      var t = d.transaction('records', 'readwrite'); t.objectStore('records').put({ c: c, id: id, v: v });
      t.oncomplete = res; t.onerror = function () { rej(t.error); };
    }); });
  }
  var cache = {};
  function isGranted(id) {
    return get(COL, id).then(function (r) { var ok = !!(r && r.granted && r.version === VERSION); cache[id] = ok; return ok; });
  }
  function setConsent(id, granted) {
    return get(COL, id).then(function (prev) {
      var now = new Date().toISOString();
      var log = ((prev && prev.log) || []).concat([{ granted: granted, version: VERSION, at: now }]).slice(-50);
      cache[id] = granted;
      return put(COL, id, { id: id, granted: granted, version: VERSION, updatedAt: now, log: log });
    });
  }
  var langP = get('kyrosia.profile', 'me').then(function (p) { return (p && T[p.lang]) ? p.lang : 'en'; /* base language English (D-031) */ });

  // ---------- modal ----------
  function modal(title, text, buttons) {
    return new Promise(function (resolve) {
      var o = document.createElement('div');
      o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', title);
      o.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:rgba(17,26,46,.72);display:flex;align-items:center;justify-content:center;padding:16px;font:16px/1.45 system-ui,-apple-system,Segoe UI,Roboto,sans-serif';
      var b = document.createElement('div');
      b.style.cssText = 'background:#FBFAF5;color:#111A2E;max-width:420px;width:100%;border-radius:18px;padding:18px;box-shadow:0 20px 60px rgba(0,0,0,.35)';
      var h = document.createElement('h2'); h.textContent = title; h.style.cssText = 'margin:0 0 8px;font-size:1.15rem';
      var p = document.createElement('p'); p.textContent = text; p.style.cssText = 'margin:0 0 14px';
      var row = document.createElement('div'); row.style.cssText = 'display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap';
      b.appendChild(h); b.appendChild(p); b.appendChild(row); o.appendChild(b);
      buttons.forEach(function (bt, i) {
        var e = document.createElement('button'); e.type = 'button'; e.textContent = bt.label;
        e.style.cssText = 'min-height:44px;padding:9px 16px;border-radius:999px;font:600 15px system-ui,sans-serif;cursor:pointer;' + (bt.primary ? 'background:#1E7F78;color:#fff;border:1.5px solid #1E7F78' : 'background:transparent;color:#111A2E;border:1.5px solid #DCD8CA');
        e.addEventListener('click', function (ev) { var v = bt.onClick ? bt.onClick(ev) : bt.value; o.remove(); resolve(v); });
        row.appendChild(e); if (i === buttons.length - 1) setTimeout(function () { e.focus(); }, 0);
      });
      (document.body || document.documentElement).appendChild(o);
    });
  }

  // iOS: the system motion prompt must be requested inside the click, so the Allow button does it.
  var origMotionPerm = window.DeviceMotionEvent && typeof DeviceMotionEvent.requestPermission === 'function' ? DeviceMotionEvent.requestPermission.bind(DeviceMotionEvent) : null;
  var origOrientPerm = window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission === 'function' ? DeviceOrientationEvent.requestPermission.bind(DeviceOrientationEvent) : null;
  var iosResult = null;

  var pending = {}, lastNo = {}, modalChain = Promise.resolve();
  /* v0.3: one dialog at a time (queue), and no second ask for the same permission within 5 s of a 'Not now' */
  function queuedModal(a, b, c) { var r = modalChain.then(function () { return modal(a, b, c); }); modalChain = r.then(function () {}, function () {}); return r; }
  function require(id) {
    if (pending[id]) return pending[id];
    if (lastNo[id] && Date.now() - lastNo[id] < 5000) return Promise.resolve(false);
    pending[id] = isGranted('core.local.storage').then(function (setup) {
      return langP.then(function (lang) {
        var L = T[lang];
        if (!setup) {
          return queuedModal(L.setup, L.setupText, [{ label: L.notNow, value: false }, { label: L.open, primary: true, onClick: function () { location.href = ROOT + 'index.html'; return false; } }]);
        }
        return isGranted(id).then(function (ok) {
          if (ok) return true;
          var tt = L[id] || [id, ''];
          return queuedModal(tt[0], tt[1] + ' ' + L.settings, [
            { label: L.notNow, value: false },
            { label: L.allow, primary: true, onClick: function () {
              if (id === 'motion.sensors' && (origMotionPerm || origOrientPerm)) {
                iosResult = Promise.all([origMotionPerm ? origMotionPerm() : 'granted', origOrientPerm ? origOrientPerm() : 'granted'])
                  .then(function (r) { return r.indexOf('denied') >= 0 ? 'denied' : 'granted'; }, function () { return 'denied'; });
              }
              return true;
            } }
          ]).then(function (yes) { return yes ? setConsent(id, true).then(function () { return true; }) : false; });
        });
      });
    }).then(function (v) { delete pending[id]; if (!v) lastNo[id] = Date.now(); return v; }, function () { delete pending[id]; lastNo[id] = Date.now(); return false; });
    return pending[id];
  }

  // ---------- GPS ----------
  if (window.Geolocation && navigator.geolocation) {
    var GP = Geolocation.prototype, oWatch = GP.watchPosition, oGet = GP.getCurrentPosition, oClear = GP.clearWatch;
    var denied = function (err) { if (err) err({ code: 1, PERMISSION_DENIED: 1, message: 'Location permission not given in Kyrosia.' }); };
    var nextId = 900000, live = {};
    GP.watchPosition = function (ok, err, opt) {
      var geo = this, id = ++nextId; live[id] = null;
      require('location.use').then(function (y) {
        if (!(id in live)) return;
        if (y) live[id] = oWatch.call(geo, ok, err, opt); else { delete live[id]; denied(err); }
      });
      return id;
    };
    GP.clearWatch = function (id) {
      if (id in live) { if (live[id] !== null) oClear.call(this, live[id]); delete live[id]; } else oClear.call(this, id);
    };
    GP.getCurrentPosition = function (ok, err, opt) {
      var geo = this;
      require('location.use').then(function (y) { if (y) oGet.call(geo, ok, err, opt); else denied(err); });
    };
  }

  // ---------- motion sensors ----------
  var MOTION = { devicemotion: 1, deviceorientation: 1, deviceorientationabsolute: 1 };
  var queued = [], motionState = 'unknown'; // unknown | asking | granted | refused
  var oAdd = window.addEventListener, oRemove = window.removeEventListener;
  window.addEventListener = function (type, fn, opt) {
    if (!MOTION[type] || motionState === 'granted') return oAdd.call(this, type, fn, opt);
    queued.push([type, fn, opt]);
    if (motionState === 'unknown' || motionState === 'refused') {
      motionState = 'asking';
      require('motion.sensors').then(function (y) {
        motionState = y ? 'granted' : 'refused';
        if (y) { var q = queued; queued = []; q.forEach(function (a) { oAdd.call(window, a[0], a[1], a[2]); }); }
        else queued = [];
      });
    }
  };
  window.removeEventListener = function (type, fn, opt) {
    if (MOTION[type]) queued = queued.filter(function (a) { return !(a[0] === type && a[1] === fn); });
    return oRemove.call(this, type, fn, opt);
  };
  isGranted('motion.sensors').then(function (ok) { if (ok && motionState === 'unknown') motionState = 'granted'; });
  function wrapPerm(C) {
    if (!C || typeof C.requestPermission !== 'function') return;
    C.requestPermission = function () {
      return require('motion.sensors').then(function (y) {
        if (!y) return 'denied';
        motionState = 'granted';
        return iosResult || 'granted';
      });
    };
  }
  wrapPerm(window.DeviceMotionEvent); wrapPerm(window.DeviceOrientationEvent);
  // Generic Sensor API (Gyroscope, Accelerometer...): only offered once motion permission exists.
  ['Gyroscope', 'Accelerometer', 'LinearAccelerationSensor', 'GravitySensor', 'AbsoluteOrientationSensor', 'RelativeOrientationSensor'].forEach(function (n) {
    if (!window[n]) return;
    var Orig = window[n];
    try { delete window[n]; } catch (e) { /* ignore */ }
    window[n] = undefined;
    isGranted('motion.sensors').then(function (ok) { if (ok) window[n] = Orig; });
  });

  // ---------- shared model: report a finished activity to Kyrosia ----------
  // Written to the "kyrosia.inbox" collection; the Kyrosia app turns each item into an
  // "activity.completed" event (Garden care drop + achievements) the next time it opens.
  // Only health activities report; the Extra games never call this. No measurements are sent.
  var KINDS = { relax: 1, mind: 1, move: 1 };
  function localDate() { var d = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); }
  function recordAction(kind, source) {
    if (!KINDS[kind]) return Promise.resolve(false);
    return isGranted('core.local.storage').then(function (ok) {
      if (!ok) return false;
      var id = 'a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
      return put('kyrosia.inbox', id, { id: id, kind: kind, source: String(source || '').slice(0, 40), date: localDate(), at: new Date().toISOString() }).then(function () { return true; });
    }).catch(function () { return false; });
  }

  window.KyrosiaGate = { require: require, isGranted: isGranted, recordAction: recordAction, root: ROOT };
})();

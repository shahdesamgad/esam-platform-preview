/* نسخة معاينة — الجارد ده بيوقف أي كتابة على قاعدة البيانات.
   بيشتغل قبل أي سكربت تاني في الصفحة، وبيمنع أي نداء لـSupabase من الأساس،
   وبيرسم شريط تنبيه فوق الصفحة. الملف ده مش جزء من الموقع الأصلي. */
(function () {
  'use strict';

  var SU_RE = /(^|\.)supabase\.co$/i;
  var BANNER_TEXT = 'نسخة معاينة — التسجيل متوقف';

  function hostOf(u) {
    try { return new URL(u, location.href).hostname; } catch (e) { return ''; }
  }
  function isSupabase(u) {
    if (!u) return false;
    if (SU_RE.test(hostOf(u))) return true;
    return String(u).indexOf('supabase.co') !== -1;
  }
  function fakeResponse(body, status) {
    return new Response(body, {
      status: status,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  /* fetch */
  var nativeFetch = window.fetch;
  if (nativeFetch) {
    window.fetch = function (input, init) {
      var url = typeof input === 'string' ? input : (input && input.url) || '';
      if (isSupabase(url)) {
        var method = (init && init.method) || (input && input.method) || 'GET';
        try { console.warn('[preview] blocked ' + method + ' ' + url); } catch (e) {}
        if (url.indexOf('phone_taken') !== -1) {
          return Promise.resolve(fakeResponse('false', 200));
        }
        return Promise.resolve(fakeResponse(JSON.stringify({
          preview: true,
          message: 'نسخة معاينة: الكتابة على قاعدة البيانات متوقفة'
        }), 503));
      }
      return nativeFetch.apply(this, arguments);
    };
  }

  /* XMLHttpRequest */
  if (window.XMLHttpRequest) {
    var open = XMLHttpRequest.prototype.open;
    var send = XMLHttpRequest.prototype.send;
    XMLHttpRequest.prototype.open = function (m, u) {
      this.__previewBlocked = isSupabase(u);
      return open.apply(this, arguments);
    };
    XMLHttpRequest.prototype.send = function () {
      if (this.__previewBlocked) {
        try { console.warn('[preview] blocked XHR ' + this.__previewUrl); } catch (e) {}
        return;
      }
      return send.apply(this, arguments);
    };
  }

  /* sendBeacon */
  if (navigator.sendBeacon) {
    var beacon = navigator.sendBeacon.bind(navigator);
    navigator.sendBeacon = function (u, d) {
      if (isSupabase(u)) { try { console.warn('[preview] blocked beacon ' + u); } catch (e) {} return false; }
      return beacon(u, d);
    };
  }

  /* شريط التنبيه */
  function paint() {
    if (document.getElementById('preview-banner')) return;
    var bar = document.createElement('div');
    bar.id = 'preview-banner';
    bar.setAttribute('role', 'status');
    bar.textContent = BANNER_TEXT;
    bar.style.cssText = [
      'position:relative', 'top:auto', 'z-index:2147483000',
      'display:block', 'box-sizing:border-box', 'width:100%',
      'margin:0', 'padding:9px 14px',
      'background:#132649', 'color:#fff',
      'font-family:"Cairo","Readex Pro",system-ui,-apple-system,sans-serif',
      'font-size:13.5px', 'font-weight:800', 'line-height:1.5',
      'text-align:center', 'letter-spacing:0',
      'border-bottom:2px solid #FFCC20',
      'box-shadow:0 2px 10px rgba(19,38,73,.18)',
      'direction:rtl'
    ].join(';');
    if (document.body) document.body.insertBefore(bar, document.body.firstChild);
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', paint);
  } else {
    paint();
  }

  /* الصفحة تفتح من أولها، عشان الهيدر يبان (من غير ما نغيّر حاجة في المتصفح) */
  try {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    window.addEventListener('load', function () {
      if (!location.hash) window.scrollTo(0, 0);
    });
  } catch (e) {}
})();

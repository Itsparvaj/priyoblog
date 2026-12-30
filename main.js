/*!
 * PriyoBlog Custom Theme Script v1.0.1 (Fast & Full TOC Fixed)
 * Website: https://www.priyoblog.com
 */
(function () {
  'use strict';

  var BASE_URL = (typeof siteUrl !== 'undefined' && siteUrl ? siteUrl : location.origin + '/').replace(/\/?$/, '/');
  var BN_DIGITS = '০১২৩৪৫৬৭৮৯';
  var BN_MONTHS = ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'];

  function toBn(v) {
    return String(v).replace(/\d/g, function (d) { return BN_DIGITS[d]; });
  }

  function cleanUrl(u) {
    return String(u || '').replace(/(\?|&)m=[01]/g, '').replace(/#.*$/, '');
  }

  function escHtml(s) {
    return String(s || '').replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function formatBnDate(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    return toBn(d.getDate()) + ' ' + BN_MONTHS[d.getMonth()] + ', ' + toBn(d.getFullYear());
  }

  function shuffleArr(arr) {
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }

  function getCache(k, ttl) {
    try {
      var raw = sessionStorage.getItem(k);
      if (!raw) return null;
      var obj = JSON.parse(raw);
      if (Date.now() - obj.t > ttl) return null;
      return obj.d;
    } catch (e) { return null; }
  }

  function setCache(k, d) {
    try { sessionStorage.setItem(k, JSON.stringify({ t: Date.now(), d: d })); } catch (e) {}
  }

  function feedUrl(label, params) {
    return BASE_URL + 'feeds/posts/summary' + (label ? '/-/' + encodeURIComponent(label) : '') + '?' + params;
  }

  function parseEntry(entry) {
    var link = '';
    if (entry.link) {
      for (var i = 0; i < entry.link.length; i++) {
        if (entry.link[i].rel === 'alternate') {
          link = cleanUrl(entry.link[i].href);
          break;
        }
      }
    }
    return {
      title: entry.title ? escHtml(entry.title.$t) : '',
      url: link,
      img: entry.media$thumbnail ? entry.media$thumbnail.url : '',
      date: formatBnDate(entry.published ? entry.published.$t : ''),
      published: entry.published ? entry.published.$t : ''
    };
  }

  function unwrapBody(body) {
    var cur = body;
    while (cur && cur.children.length === 1 && /^(DIV|SECTION|ARTICLE)$/i.test(cur.firstElementChild.tagName) && cur.firstElementChild.children.length > 1) {
      cur = cur.firstElementChild;
    }
    return cur;
  }

  function refreshUI() {
    if (typeof window.jtCallback === 'function') window.jtCallback();
  }

  /* ১. ইনস্ট্যান্ট ইমেজ লেজি-লোড (window.load-এর অপেক্ষা ছাড়াই) */
  function initLazyload() {
    var imgs = [].slice.call(document.querySelectorAll('img.lazyload[data-src]'));
    if (!imgs.length) return;
    function loadImg(im) {
      var s = im.getAttribute('data-src');
      if (!s) return;
      im.src = s;
      im.removeAttribute('data-src');
      im.classList.add('loaded');
    }
    if (!('IntersectionObserver' in window)) {
      imgs.forEach(loadImg);
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          io.unobserve(en.target);
          loadImg(en.target);
        }
      });
    }, { rootMargin: '350px 0px' });
    imgs.forEach(function (im) { io.observe(im); });
  }

  /* ২. বাংলা তারিখ ফরম্যাট */
  function initDates() {
    document.querySelectorAll('.date-format[data-date]').forEach(function (el) {
      if (el.dataset.pbDate) return;
      el.dataset.pbDate = '1';
      var bn = formatBnDate(el.getAttribute('data-date'));
      if (bn) el.textContent = bn;
    });
  }

  /* ৩. বাংলা লেবেল ইউনিকোড ফিক্স */
  function initBanglaLabelFix() {
    var m = /^\/search\/label\/([^\/?#]+)/.exec(location.pathname);
    if (!m || document.querySelector('.posts .pc')) return;
    try {
      var raw = decodeURIComponent(m[1]);
      var fixed = raw.normalize('NFC');
      if (fixed === raw) {
        fixed = raw.replace(/\u09af\u09bc/g, '\u09df').replace(/\u09a1\u09bc/g, '\u09dc').replace(/\u09a2\u09bc/g, '\u09dd');
      }
      if (fixed === raw) return;
      fetch(feedUrl(fixed, 'alt=json&max-results=0'))
        .then(function (r) { return r.json(); })
        .then(function (d) {
          if (d && d.feed && parseInt(d.feed.openSearch$totalResults.$t, 10) > 0) {
            location.replace(BASE_URL + 'search/label/' + encodeURIComponent(fixed) + location.search);
          }
        }).catch(function () {});
    } catch (e) {}
  }

  /* ৪. পোস্টের ভেতর #ads-post ও .related-inline বসানো */
  function initAdsPost() {
    var rawBody = document.getElementById('post-body');
    var box = document.getElementById('ads-post');
    if (!rawBody || !box) return;

    var body = unwrapBody(rawBody);
    var widgets = [].slice.call(box.querySelectorAll('.widget')).filter(function (w) {
      var c = w.querySelector('.widget-content');
      return c && (c.innerHTML.trim() !== '' || c.querySelector('.custom-posts'));
    });
    if (!widgets.length) return;

    var blocks = [].slice.call(body.children).filter(function (el) {
      return /^(P|DIV|BLOCKQUOTE|UL|OL|PRE|TABLE|H1|H2|H3)$/i.test(el.tagName) && !el.classList.contains('widget') && el.id !== 'toc-post';
    });
    if (!blocks.length) blocks = [body];

    var total = blocks.length;
    widgets.forEach(function (w, idx) {
      if (w.querySelector('.related-inline')) {
        w.style.cssText = 'margin:22px 0;padding:16px;border-radius:10px;background:var(--glass2);box-shadow:var(--gx)';
      } else {
        w.style.cssText = 'margin:18px 0;text-align:center';
      }
      var pos = Math.min(total - 1, Math.max(0, Math.floor(((idx + 1) / (widgets.length + 1)) * total)));
      var target = blocks[pos];
      if (target && target.parentNode === body) {
        if (/^H[1-3]$/i.test(target.tagName)) {
          target.insertAdjacentElement('beforebegin', w);
        } else {
          target.insertAdjacentElement('afterend', w);
        }
      } else {
        body.appendChild(w);
      }
    });
  }

  /* ৫. অটো টেবিল অব কনটেন্ট (H1, H2, H3, H4 সব হেডিং সাপোর্ট সহ) */
  function initTOC() {
    if (typeof autoTOC !== 'undefined' && String(autoTOC) === 'false') return;
    if (typeof window.toc_temp !== 'function') return;
    var rawBody = document.getElementById('post-body');
    if (!rawBody || document.getElementById('toc-post')) return;

    var heads = [].slice.call(rawBody.querySelectorAll('h1, h2, h3, h4')).filter(function (h) {
      return !h.closest('.widget, .related-inline, .alert, #toc-post') && h.textContent.trim().length > 0;
    });
    if (heads.length < 2) return;

    var list = heads.map(function (h, i) {
      if (!h.id) h.id = 'toc-' + (i + 1);
      var tag = parseInt(h.tagName.slice(1), 10) || 2;
      return {
        id: h.id,
        title: escHtml(h.textContent.trim()),
        level: tag === 1 ? 2 : tag
      };
    });

    var wrap = document.createElement('div');
    wrap.innerHTML = window.toc_temp(list);
    var tocEl = wrap.firstElementChild;
    if (!tocEl) return;

    var body = unwrapBody(rawBody);
    var sel = (typeof positionTOC !== 'undefined' && positionTOC) ? positionTOC : 'p';
    var target = body.querySelector(sel);
    if (target && target.parentNode) {
      target.parentNode.insertBefore(tocEl, target);
    } else {
      body.insertBefore(tocEl, body.firstChild);
    }
  }

  /* ৬. কাস্টম, রিলেটেড, সর্বশেষ পোস্ট ও সাইটম্যাপ (ক্যাশিং সহ দ্রুত লোড) */
  function loadCustomPosts(el) {
    if (!el || el.dataset.pbLoaded) return;
    el.dataset.pbLoaded = '1';

    var funcName = el.getAttribute('data-func') || 'sidebar_temp';
    var title = el.getAttribute('data-title') || '';
    var cb = el.getAttribute('data-callback') || '';

    if (funcName === 'sitemap_temp') {
      var smKey = 'pb_sm_cats';
      var cachedCats = getCache(smKey, 300000);
      var renderSm = function (cats) {
        if (typeof window.sitemap_temp === 'function') {
          el.innerHTML = window.sitemap_temp({ title: title, categories: cats });
        }
        el.classList.remove('visually-hidden');
        if (cb && typeof window[cb] === 'function') window[cb](el);
        else if (typeof window.sitemap_cb === 'function') window.sitemap_cb(el);
        refreshUI();
      };
      if (cachedCats) return renderSm(cachedCats);

      fetch(feedUrl('', 'alt=json&max-results=0'))
        .then(function (r) { return r.json(); })
        .then(function (d) {
          var cats = (d && d.feed && d.feed.category) ? d.feed.category.filter(function (c) {
            return c.term && c.term.indexOf('#') === -1;
          }) : [];
          setCache(smKey, cats);
          renderSm(cats);
        }).catch(function () { el.classList.remove('visually-hidden'); });
      return;
    }

    var items = parseInt(el.getAttribute('data-items'), 10) || 5;
    var shuffleCount = parseInt(el.getAttribute('data-shuffle'), 10) || 0;
    var noItem = cleanUrl(el.getAttribute('data-no-item') || (el.classList.contains('related-inline') ? location.href : ''));
    var rawLabels = el.getAttribute('data-label');

    if (rawLabels === null && el.classList.contains('related')) {
      rawLabels = el.textContent;
    } else if (!rawLabels && el.classList.contains('related-inline')) {
      var relEl = document.querySelector('.custom-posts.related');
      if (relEl && relEl.textContent.trim()) rawLabels = relEl.textContent;
    }

    var labels = (rawLabels || '').split(',').map(function (s) { return s.trim(); }).filter(function (s) {
      return s && s.indexOf('#') === -1;
    }).slice(0, 3);

    var maxFetch = Math.min(100, Math.max(items, shuffleCount) + (noItem ? 2 : 0));
    var requests = (labels.length ? labels : ['']).map(function (lb) {
      var url = feedUrl(lb, 'alt=json&max-results=' + maxFetch);
      var ck = 'pb_fd_' + lb + '_' + maxFetch;
      var cached = getCache(ck, 180000);
      if (cached) return Promise.resolve(cached);
      return fetch(url)
        .then(function (r) { return r.json(); })
        .then(function (d) {
          var entries = (d && d.feed && d.feed.entry) || [];
          var parsed = entries.map(parseEntry);
          setCache(ck, parsed);
          return parsed;
        })
        .catch(function () { return []; });
    });

    Promise.all(requests).then(function (results) {
      var seen = {};
      var posts = [];
      results.forEach(function (list) {
        list.forEach(function (p) {
          if (!p.url || seen[p.url] || (noItem && p.url === noItem)) return;
          seen[p.url] = 1;
          posts.push(p);
        });
      });

      if (shuffleCount > 0) {
        posts = shuffleArr(posts).slice(0, shuffleCount);
      } else {
        posts = posts.slice(0, items);
      }

      if (posts.length && typeof window[funcName] === 'function') {
        el.innerHTML = window[funcName]({ title: title, posts: posts });
        el.classList.remove('visually-hidden');
      } else {
        el.innerHTML = '';
      }
      if (cb && typeof window[cb] === 'function') window[cb](el);
      refreshUI();
      initLazyload();
    });
  }

  function initCustomPosts() {
    var els = [].slice.call(document.querySelectorAll('.custom-posts'));
    if (!els.length) return;
    if (!('IntersectionObserver' in window)) {
      els.forEach(loadCustomPosts);
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          io.unobserve(en.target);
          loadCustomPosts(en.target);
        }
      });
    }, { rootMargin: '500px 0px' });

    els.forEach(function (el) {
      /* সাইডবার ও ইনলাইন পোস্ট দেরি না করে সাথে সাথেই লোড হবে */
      if (el.closest('#sidebar-static') || el.classList.contains('related-inline') || el.getAttribute('data-func') === 'sitemap_temp') {
        loadCustomPosts(el);
      } else {
        io.observe(el);
      }
    });
  }

  /* ৭. নাম্বারযুক্ত পেজিনেশন (ক্যাশিং সহ দ্রুত লোড) */
  function initPagination() {
    var pg = document.getElementById('pagination');
    if (!pg || pg.getAttribute('data-pagination') !== 'true') return;

    var label = pg.getAttribute('data-label') || '';
    var params = new URLSearchParams(location.search);
    var urlMax = parseInt(params.get('max-results'), 10);
    var postCount = parseInt(pg.getAttribute('data-posts'), 10) || 10;
    var hasOlder = !!pg.querySelector('a');
    var perPage = urlMax || (params.has('updated-max') ? 10 : (hasOlder ? postCount : 10));
    if (perPage < 1) perPage = 10;

    function build(timestamps) {
      var totalPages = Math.ceil(timestamps.length / perPage);
      if (totalPages <= 1) return;

      var cur = 1;
      var hashMatch = /#PageNo=(\d+)/.exec(location.hash);
      if (hashMatch) {
        cur = parseInt(hashMatch[1], 10);
      } else if (params.get('updated-max')) {
        var uTime = new Date(params.get('updated-max')).getTime();
        for (var p = 2; p <= totalPages; p++) {
          var eTime = new Date(timestamps[(p - 1) * perPage]).getTime();
          if (Math.abs(eTime - uTime) <= 2000 || eTime < uTime) {
            cur = p;
            break;
          }
        }
      }
      if (cur < 1) cur = 1;
      if (cur > totalPages) cur = totalPages;

      function pageUrl(n) {
        if (n === 1) {
          return label ? BASE_URL + 'search/label/' + encodeURIComponent(label) + '?max-results=' + perPage : BASE_URL;
        }
        var ts = timestamps[(n - 1) * perPage];
        return (label ? BASE_URL + 'search/label/' + encodeURIComponent(label) : BASE_URL + 'search') +
          '?updated-max=' + encodeURIComponent(ts) + '&max-results=' + perPage + '#PageNo=' + n;
      }

      var html = '<ul>';
      if (cur > 1) {
        html += '<li><a aria-label="আগের পাতা" href="' + pageUrl(cur - 1) + '"><svg aria-hidden="true" class="i"><use href="#i-arrow-l"/></svg></a></li>';
      }

      var start = Math.max(1, cur - 2);
      var end = Math.min(totalPages, cur + 2);
      if (start > 1) {
        html += '<li><a href="' + pageUrl(1) + '">' + (start > 2 ? '1 ..' : '1') + '</a></li>';
      }
      for (var i = start; i <= end; i++) {
        if (i === cur) {
          html += '<li class="active"><span class="cur">' + i + '</span></li>';
        } else {
          html += '<li><a href="' + pageUrl(i) + '">' + i + '</a></li>';
        }
      }
      if (end < totalPages) {
        html += '<li><a href="' + pageUrl(totalPages) + '">' + (end < totalPages - 1 ? '.. ' + totalPages : totalPages) + '</a></li>';
      }

      if (cur < totalPages) {
        html += '<li><a aria-label="পরের পাতা" href="' + pageUrl(cur + 1) + '"><svg aria-hidden="true" class="i"><use href="#i-arrow-r"/></svg></a></li>';
      }
      html += '</ul>';
      pg.innerHTML = html;
    }

    var pgKey = 'pb_pg_' + label;
    var cached = getCache(pgKey, 300000);
    if (cached) {
      build(cached);
      return;
    }

    fetch(feedUrl(label, 'alt=json&max-results=150'))
      .then(function (r) { return r.json(); })
      .then(function (d) {
        var entries = (d && d.feed && d.feed.entry) || [];
        var ts = entries.map(function (e) { return e.published.$t; });
        setCache(pgKey, ts);
        build(ts);
      }).catch(function () {});
  }

  /* ৮. ব্লগার থ্রেডেড কমেন্ট ফর্ম */
  function initComments() {
    var box = document.getElementById('comments');
    var form = document.getElementById('threaded-comment-form');
    var iframe = document.getElementById('comment-editor');
    var btn = document.getElementById('comment-button');
    var addWrap = document.getElementById('add-comment');
    if (!box || !form || !iframe) return;

    var scriptRan = 0;
    function openForm(src, holder) {
      if (!src) return;
      if (holder) holder.appendChild(form);
      form.classList.remove('d-none');
      iframe.style.minHeight = '240px';
      iframe.src = src.replace(/^http:/, 'https:');
      if (!scriptRan) {
        scriptRan = 1;
        var ta = document.getElementById('comment-script');
        if (ta && ta.value) {
          var m = /src=["']([^"']+)["']/.exec(ta.value);
          if (m && window.Defer) Defer.js(m[1], 'pb-cmt-js', 10);
        }
      }
    }

    if (btn) {
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        btn.classList.add('d-none');
        openForm(btn.getAttribute('href'), addWrap);
      });
    }

    box.querySelectorAll('.comment-reply').forEach(function (r) {
      r.addEventListener('click', function (e) {
        e.preventDefault();
        if (btn) btn.classList.remove('d-none');
        openForm(r.getAttribute('href'), r.parentNode);
      });
    });
  }

  /* ৯. অ্যাডসেন্স লেজি-লোড */
  function initAdsense() {
    if (typeof caPubAdsense === 'undefined' || !caPubAdsense) return;
    if (typeof isPreview !== 'undefined' && String(isPreview) === 'true') return;
    var loaded = 0;
    function loadAd() {
      if (loaded) return;
      loaded = 1;
      var s = document.createElement('script');
      s.async = true;
      s.crossOrigin = 'anonymous';
      s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent(caPubAdsense);
      document.head.appendChild(s);
    }
    ['pointerdown', 'keydown', 'scroll', 'touchstart', 'mousemove'].forEach(function (ev) {
      window.addEventListener(ev, loadAd, { once: true, passive: true });
    });
    setTimeout(loadAd, 4500);
  }

  window.PriyoBlog = {
    version: '1.0.1',
    loadCustomPosts: loadCustomPosts
  };

  function boot() {
    initDates();
    initBanglaLabelFix();
    initAdsPost();
    initTOC();
    initLazyload();
    initCustomPosts();
    initPagination();
    initComments();
    initAdsense();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();

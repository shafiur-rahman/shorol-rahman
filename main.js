(() => {
  'use strict';

  /* ------------------------------------------------------------------
     CONTACT SETTINGS — edit these lines and the form is live.

     accessKey: Web3Forms key. Get one free at https://web3forms.com —
                type in the inbox address you want enquiries to land in and
                the key arrives by mail. No account, no dashboard.
                With a key set, pressing the button SENDS the message
                straight to that inbox. Nothing opens, nothing redirects.
     whatsapp:  your number in international format, digits only, no "+".
                Bangladesh example: '8801712345678'
                Only used as a fallback when accessKey is empty.
     email:     fallback mailto address, also only used when accessKey is
                empty. Not where the direct sends go — that inbox is the
                one you registered the key with.
     ------------------------------------------------------------------ */
  const CONTACT = {
    accessKey: "aebb1d40-a040-4eba-93cd-e6f2f3f91f57",
    whatsapp: '',
    email: 'shorol2k14@gmail.com',
  };

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  // Pointer-driven motion is decoration. It only earns its cost on a device with a
  // real cursor, and only when the visitor hasn't asked for less movement.
  const richMotion = finePointer && !reduceMotion;

  const clamp = (n, limit) => Math.max(-limit, Math.min(limit, n));

  // Coalesce pointer work into one frame — pointermove fires far faster than we paint
  const onFrame = fn => {
    let queued = false;
    let last = null;
    return arg => {
      last = arg;
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => { queued = false; fn(last); });
    };
  };

  // Scroll progress bar under the sticky header.
  // Modern browsers drive this off a native scroll timeline in CSS, off the main
  // thread — this listener is only the fallback for the ones that can't.
  const progress = document.querySelector('.progress-bar');
  const hasScrollTimeline = window.CSS && CSS.supports && CSS.supports('animation-timeline', 'scroll()');
  if (progress && !hasScrollTimeline) {
    let ticking = false;
    const update = () => {
      const doc = document.documentElement;
      const max = doc.scrollHeight - doc.clientHeight;
      progress.style.transform = 'scaleX(' + (max > 0 ? doc.scrollTop / max : 0) + ')';
      ticking = false;
    };
    window.addEventListener('scroll', () => {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    update();
  }

  // Reveal-on-scroll (replaces the design's animation-timeline: view()).
  // Siblings cascade rather than landing as one slab — the delay is capped so a long
  // grid never leaves the last card waiting half a second to exist.
  const revealEls = document.querySelectorAll('.reveal');
  revealEls.forEach(el => {
    const siblings = Array.from(el.parentElement.children).filter(n => n.classList.contains('reveal'));
    const index = siblings.indexOf(el);
    if (index > 0) el.style.setProperty('--reveal-delay', Math.min(index, 6) * 55 + 'ms');
  });

  if (reduceMotion || !('IntersectionObserver' in window)) {
    revealEls.forEach(el => el.classList.add('is-in'));
  } else {
    const io = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      }
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
    revealEls.forEach(el => io.observe(el));

    // Safety net. An observer that never gets to deliver — a tab restored from bfcache,
    // a page opened in the background — would leave the first screen blank. Anything
    // already on screen once loading finishes gets shown outright.
    window.addEventListener('load', () => {
      revealEls.forEach(el => {
        if (el.classList.contains('is-in')) return;
        const r = el.getBoundingClientRect();
        if (r.top < window.innerHeight && r.bottom > 0) {
          el.classList.add('is-in');
          io.unobserve(el);
        }
      });
    });
  }

  // Mouse-follow background glow
  if (!reduceMotion) {
    window.addEventListener('pointermove', onFrame(e => {
      const r = document.documentElement.style;
      r.setProperty('--mx', (e.clientX / window.innerWidth * 100).toFixed(2) + '%');
      r.setProperty('--my', (e.clientY / window.innerHeight * 100).toFixed(2) + '%');
    }), { passive: true });
  }

  /* ------------------------------------------------------------------
     Hero headline — per-word mask reveal.

     Words are wrapped at runtime so the markup stays readable and the
     headline is still plain text if this script never runs.
     ------------------------------------------------------------------ */
  const heroTitle = document.querySelector('.hero-title');
  if (heroTitle && !reduceMotion) {
    let order = 0;

    const wrapWord = text => {
      const word = document.createElement('span');
      word.className = 'word';
      const inner = document.createElement('span');
      inner.className = 'word-in';
      inner.style.setProperty('--wd', order++ * 55 + 'ms');
      if (text !== undefined) inner.textContent = text;
      word.appendChild(inner);
      return word;
    };

    const split = node => {
      for (const child of Array.from(node.childNodes)) {
        if (child.nodeType === Node.TEXT_NODE) {
          const frag = document.createDocumentFragment();
          // Keep the whitespace as real text nodes so the line still wraps normally
          for (const part of child.textContent.split(/(\s+)/)) {
            if (!part) continue;
            if (/^\s+$/.test(part)) frag.appendChild(document.createTextNode(part));
            else frag.appendChild(wrapWord(part));
          }
          node.replaceChild(frag, child);
        } else if (child.nodeType === Node.ELEMENT_NODE) {
          if (child.classList.contains('gradient-text')) {
            // Move the gradient span in whole. Splitting it would give each word its
            // own background box and background-clip:text would banding the fill.
            const word = wrapWord();
            node.insertBefore(word, child);
            word.firstChild.appendChild(child);
          } else {
            split(child);
          }
        }
      }
    };

    split(heroTitle);
    // The h1's own rise would double up with the words riding inside it
    heroTitle.classList.remove('rise');
    // Adding .split is the whole trigger — the words animate from CSS, so the headline
    // can't get stranded invisible if a frame callback never arrives.
    heroTitle.classList.add('split');
  }

  /* ------------------------------------------------------------------
     Magnetic pressables — the button leans toward the cursor, then springs back.
     ------------------------------------------------------------------ */
  const pressables = document.querySelectorAll('.btn-primary, .btn-ghost, .btn-door, .btn-outline, .nav-cta');
  pressables.forEach(el => {
    el.classList.add('magnetic');
    if (!richMotion) return;

    const track = onFrame(e => {
      const r = el.getBoundingClientRect();
      if (!r.width) return;
      el.style.setProperty('--mag-x', clamp((e.clientX - (r.left + r.width / 2)) * 0.26, 8).toFixed(1) + 'px');
      el.style.setProperty('--mag-y', clamp((e.clientY - (r.top + r.height / 2)) * 0.26, 8).toFixed(1) + 'px');
      el.style.setProperty('--sx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%');
      el.style.setProperty('--sy', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%');
    });

    el.addEventListener('pointerenter', () => el.classList.add('is-pulling'));
    el.addEventListener('pointermove', track, { passive: true });
    el.addEventListener('pointerleave', () => {
      // Drop the instant tracking first so the spring, not the tracker, does the return
      el.classList.remove('is-pulling');
      el.style.setProperty('--mag-x', '0px');
      el.style.setProperty('--mag-y', '0px');
    });
  });

  // One sheen sweep across the hero CTA, three times, then it leaves you alone
  const heroCta = document.querySelector('.hero-actions .btn-primary');
  if (heroCta && !reduceMotion) heroCta.classList.add('sheen');

  /* ------------------------------------------------------------------
     Cards — cursor spotlight, and a shallow tilt on the two biggest ones.
     ------------------------------------------------------------------ */
  const SPOTLIGHT = '.door-card, .venture-card, .belief-card, .proof-card, .yt-card, .builds-card, .moat-card, .cta-band, .numbers-note, .dayjob-bar';
  document.querySelectorAll(SPOTLIGHT).forEach(el => {
    el.classList.add('spotlight');
    if (!richMotion) return;

    const tilts = el.matches('.door-card, .venture-card');
    if (tilts) el.classList.add('tilt');

    const track = onFrame(e => {
      const r = el.getBoundingClientRect();
      if (!r.width) return;
      const nx = (e.clientX - r.left) / r.width;
      const ny = (e.clientY - r.top) / r.height;
      el.style.setProperty('--sx', (nx * 100).toFixed(1) + '%');
      el.style.setProperty('--sy', (ny * 100).toFixed(1) + '%');
      if (tilts) {
        el.style.setProperty('--ry', ((nx - 0.5) * 10).toFixed(2) + 'deg');
        el.style.setProperty('--rx', ((0.5 - ny) * 10).toFixed(2) + 'deg');
      }
    });

    el.addEventListener('pointermove', track, { passive: true });
    if (tilts) {
      el.addEventListener('pointerenter', () => el.classList.add('is-tilting'));
      el.addEventListener('pointerleave', () => {
        el.classList.remove('is-tilting');
        el.style.setProperty('--rx', '0deg');
        el.style.setProperty('--ry', '0deg');
      });
    }
  });

  document.querySelectorAll('.door-link, .yt-link, .venture-url, .footer-links a, .contact-alt a')
    .forEach(el => el.classList.add('sweep'));

  /* ------------------------------------------------------------------
     Nav — a pill that slides to whichever section you're reading.
     ------------------------------------------------------------------ */
  const navEl = document.querySelector('.nav');
  const navLinks = navEl ? Array.from(navEl.querySelectorAll('.nav-link')) : [];
  if (navEl && navLinks.length && 'IntersectionObserver' in window) {
    const indicator = document.createElement('span');
    indicator.className = 'nav-indicator';
    indicator.setAttribute('aria-hidden', 'true');
    navEl.prepend(indicator);

    let current = null;
    const moveTo = link => {
      current = link;
      navLinks.forEach(l => l.classList.toggle('is-active', l === link));
      if (!link) { navEl.classList.remove('has-active'); return; }
      navEl.classList.add('has-active');
      navEl.style.setProperty('--ni-x', link.offsetLeft + 'px');
      navEl.style.setProperty('--ni-w', link.offsetWidth + 'px');
    };

    const sections = navLinks
      .map(link => ({ link, el: link.pathname === location.pathname && link.hash ? document.querySelector(link.hash) : null }))
      .filter(pair => pair.el);

    const visible = new Set();
    const spy = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) visible.add(entry.target);
        else visible.delete(entry.target);
      }
      // Whichever tracked section is crossing the middle of the viewport wins
      const match = sections.find(pair => visible.has(pair.el));
      moveTo(match ? match.link : null);
    }, { rootMargin: '-45% 0px -45% 0px' });
    sections.forEach(pair => spy.observe(pair.el));

    // The pill is positioned in pixels, so it has to be re-measured after a reflow
    window.addEventListener('resize', () => { if (current) moveTo(current); });
  }

  /* ------------------------------------------------------------------
     "40+" counts up the first time it's seen.
     ------------------------------------------------------------------ */
  const buildsNum = document.querySelector('.builds-num');
  if (buildsNum && !reduceMotion && 'IntersectionObserver' in window) {
    const target = parseInt(buildsNum.textContent, 10);
    if (Number.isFinite(target)) {
      const suffix = buildsNum.textContent.replace(/[\d\s]/g, '');
      const counter = document.createElement('span');
      counter.className = 'count';
      counter.textContent = '0';
      buildsNum.textContent = '';
      buildsNum.append(counter, suffix);

      const io = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        const start = performance.now();
        const tick = now => {
          const t = Math.min((now - start) / 1100, 1);
          // ease-out: the number races ahead, then settles on the final value
          counter.textContent = String(Math.round(target * (1 - Math.pow(1 - t, 3))));
          if (t < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }, { threshold: 0.6 });
      io.observe(buildsNum);
    }
  }

  /* ------------------------------------------------------------------
     Portrait — the glow travels further than the photo, so it reads as depth.
     ------------------------------------------------------------------ */
  const heroVisual = document.querySelector('.hero-visual');
  if (heroVisual && richMotion) {
    const hero = heroVisual.closest('.hero');
    const track = onFrame(e => {
      const r = heroVisual.getBoundingClientRect();
      if (!r.width) return;
      heroVisual.style.setProperty('--px', ((e.clientX - (r.left + r.width / 2)) / r.width * 2).toFixed(3));
      heroVisual.style.setProperty('--py', ((e.clientY - (r.top + r.height / 2)) / r.height * 2).toFixed(3));
    });
    hero.addEventListener('pointermove', track, { passive: true });
    hero.addEventListener('pointerleave', () => {
      heroVisual.style.setProperty('--px', '0');
      heroVisual.style.setProperty('--py', '0');
    });
  }

  // Theme toggle: light is the default, dark is remembered once chosen
  const themeToggle = document.querySelector('.theme-toggle');
  if (themeToggle) {
    const root = document.documentElement;
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    const sync = () => {
      const dark = root.dataset.theme === 'dark';
      themeToggle.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
      if (themeMeta) themeMeta.content = dark ? '#070b12' : '#f7f7f5';
    };
    sync();
    themeToggle.addEventListener('click', () => {
      const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
      root.dataset.theme = next;
      try { localStorage.setItem('theme', next); } catch (e) {}
      sync();
    });
  }

  // Mobile nav toggle
  const navToggle = document.querySelector('.nav-toggle');
  const nav = document.querySelector('.nav');
  if (navToggle && nav) {
    const closeNav = () => {
      nav.classList.remove('is-open');
      navToggle.classList.remove('is-open');
      navToggle.setAttribute('aria-expanded', 'false');
    };
    navToggle.addEventListener('click', () => {
      const open = nav.classList.toggle('is-open');
      navToggle.classList.toggle('is-open', open);
      navToggle.setAttribute('aria-expanded', String(open));
    });
    nav.querySelectorAll('a').forEach(a => a.addEventListener('click', closeNav));
    document.addEventListener('click', e => {
      if (nav.classList.contains('is-open') && !nav.contains(e.target) && !navToggle.contains(e.target)) closeNav();
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeNav(); });
    window.addEventListener('resize', () => { if (window.innerWidth > 700) closeNav(); });
  }

  // Portrait: show the "SR" fallback until assets/portrait.jpg exists
  const img = document.getElementById('portrait-img');
  if (img) {
    const showFallback = () => img.closest('.portrait').classList.add('no-photo');
    if (img.complete && img.naturalWidth === 0) showFallback();
    img.addEventListener('error', showFallback);
  }

  // Sticky mobile CTA: appears once the hero is behind you, hides over the form itself
  const stickyCta = document.getElementById('sticky-cta');
  const contactSection = document.getElementById('contact');
  if (stickyCta && contactSection && 'IntersectionObserver' in window) {
    const hero = document.querySelector('.hero');
    let pastHero = false;
    let atContact = false;
    const sync = () => {
      const show = pastHero && !atContact;
      stickyCta.classList.toggle('is-visible', show);
      stickyCta.setAttribute('aria-hidden', String(!show));
    };
    if (hero) {
      new IntersectionObserver(([e]) => { pastHero = !e.isIntersecting; sync(); }, { threshold: 0 })
        .observe(hero);
    }
    new IntersectionObserver(([e]) => { atContact = e.isIntersecting; sync(); }, { rootMargin: '0px 0px -35% 0px' })
      .observe(contactSection);
  }

  // Lead form
  const form = document.getElementById('lead-form');
  if (form) {
    const statusEl = document.getElementById('form-status');
    const intentLabels = {
      product: 'A product / software company',
      brand: 'A consumer brand or shop',
      other: 'Something else',
    };

    const fieldOf = input => input.closest('.field');
    const errorOf = input => form.querySelector('[data-error-for="' + input.id + '"]');

    const setError = (input, message) => {
      const field = fieldOf(input);
      const err = errorOf(input);
      // Submitting a second time with the same field still empty has to shake again —
      // the class is already on, so the animation needs an explicit restart.
      if (message && field.classList.contains('has-error') && !reduceMotion) {
        input.style.animation = 'none';
        void input.offsetWidth;
        input.style.animation = '';
      }
      field.classList.toggle('has-error', Boolean(message));
      input.setAttribute('aria-invalid', message ? 'true' : 'false');
      if (err) {
        err.textContent = message || '';
        err.hidden = !message;
      }
    };

    const validate = input => {
      const value = input.value.trim();
      if (!value) {
        setError(input, {
          'lf-name': 'Your name, so I know who I\'m replying to.',
          'lf-contact': 'I need a WhatsApp number or email to reply to.',
          'lf-message': 'Tell me the problem — even one line helps.',
        }[input.id] || 'This one is required.');
        return false;
      }
      // A contact is usable if it looks like an email or has enough digits for a phone number
      if (input.id === 'lf-contact') {
        const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
        const isPhone = value.replace(/\D/g, '').length >= 10;
        if (!isEmail && !isPhone) {
          setError(input, 'That doesn\'t look like an email or a phone number yet.');
          return false;
        }
      }
      setError(input, '');
      return true;
    };

    const inputs = Array.from(form.querySelectorAll('.input'));
    inputs.forEach(input => {
      // Only start validating live once the field has already failed — don't nag mid-typing
      input.addEventListener('input', () => {
        if (fieldOf(input).classList.contains('has-error')) validate(input);
      });
      input.addEventListener('blur', () => { if (input.value.trim()) validate(input); });
    });

    // The door cards already asked "what do you run?" — carry that answer into the form
    // so the visitor never answers the same question twice.
    document.querySelectorAll('[data-intent]').forEach(link => {
      link.addEventListener('click', () => {
        const radio = form.querySelector('input[name="intent"][value="' + link.dataset.intent + '"]');
        if (radio) radio.checked = true;
      });
    });

    const submitBtn = form.querySelector('.btn-submit');
    const noteEl = form.querySelector('.form-note');
    const isEmail = value => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

    const setStatus = (message, tone) => {
      if (!statusEl) return;
      statusEl.textContent = message;
      statusEl.classList.toggle('is-error', tone === 'error');
      statusEl.classList.toggle('is-visible', Boolean(message));
    };

    // Without a key there is no backend to post to, so the button keeps its old
    // behaviour — opening the visitor's own app. Say so, rather than promising a
    // send that can't happen.
    if (!CONTACT.accessKey && noteEl) {
      noteEl.textContent = 'Opens your own ' + (CONTACT.whatsapp ? 'WhatsApp' : 'mail app') +
        ' with the message ready — nothing is sent until you hit send there.';
    }

    let sending = false;

    form.addEventListener('submit', e => {
      e.preventDefault();
      if (sending) return;

      const results = inputs.map(validate);
      if (results.includes(false)) {
        const firstBad = inputs[results.indexOf(false)];
        firstBad.focus({ preventScroll: true });
        firstBad.scrollIntoView({ block: 'center', behavior: reduceMotion ? 'auto' : 'smooth' });
        return;
      }

      const data = new FormData(form);
      const intent = String(data.get('intent') || 'other');
      const name = String(data.get('name') || '').trim();
      const contact = String(data.get('contact') || '').trim();
      const message = String(data.get('message') || '').trim();

      const body = [
        'Name: ' + name,
        'Reach me on: ' + contact,
        'I run: ' + (intentLabels[intent] || intent),
        '',
        'What I\'m trying to ship:',
        message,
        '',
        '— sent from shorolrahman.com',
      ].join('\n');

      const subject = 'New enquiry from the site — ' + (intentLabels[intent] || intent);

      // Preferred path: post it to the backend so the visitor never leaves the page.
      if (CONTACT.accessKey) {
        sending = true;
        const label = submitBtn ? submitBtn.textContent : '';
        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.textContent = 'Sending…';
        }
        setStatus('Sending…', 'pending');

        fetch('https://api.web3forms.com/submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            access_key: CONTACT.accessKey,
            subject: subject,
            from_name: name + ' (shorolrahman.com)',
            // Only a real address can be replied to directly; a phone number goes in
            // the body instead so the reply-to header stays valid.
            ...(isEmail(contact) ? { email: contact } : {}),
            name: name,
            'Reach them on': contact,
            'They run': intentLabels[intent] || intent,
            message: message,
            // Only send botcheck when it's actually ticked. Sending it as a falsy
            // value still reads as "present" downstream and gets the message binned.
            ...(form.botcheck && form.botcheck.checked ? { botcheck: true } : {}),
          }),
        })
          .then(res => res.json().catch(() => ({ success: res.ok })))
          .then(res => {
            if (!res || !res.success) throw new Error((res && res.message) || 'Send failed');
            form.reset();
            inputs.forEach(input => setError(input, ''));
            setStatus('Sent — it\'s in my inbox. I\'ll reply within 24 hours, personally.', 'ok');
          })
          .catch(() => {
            // Never swallow it. Hand back a working route rather than a dead end.
            setStatus('That didn\'t go through — the connection dropped somewhere. Mail me directly at ' + CONTACT.email + ' and I\'ll pick it up.', 'error');
          })
          .then(() => {
            sending = false;
            if (submitBtn) {
              submitBtn.disabled = false;
              submitBtn.textContent = label;
            }
          });
        return;
      }

      // No key configured — fall back to handing the message to the visitor's own app.
      if (CONTACT.whatsapp) {
        window.open('https://wa.me/' + CONTACT.whatsapp + '?text=' + encodeURIComponent(body), '_blank', 'noopener');
      } else {
        window.location.href =
          'mailto:' + CONTACT.email +
          '?subject=' + encodeURIComponent(subject) +
          '&body=' + encodeURIComponent(body);
      }

      setStatus('Opening your ' + (CONTACT.whatsapp ? 'WhatsApp' : 'mail app') + ' with the message ready — hit send there and it reaches me.', 'ok');
    });
  }
})();

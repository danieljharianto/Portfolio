(() => {
// project.js

// 1. Read ?id= from the URL
const params = new URLSearchParams(window.location.search);
const id     = params.get('id');

// 2. Find the matching project
const index = projects.findIndex(p => p.id === id);
const p     = projects[index];

// 3. If no match, go back to home
if (!p) {
  window.location.replace('index.html');
  return;
}

// 4. Update browser tab title
document.title = `${p.title} — Daniel J Harianto`;

// 5. Hero
// document.getElementById('projectNumber').textContent =
//   `${p.id} / 0${projects.length}`;

document.getElementById('projectTitle').textContent = p.title;
document.getElementById('projectYear').textContent = p.year || '';
document.getElementById('projectLocation').textContent = p.location || '';
document.getElementById('projectMetadata').innerHTML = [['Medium', p.medium], ['Status', p.status]]
  .filter(([, value]) => value).map(([label, value]) => '<dt>' + label + '</dt><dd>' + value + '</dd>').join('');

// 6. Cover — real image or gradient placeholder
const cover = document.getElementById('projectCover');

if (/\.mp4$/i.test(p.video || '')) {
  // Local cover video: silent loop, like the clips in the image grid
  cover.innerHTML = `<div class="project-cover-video"><video src="${p.video}" poster="Image/Cover/${p.id}_1440.webp" aria-label="${p.title}" autoplay muted loop playsinline></video></div>`;
  const coverVideo = cover.querySelector('video');
  coverVideo.muted = true;
  coverVideo.play().catch(error => { if (error.name === 'NotAllowedError') coverVideo.controls = true; });
} else if (p.video) {
  // Embedded video is zoomed to fill the same frame as the image covers, so it plays as a silent looping
  // background: YouTube's controls would be cut off at the top and bottom anyway.
  let embed = p.video;
  const youtubeId = (embed.match(/youtube\.com\/embed\/([\w-]+)/) || [])[1];
  if (youtubeId) {
    const url = new URL(embed);
    Object.entries({ autoplay: 1, mute: 1, controls: 0, loop: 1, playlist: youtubeId, playsinline: 1, rel: 0, disablekb: 1 })
      .forEach(([key, value]) => url.searchParams.set(key, value));
    embed = url.toString();
  }
  cover.innerHTML = `<div class="project-cover-video project-cover-embed"><iframe src="${embed}" title="${p.title}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></div>`;
  if (youtubeId) {
    // Full-screen button: opens the same video with YouTube's controls and sound, over the whole screen.
    const openButton = document.createElement('button');
    openButton.type = 'button';
    openButton.className = 'cover-fullscreen';
    openButton.setAttribute('aria-label', 'Play video full screen');
    openButton.title = 'Full screen';
    cover.querySelector('.project-cover-embed').append(openButton);
    openButton.addEventListener('click', () => {
      const overlay = document.createElement('div');
      overlay.className = 'video-overlay';
      overlay.setAttribute('role', 'dialog');
      overlay.setAttribute('aria-label', p.title);
      overlay.innerHTML = `<iframe src="https://www.youtube.com/embed/${youtubeId}?autoplay=1&playsinline=1&rel=0" title="${p.title}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe><button type="button" class="video-overlay-close" aria-label="Close video">×</button>`;
      document.body.append(overlay);
      const close = () => {
        document.removeEventListener('keydown', onKey);
        document.removeEventListener('fullscreenchange', onFullscreen);
        if (document.fullscreenElement === overlay) document.exitFullscreen().catch(() => {});
        overlay.remove();
        openButton.focus();
      };
      const onKey = event => { if (event.key === 'Escape') close(); };
      // Leaving the browser's full screen (Esc) also closes the overlay.
      const onFullscreen = () => { if (!document.fullscreenElement) close(); };
      overlay.querySelector('.video-overlay-close').addEventListener('click', close);
      document.addEventListener('keydown', onKey);
      overlay.querySelector('.video-overlay-close').focus();
      if (overlay.requestFullscreen) overlay.requestFullscreen().then(() => document.addEventListener('fullscreenchange', onFullscreen)).catch(() => {});
    });
  }
} else if (p.image) {
  const image = document.createElement('img');
  // Sharp copies in two widths; without them (a new project) the original image is used.
  image.addEventListener('error', () => { image.removeAttribute('srcset'); }, { once: true });
  image.sizes = '100vw';
  image.srcset = `Image/Cover/${p.id}_1440.webp 1440w, Image/Cover/${p.id}.webp 2880w`;
  image.src = p.image;
  image.alt = p.title;
  if (p.coverPos) image.style.setProperty('--cover-pos', p.coverPos); // focus point when the capped height crops it
  image.fetchPriority = 'high';
  image.decoding = 'async';
  cover.append(image);
} else {
  cover.innerHTML = '<div class="project-cover-placeholder">' + (p.medium || p.title) + '</div>';
}


// 7. Info bar + Overview
document.getElementById('projectIntroSection').innerHTML = `
  <div class="project-intro-overview">
    ${p.highlight ? `<p class="project-overview-highlight">${p.highlight}</p>` : ''}
    ${Array.isArray(p.long) ? p.long.map(para => `<p>${para}</p>`).join('') : `<p>${p.long || p.desc || ''}</p>`}
  </div>
`;

// 8b. Prototype link + tags
const protoWrap = document.getElementById('projectPrototype');
const tagsHTML = (p.tags || []).filter(Boolean).map(t => `<span class="tag">${t}</span>`).join('');
if (protoWrap) {
  if (p.prototype) {
    protoWrap.innerHTML = `
      <div class="prototype-band">
        <a href="${p.prototype.url}" class="prototype-link" target="_blank" rel="noopener">
          ${p.prototype.label || 'Launch Prototype'}
        </a>
        <div><strong>Category</strong><div class="prototype-tags">${tagsHTML}</div></div>
      </div>
    `;
  } else {
    protoWrap.innerHTML = `<div class="prototype-band"><div></div><div><strong>Category</strong><div class="prototype-tags">${tagsHTML}</div></div></div>`;
  }
}

// 9. Image grid — extra images or placeholders
// A 'full' block with controls: true gets a click-to-play video with sound (optional poster).
const player = (src, alt, poster) =>
  `<video class="has-controls" src="${src}" ${poster ? `poster="${poster}"` : ''} aria-label="${alt}" controls playsinline preload="metadata"></video>`;

const grid = document.getElementById('projectImageGrid');
const imgs = p.images ? p.images : [];

// Looping .mp4 clips render as silent autoplay video with no controls; everything else as <img>
const media = (src, alt) => /\.mp4$/i.test(src)
  ? `<video data-lazy-src="${src}" aria-label="${alt}" autoplay muted loop playsinline disablepictureinpicture disableremoteplayback></video>`
  : `<img src="${src}" alt="${alt}" />`;

if (imgs.length > 0) {

  grid.innerHTML = imgs.map((img, i) => {
    const layout = typeof img === 'object' ? (img.layout || 'single') : 'single';

    // ── FEATURE: 2/3 image(s) + 1/3 text side by side ──
    if (layout === 'feature') {
      const title   = img.title || '';
      const textRaw = img.text || '';
      const reverse = img.reverse || false;
      const text    = Array.isArray(textRaw)
        ? textRaw.map(para => `<p class="image-block-text">${para}</p>`).join('')
        : textRaw ? `<p class="image-block-text">${textRaw}</p>` : '';

      // multi-image: srcs[0] besar, srcs[1]+srcs[2] kecil di bawah
      const srcs = img.srcs || [];
      const photoCol = srcs.length > 0 ? `
        <div class="image-block-photos feature-photos">
          <div class="grid-img-inner">
            ${media(srcs[0], `${title || p.title}`)}
          </div>
          ${srcs.length > 1 ? `
            <div class="feature-photos-small">
              ${srcs.slice(1).map(s => `
                <div class="grid-img-inner">
                  ${media(s, `${title || p.title}`)}
                </div>
              `).join('')}
            </div>
          ` : ''}
        </div>
      ` : `
        <div class="image-block-photos">
          <div class="grid-img-wrap" data-src="${img.src || ''}">
            <div class="grid-img-inner">
              ${media(img.src || '', `${title || p.title}`)}
            </div>
          </div>
        </div>
      `;

      const descCol = `
        <div class="image-block-desc">
          ${title ? `<h4 class="image-block-title">${title}</h4>` : ''}
          ${text}
        </div>
      `;
      return `
        <div class="image-block image-block--feature ${reverse ? 'image-block--reverse' : ''}">
          ${reverse ? descCol + photoCol : photoCol + descCol}
        </div>
      `;
    }

    // ── FULL: one image full width + description below ──
    if (layout === 'full') {
      const src     = img.src || '';
      const title   = img.title || '';
      const textRaw = img.text || '';
      const text    = Array.isArray(textRaw)
        ? textRaw.map(para => `<p class="image-block-text">${para}</p>`).join('')
        : textRaw ? `<p class="image-block-text">${textRaw}</p>` : '';

      return `
        <div class="image-block image-block--full${img.border ? ' image-block--border' : ''}">
          ${src ? `<div class="grid-img-wrap" data-src="${src}"${img.maxWidth ? ` style="max-width: ${img.maxWidth}px"` : ''}>
            <div class="grid-img-inner">
              ${img.controls ? player(src, title || p.title, img.poster) : media(src, `${title || p.title}`)}

            </div>
          </div>` : ''}
          ${title || text ? `
            <div class="image-block-full-desc">
              ${title ? `<h4 class="image-block-title">${title}</h4>` : ''}
              ${text}
            </div>` : ''}
        </div>
      `;
    }

    // ── DUO: 2 images side by side ──
    if (layout === 'duo') {
      const images  = img.images || img.srcs || [];
      const title   = img.title || '';
      const textRaw = img.text || '';
      const text    = Array.isArray(textRaw)
        ? textRaw.map(para => `<p class="image-block-text">${para}</p>`).join('')
        : textRaw ? `<p class="image-block-text">${textRaw}</p>` : '';

      return `
        <div class="image-block image-block--duo">
          <div class="image-block-duo-photos"${img.ratio ? ` style="--ratio: ${img.ratio}"` : ''}>
            ${images.map((imgData, j) => {
              const src = typeof imgData === 'string' ? imgData : imgData.src;
              const imgTitle = typeof imgData === 'object' ? (imgData.title || '') : '';
              const imgTextRaw = typeof imgData === 'object' ? (imgData.text || '') : '';
              const imgText = Array.isArray(imgTextRaw)
                ? imgTextRaw.map(para => `<p class="image-block-text">${para}</p>`).join('')
                : imgTextRaw ? `<p class="image-block-text">${imgTextRaw}</p>` : '';

              return `
                <div class="duo-item">
                  <div class="grid-img-wrap" data-src="${src}">
                    <div class="grid-img-inner">
                      ${media(src, `${imgTitle || title} ${j + 1}`)}
                    </div>
                  </div>
                  ${imgTitle || imgText ? `
                    <div class="duo-item-desc">
                      ${imgTitle ? `<h4 class="image-block-title-duo">${imgTitle}</h4>` : ''}
                      ${imgText}
                    </div>` : ''}
                </div>
              `;
            }).join('')}
          </div>
          ${title || text ? `
            <div class="image-block-duo-desc">
              ${title ? `<h4 class="image-block-title">${title}</h4>` : ''}
              ${text}
            </div>` : ''}
        </div>
      `;
    }

    // ── SINGLE: image + description side by side ──
    const src     = typeof img === 'string' ? img : img.src;
    const title   = typeof img === 'object' ? (img.title   || '') : '';
    const textRaw = typeof img === 'object' ? (img.text    || '') : '';
    const reverse = typeof img === 'object' ? (img.reverse || false) : false;
    const text    = Array.isArray(textRaw)
      ? textRaw.map(para => `<p class="image-block-text">${para}</p>`).join('')
      : textRaw ? `<p class="image-block-text">${textRaw}</p>` : '';

    const photoCol = `
      <div class="image-block-photos">
        <div class="grid-img-wrap" data-src="${src}">
          <div class="grid-img-inner">
            ${media(src, `${title || p.title}`)}

          </div>
        </div>
      </div>
    `;

    const descCol = `
      <div class="image-block-desc">
        ${title ? `<h4 class="image-block-title">${title}</h4>` : ''}
        ${text}
      </div>
    `;

    return `
      <div class="image-block ${reverse ? 'image-block--reverse' : ''}">
        ${reverse ? descCol + photoCol : photoCol + descCol}
      </div>
    `;

  }).join('');

  

} else {
  grid.innerHTML = '';
}

// 10. Previous / next project, in homepage order; the last project continues to the first
const pager = document.getElementById('projectPager');
[['Previous', -1, 'prev'], ['Next', 1, 'next']].forEach(([label, step, rel]) => {
  const other = projects[(index + step + projects.length) % projects.length];
  const link = document.createElement('a');
  link.className = `pager-link pager-${rel}`;
  link.href = `project.html?id=${encodeURIComponent(other.id)}`;
  link.rel = rel;
  const small = document.createElement('span');
  small.className = 'pager-label';
  small.textContent = label;
  const icon = document.createElement('span');
  icon.className = 'icon icon-back';
  icon.setAttribute('aria-hidden', 'true');
  small[step < 0 ? 'prepend' : 'append'](icon);
  const title = document.createElement('span');
  title.className = 'pager-title';
  title.textContent = other.title;
  link.append(small, title);
  pager.append(link);
});

// Autoplay clips download only when nearly in view, and pause again once off screen
const lazyVideos = document.querySelectorAll('#projectImageGrid video[data-lazy-src]');
// Phones get a lighter 1080p copy (same name + _1080) of the largest recordings.
const phoneCopies = ['02_DH_Proj13_3.mp4', '04_DH_Proj13_2.mp4', '02_DH_Proj15_2.mp4', '05_DH_Proj15.mp4', '02_DH_Proj7_3.mp4', '29_DH_Proj20_1.mp4', '29_DH_Proj20_2.mp4'];
const isPhone = window.matchMedia('(max-width: 600px), (max-height: 500px) and (hover: none)').matches;
const videoSrc = src => isPhone && phoneCopies.includes(src.split('/').pop()) ? src.replace(/\.mp4$/, '_1080.mp4') : src;
const startVideo = video => {
  if (!video.getAttribute('src')) video.src = videoSrc(video.dataset.lazySrc);
  video.play().catch(error => {
    // Autoplay is blocked (e.g. iPhone low power mode): show controls so the clip can still be started.
    if (error.name === 'NotAllowedError') { video.controls = true; video.classList.add('has-controls'); }
  });
};
if ('IntersectionObserver' in window) {
  const videoObserver = new IntersectionObserver(entries => entries.forEach(entry => {
    if (entry.isIntersecting) startVideo(entry.target);
    else entry.target.pause();
  }), { rootMargin: '600px 0px' });
  lazyVideos.forEach(video => videoObserver.observe(video));
} else {
  lazyVideos.forEach(startVideo);
}

document.querySelectorAll('#projectImageGrid img').forEach(img => {
  img.loading = 'lazy';
  img.decoding = 'async';
});

// Diagrams wider than the screen scroll sideways: say so below them, only while they really overflow
const diagrams = [...document.querySelectorAll('#projectImageGrid .grid-img-inner > img[src$=".svg"]')].map(img => img.parentElement);
const updateScrollHints = () => diagrams.forEach(box => {
  const scrollable = box.scrollWidth > box.clientWidth + 8 && getComputedStyle(box).overflowX === 'auto';
  let hint = box.nextElementSibling;
  if (scrollable === Boolean(hint)) return;
  box.classList.toggle('is-scrollable', scrollable);
  if (!scrollable) { hint.remove(); box.removeAttribute('tabindex'); return; }
  box.tabIndex = 0;
  hint = document.createElement('p');
  hint.className = 'scroll-hint';
  hint.innerHTML = 'Swipe to see the full diagram <span class="icon icon-back" aria-hidden="true"></span>';
  box.after(hint);
});
diagrams.forEach(box => {
  const img = box.firstElementChild;
  if (img.complete) updateScrollHints();
  else img.addEventListener('load', updateScrollHints, { once: true });
});
window.addEventListener('resize', updateScrollHints);

})();

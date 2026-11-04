(() => {
  const FRAME_COUNT = 190;
  const canvas = document.getElementById('animation-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d', { alpha: false });
  const loader = document.getElementById('loader');
  const loaderBar = document.getElementById('loader-bar');
  const loaderText = document.getElementById('loader-text');

  // Set fixed 50% background opacity as requested
  canvas.style.opacity = '0.5';

  // Array to cache all loaded Image objects
  const images = new Array(FRAME_COUNT);
  let loadedCount = 0;

  // Frame tracking and interpolation state
  let targetFrame = 0;
  let currentFrame = 0;
  let lastRenderedFrame = -1;
  let needsRedraw = true;

  // Generate frame path by 1-based index (frames/frame_0001.jpg to frames/frame_0190.jpg)
  const getFramePath = (index) => {
    const padded = String(index + 1).padStart(4, '0');
    return `frames/frame_${padded}.jpg`;
  };

  // Adjust canvas resolution to display size & handle High-DPI screens
  const resizeCanvas = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const displayWidth = window.innerWidth;
    const displayHeight = window.innerHeight;

    if (canvas.width !== Math.round(displayWidth * dpr) || canvas.height !== Math.round(displayHeight * dpr)) {
      canvas.width = Math.round(displayWidth * dpr);
      canvas.height = Math.round(displayHeight * dpr);
      needsRedraw = true;
    }
  };

  // Draw frame with 'cover' aspect ratio so it fills the screen perfectly without stretching
  const renderFrame = (index) => {
    let img = images[index];

    // Fallback if the target frame isn't loaded yet: search closest loaded neighbor
    if (!img || !img.complete || img.naturalWidth === 0) {
      for (let offset = 1; offset < FRAME_COUNT; offset++) {
        const prev = images[index - offset];
        if (prev && prev.complete && prev.naturalWidth > 0) {
          img = prev;
          break;
        }
        const next = images[index + offset];
        if (next && next.complete && next.naturalWidth > 0) {
          img = next;
          break;
        }
      }
    }

    if (!img || !img.complete || img.naturalWidth === 0) return;

    const canvasWidth = canvas.width;
    const canvasHeight = canvas.height;
    const imgWidth = img.naturalWidth;
    const imgHeight = img.naturalHeight;

    const hRatio = canvasWidth / imgWidth;
    const vRatio = canvasHeight / imgHeight;
    const ratio = Math.max(hRatio, vRatio);

    const drawWidth = imgWidth * ratio;
    const drawHeight = imgHeight * ratio;
    const centerShiftX = (canvasWidth - drawWidth) / 2;
    const centerShiftY = (canvasHeight - drawHeight) / 2;

    ctx.drawImage(
      img,
      0,
      0,
      imgWidth,
      imgHeight,
      centerShiftX,
      centerShiftY,
      drawWidth,
      drawHeight
    );
  };

  // Update target frame position according to current document scroll position
  const onScroll = () => {
    const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const progress = maxScroll > 0 ? Math.min(Math.max(scrollTop / maxScroll, 0), 1) : 0;
    targetFrame = progress * (FRAME_COUNT - 1);
  };

  // Smooth physics / lerp animation loop
  const animate = () => {
    const delta = targetFrame - currentFrame;
    if (Math.abs(delta) > 0.001) {
      currentFrame += delta * 0.09;
    } else {
      currentFrame = targetFrame;
    }

    const frameToRender = Math.min(
      FRAME_COUNT - 1,
      Math.max(0, Math.round(currentFrame))
    );

    if (frameToRender !== lastRenderedFrame || needsRedraw) {
      renderFrame(frameToRender);
      lastRenderedFrame = frameToRender;
      needsRedraw = false;
    }

    requestAnimationFrame(animate);
  };

  // Preload all 190 frames asynchronously
  const preloadFrames = () => {
    resizeCanvas();

    // Priority load frame 1 for instant first paint
    const firstImg = new Image();
    firstImg.src = getFramePath(0);
    images[0] = firstImg;

    firstImg.onload = () => {
      loadedCount++;
      renderFrame(0);
      lastRenderedFrame = 0;
    };

    // Preload remaining frames
    for (let i = 0; i < FRAME_COUNT; i++) {
      if (i === 0) continue;

      const img = new Image();
      img.src = getFramePath(i);
      images[i] = img;

      img.onload = () => {
        loadedCount++;
        const pct = Math.round((loadedCount / FRAME_COUNT) * 100);
        if (loaderBar) loaderBar.style.width = `${pct}%`;
        if (loaderText) loaderText.textContent = `Loading Animation ${pct}%`;

        if (loadedCount === FRAME_COUNT) {
          setTimeout(() => {
            if (loader) loader.classList.add('loaded');
          }, 300);
        }
      };

      img.onerror = () => {
        loadedCount++;
        if (loadedCount === FRAME_COUNT && loader) {
          loader.classList.add('loaded');
        }
      };
    }
  };

  // Back to top button smooth scroll
  const backToTopBtn = document.getElementById('back-to-top-btn');
  if (backToTopBtn) {
    backToTopBtn.addEventListener('click', () => {
      window.scrollTo({
        top: 0,
        behavior: 'smooth'
      });
    });
  }

  // Active Navbar Link Tracking & Sticky Blur Header
  const setupNavInteractions = () => {
    const navbarWrapper = document.querySelector('.navbar-wrapper');
    const navLinks = document.querySelectorAll('.nav-capsule .nav-link');
    const sections = ['hero', 'about', 'projects', 'services', 'testimonials', 'contact']
      .map(id => document.getElementById(id))
      .filter(Boolean);

    window.addEventListener('scroll', () => {
      const top = window.scrollY;

      // Blur background for navbar when scrolled
      if (navbarWrapper) {
        if (top > 50) {
          navbarWrapper.style.background = 'rgba(10, 9, 8, 0.75)';
          navbarWrapper.style.backdropFilter = 'blur(16px)';
          navbarWrapper.style.webkitBackdropFilter = 'blur(16px)';
          navbarWrapper.style.borderBottom = '1px solid rgba(255, 255, 255, 0.05)';
        } else {
          navbarWrapper.style.background = 'transparent';
          navbarWrapper.style.backdropFilter = 'none';
          navbarWrapper.style.webkitBackdropFilter = 'none';
          navbarWrapper.style.borderBottom = 'none';
        }
      }

      // Highlight active nav item
      let currentSectionId = '';
      sections.forEach(section => {
        const sectionTop = section.offsetTop - 120;
        const sectionHeight = section.offsetHeight;
        if (top >= sectionTop && top < sectionTop + sectionHeight) {
          currentSectionId = section.getAttribute('id');
        }
      });

      if (currentSectionId) {
        navLinks.forEach(link => {
          if (link.getAttribute('href') === `#${currentSectionId}`) {
            link.classList.add('active');
          } else {
            link.classList.remove('active');
          }
        });
      }
    }, { passive: true });
  };

  // Smooth click scroll for anchor links
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function(e) {
      const targetId = this.getAttribute('href');
      if (targetId === '#') return;
      const targetEl = document.querySelector(targetId);
      if (targetEl) {
        e.preventDefault();
        targetEl.scrollIntoView({
          behavior: 'smooth',
          block: 'start'
        });
      }
    });
  });

  // Event Listeners
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', () => {
    resizeCanvas();
    onScroll();
  }, { passive: true });

  // Initialize
  preloadFrames();
  onScroll();
  setupNavInteractions();
  requestAnimationFrame(animate);
})();

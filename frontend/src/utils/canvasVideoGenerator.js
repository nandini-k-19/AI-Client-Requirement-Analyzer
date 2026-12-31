/**
 * Real client-side HTML5 Canvas + MediaRecorder walkthrough video generator.
 * Renders a crisp 1280×720 animated demo video directly from the user's actual
 * DevBrief project brief & theme — zero fake files, zero external API keys needed.
 */

function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines = 3) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  let line = '';
  let drawn = 0;
  let currY = y;

  for (let i = 0; i < words.length; i += 1) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(testLine).width > maxWidth && line) {
      drawn += 1;
      ctx.fillText(drawn >= maxLines && i < words.length - 1 ? `${line}…` : line, x, currY);
      if (drawn >= maxLines) return currY + lineHeight;
      line = words[i];
      currY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line && drawn < maxLines) {
    ctx.fillText(line, x, currY);
    currY += lineHeight;
  }
  return currY;
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export function canRenderCanvasVideo() {
  if (typeof document === 'undefined' || typeof MediaRecorder === 'undefined') {
    return false;
  }
  const testCanvas = document.createElement('canvas');
  return typeof testCanvas.captureStream === 'function';
}

export async function generateWalkthroughVideo({ demo, brief, onProgress }) {
  if (!canRenderCanvasVideo()) {
    throw new Error(
      'Your browser does not support in-browser video recording (MediaRecorder). Try Chrome, Edge, or Firefox.'
    );
  }

  const W = 1280;
  const H = 720;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Read active theme variables safely with semi-green defaults
  const cs = getComputedStyle(document.documentElement);
  const forest = cs.getPropertyValue('--db-forest').trim() || '#285943';
  const primary = cs.getPropertyValue('--db-primary').trim() || '#789B82';
  const bgLight = cs.getPropertyValue('--db-bg').trim() || '#F6F5EF';
  const sageLight = cs.getPropertyValue('--db-sage-light').trim() || '#EEF2EB';

  const title = demo?.title || brief?.title || 'DevBrief Website';
  const tagline =
    demo?.tagline || brief?.overview || 'AI-planned responsive website built with DevBrief.';
  const navItems = (demo?.nav_items || brief?.website_pages || ['Home', 'Features', 'About', 'Contact']).slice(0, 5);
  const features = (
    demo?.accepted_features?.length
      ? demo.accepted_features
      : brief?.functional_requirements?.length
      ? brief.functional_requirements
      : ['Responsive Navigation', 'Modern Hero Section', 'Clear Call to Action']
  ).slice(0, 4);
  const objectives = (brief?.objectives || ['Clear user journey', 'Fast mobile performance']).slice(0, 3);
  const tech = (brief?.technical_requirements || ['HTML5', 'CSS3', 'JavaScript']).slice(0, 5);

  const scenes = [
    {
      label: 'Scene 1 of 4 · Branding & Homepage',
      draw: (t) => {
        const grad = ctx.createLinearGradient(0, 0, W, H);
        grad.addColorStop(0, '#1B3A2C');
        grad.addColorStop(0.55, forest);
        grad.addColorStop(1, primary);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, H);

        // Simulated top nav bar
        ctx.fillStyle = 'rgba(246, 245, 239, 0.96)';
        ctx.fillRect(0, 0, W, 68);
        ctx.fillStyle = forest;
        ctx.font = 'bold 22px Inter, Arial, sans-serif';
        ctx.fillText(title.slice(0, 28), 52, 42);

        ctx.font = '500 16px Inter, Arial, sans-serif';
        ctx.fillStyle = '#26332C';
        let nx = W - 64;
        for (let i = navItems.length - 1; i >= 0; i -= 1) {
          const item = String(navItems[i]).slice(0, 14);
          nx -= ctx.measureText(item).width;
          ctx.fillText(item, nx, 42);
          nx -= 32;
        }

        // Animated hero slide-in
        const offsetY = (1 - Math.min(1, t * 2.5)) * 28;
        ctx.globalAlpha = Math.min(1, t * 2.2);
        ctx.fillStyle = 'rgba(255,255,255,0.16)';
        drawRoundedRect(ctx, W / 2 - 140, 195 + offsetY, 280, 36, 18);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 14px Inter, Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('WEBSITE DEMO WALKTHROUGH', W / 2, 218 + offsetY);

        ctx.font = '800 54px Inter, Arial, sans-serif';
        ctx.fillText(title.slice(0, 32), W / 2, 315 + offsetY);

        ctx.font = '400 24px Inter, Arial, sans-serif';
        ctx.fillStyle = '#EEF2EB';
        wrapText(ctx, tagline, W / 2, 375 + offsetY, 860, 34, 2);

        // CTA button
        ctx.fillStyle = bgLight;
        drawRoundedRect(ctx, W / 2 - 125, 480 + offsetY, 250, 56, 14);
        ctx.fill();
        ctx.fillStyle = forest;
        ctx.font = '700 18px Inter, Arial, sans-serif';
        ctx.fillText(demo?.hero_cta || 'Explore Features', W / 2, 514 + offsetY);
        ctx.textAlign = 'left';
        ctx.globalAlpha = 1;
      },
    },
    {
      label: 'Scene 2 of 4 · Core Features',
      draw: (t) => {
        ctx.fillStyle = bgLight;
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = forest;
        ctx.font = '700 15px Inter, Arial, sans-serif';
        ctx.fillText('CORE FEATURES & FUNCTIONALITY', 64, 96);
        ctx.fillStyle = '#26332C';
        ctx.font = '800 40px Inter, Arial, sans-serif';
        ctx.fillText('Built from Confirmed Requirements', 64, 146);

        const cardW = 556;
        const cardH = 190;
        const positions = [
          [64, 195],
          [660, 195],
          [64, 415],
          [660, 415],
        ];
        features.forEach((feat, i) => {
          const appear = Math.max(0, Math.min(1, (t - i * 0.14) * 3));
          const [cx, cy] = positions[i];
          ctx.globalAlpha = appear;
          ctx.fillStyle = '#FFFFFF';
          drawRoundedRect(ctx, cx, cy + (1 - appear) * 18, cardW, cardH, 20);
          ctx.fill();
          ctx.strokeStyle = '#DFE6DD';
          ctx.lineWidth = 2;
          ctx.stroke();

          ctx.fillStyle = sageLight;
          drawRoundedRect(ctx, cx + 28, cy + 28 + (1 - appear) * 18, 44, 44, 12);
          ctx.fill();
          ctx.fillStyle = forest;
          ctx.font = '700 18px Inter, Arial, sans-serif';
          ctx.fillText(`0${i + 1}`, cx + 39, cy + 56 + (1 - appear) * 18);

          ctx.fillStyle = '#26332C';
          ctx.font = '700 22px Inter, Arial, sans-serif';
          wrapText(ctx, feat, cx + 28, cy + 112 + (1 - appear) * 18, cardW - 56, 30, 2);
          ctx.globalAlpha = 1;
        });
      },
    },
    {
      label: 'Scene 3 of 4 · Objectives & Stack',
      draw: (t) => {
        ctx.fillStyle = sageLight;
        ctx.fillRect(0, 0, W, H);

        ctx.fillStyle = '#FFFFFF';
        drawRoundedRect(ctx, 64, 90, 560, 520, 24);
        ctx.fill();
        ctx.fillStyle = forest;
        ctx.font = '700 15px Inter, Arial, sans-serif';
        ctx.fillText('KEY OBJECTIVES', 102, 150);
        ctx.fillStyle = '#26332C';
        ctx.font = '700 30px Inter, Arial, sans-serif';
        ctx.fillText('Project Goals', 102, 198);

        let oy = 262;
        objectives.forEach((obj, i) => {
          const appear = Math.max(0, Math.min(1, (t - i * 0.16) * 3));
          ctx.globalAlpha = appear;
          ctx.fillStyle = forest;
          ctx.beginPath();
          ctx.arc(114, oy - 7, 7, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#26332C';
          ctx.font = '500 21px Inter, Arial, sans-serif';
          oy = wrapText(ctx, obj, 138, oy, 445, 30, 3) + 22;
          ctx.globalAlpha = 1;
        });

        ctx.fillStyle = forest;
        drawRoundedRect(ctx, 656, 90, 560, 520, 24);
        ctx.fill();
        ctx.fillStyle = '#EEF2EB';
        ctx.font = '700 15px Inter, Arial, sans-serif';
        ctx.fillText('RECOMMENDED STACK & PAGES', 694, 150);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 30px Inter, Arial, sans-serif';
        ctx.fillText('Pages & Technology', 694, 198);

        let px = 694;
        let py = 265;
        ctx.font = '600 17px Inter, Arial, sans-serif';
        [...navItems, ...tech].slice(0, 9).forEach((pill) => {
          const label = String(pill).slice(0, 18);
          const pw = ctx.measureText(label).width + 34;
          if (px + pw > 1175) {
            px = 694;
            py += 54;
          }
          ctx.fillStyle = 'rgba(255,255,255,0.16)';
          drawRoundedRect(ctx, px, py, pw, 40, 20);
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.fillText(label, px + 17, py + 26);
          px += pw + 12;
        });
      },
    },
    {
      label: 'Scene 4 of 4 · Ready to Create',
      draw: (t) => {
        const grad = ctx.createLinearGradient(0, 0, W, H);
        grad.addColorStop(0, '#16201A');
        grad.addColorStop(1, forest);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, H);

        // Simulated Desktop + Mobile frames
        const lift = (1 - Math.min(1, t * 2.5)) * 22;
        ctx.fillStyle = '#FFFFFF';
        drawRoundedRect(ctx, 130, 130 + lift, 740, 440, 20);
        ctx.fill();
        ctx.fillStyle = forest;
        drawRoundedRect(ctx, 130, 130 + lift, 740, 44, 16);
        ctx.fill();
        ctx.fillStyle = '#EEF2EB';
        ctx.font = '700 16px Inter, Arial, sans-serif';
        ctx.fillText(`Desktop · ${title.slice(0, 28)}`, 156, 158 + lift);
        ctx.fillStyle = sageLight;
        drawRoundedRect(ctx, 162, 206 + lift, 676, 150, 14);
        ctx.fill();
        ctx.fillStyle = forest;
        ctx.font = '800 32px Inter, Arial, sans-serif';
        ctx.fillText(title.slice(0, 26), 192, 272 + lift);
        ctx.fillStyle = '#68766C';
        ctx.font = '400 17px Inter, Arial, sans-serif';
        wrapText(ctx, tagline, 192, 310 + lift, 600, 24, 2);

        // Phone preview
        ctx.fillStyle = '#FFFFFF';
        drawRoundedRect(ctx, 920, 170 + lift, 220, 400, 26);
        ctx.fill();
        ctx.fillStyle = forest;
        drawRoundedRect(ctx, 934, 194 + lift, 192, 120, 16);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 15px Inter, Arial, sans-serif';
        ctx.fillText('Mobile Ready', 980, 260 + lift);
        ctx.fillStyle = sageLight;
        drawRoundedRect(ctx, 934, 332 + lift, 192, 60, 12);
        ctx.fill();
        drawRoundedRect(ctx, 934, 406 + lift, 192, 60, 12);
        ctx.fill();
        drawRoundedRect(ctx, 934, 480 + lift, 192, 60, 12);
        ctx.fill();

        ctx.fillStyle = '#EEF2EB';
        ctx.font = '700 22px Inter, Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Ready to Download in ZIP, HTML, CSS, JS & PDF', W / 2, 638);
        ctx.textAlign = 'left';
      },
    },
  ];

  // Pick best supported MediaRecorder MIME type
  const candidates = [
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
    'video/mp4',
  ];
  const mimeType = candidates.find((c) => {
    try {
      return MediaRecorder.isTypeSupported(c);
    } catch {
      return false;
    }
  }) || '';

  const stream = canvas.captureStream(30);
  const recorder = mimeType
    ? new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 2_500_000 })
    : new MediaRecorder(stream);

  const chunks = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  const done = new Promise((resolve, reject) => {
    recorder.onstop = () => {
      const finalType = mimeType || 'video/webm';
      const ext = finalType.includes('mp4') ? 'mp4' : 'webm';
      const blob = new Blob(chunks, { type: finalType });
      resolve({ blob, mimeType: finalType, extension: ext, url: URL.createObjectURL(blob) });
    };
    recorder.onerror = (err) => reject(err?.error || new Error('Video recording failed.'));
  });

  recorder.start();

  const perSceneMs = 2400;
  const totalMs = scenes.length * perSceneMs;
  const startTs = performance.now();

  await new Promise((resolve) => {
    function step(now) {
      const elapsed = now - startTs;
      const pct = Math.min(1, elapsed / totalMs);
      const sceneIdx = Math.min(scenes.length - 1, Math.floor(elapsed / perSceneMs));
      const localT = Math.min(1, (elapsed - sceneIdx * perSceneMs) / perSceneMs);

      scenes[sceneIdx].draw(localT);

      // Subtle watermark + bottom progress bar
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.fillRect(0, H - 10, W, 10);
      ctx.fillStyle = '#A8BFA8';
      ctx.fillRect(0, H - 10, W * pct, 10);

      if (onProgress) {
        onProgress(Math.round(pct * 100), scenes[sceneIdx].label);
      }

      if (elapsed < totalMs) {
        requestAnimationFrame(step);
      } else {
        setTimeout(() => resolve(), 120);
      }
    }
    requestAnimationFrame(step);
  });

  recorder.stop();
  stream.getTracks().forEach((tr) => tr.stop());
  return done;
}

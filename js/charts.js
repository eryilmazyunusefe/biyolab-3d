/* BiyoLab 3D — Canvas 2D Bilimsel Grafikler (Harici kütüphane gerektirmez) */
window.BiyoCharts = (function () {
  function prepareCanvas(canvas) {
    if (!canvas) return null;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth || 320;
    const h = canvas.clientHeight || 180;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    return { ctx, w, h };
  }

  function drawGrid(ctx, padL, padT, plotW, plotH, maxVal, unit, title) {
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '600 11px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'left';
    if (title) ctx.fillText(title, padL, 14);

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 10px ui-monospace, monospace';
    ctx.textAlign = 'right';
    ctx.lineWidth = 1;

    const steps = 4;
    for (let i = 0; i <= steps; i++) {
      const val = (maxVal / steps) * i;
      const y = padT + plotH - (i / steps) * plotH;
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(padL + plotW, y);
      ctx.stroke();
      const txt = Number.isInteger(maxVal) && maxVal >= 4 ? Math.round(val) : val.toFixed(1);
      ctx.fillText(`${txt}${unit || ''}`, padL - 6, y + 3);
    }
  }

  function drawBarChart(canvas, opts) {
    const prep = prepareCanvas(canvas);
    if (!prep) return;
    const { ctx, w, h } = prep;
    const items = opts.items || [];
    const maxVal = opts.maxVal || Math.max(10, ...items.map((d) => d.value)) * 1.15;
    const padL = 44;
    const padR = 14;
    const padT = 26;
    const padB = 38;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;

    drawGrid(ctx, padL, padT, plotW, plotH, maxVal, opts.unit || '', opts.title || '');

    const slotW = plotW / Math.max(1, items.length);
    const barW = Math.min(44, slotW * 0.56);

    items.forEach((item, i) => {
      const cx = padL + slotW * (i + 0.5);
      const valH = Math.max(0, Math.min(1, item.value / maxVal)) * plotH;
      const x = cx - barW / 2;
      const y = padT + plotH - valH;

      const grad = ctx.createLinearGradient(x, y, x, padT + plotH);
      grad.addColorStop(0, item.color || '#38bdf8');
      grad.addColorStop(1, 'rgba(30, 41, 59, 0.35)');
      ctx.fillStyle = grad;
      roundTopRect(ctx, x, y, barW, valH, 5);
      ctx.fill();

      if (item.highlight) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        roundTopRect(ctx, x, y, barW, valH, 5);
        ctx.stroke();
      }

      // Değer etiketi
      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 10px ui-monospace, monospace';
      ctx.textAlign = 'center';
      const valTxt = typeof item.display === 'string' ? item.display : `${item.value}${opts.unit || ''}`;
      ctx.fillText(valTxt, cx, Math.max(padT + 9, y - 5));

      // X etiketi
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '500 10px system-ui, -apple-system, sans-serif';
      ctx.fillText(item.label, cx, padT + plotH + 14);
    });
  }

  function drawEnzymeCurve(canvas, currentTempC, activityFn) {
    const prep = prepareCanvas(canvas);
    if (!prep) return;
    const { ctx, w, h } = prep;
    const padL = 42;
    const padR = 16;
    const padT = 26;
    const padB = 30;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;

    drawGrid(ctx, padL, padT, plotW, plotH, 100, '%', 'Sıcaklık — Katalaz Aktivite Eğrisi');

    // Alan dolgusu
    ctx.beginPath();
    ctx.moveTo(padL, padT + plotH);
    for (let t = 0; t <= 95; t += 1) {
      const x = padL + (t / 95) * plotW;
      const y = padT + plotH - (activityFn(t) / 100) * plotH;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(padL + plotW, padT + plotH);
    ctx.closePath();
    const fillGrad = ctx.createLinearGradient(0, padT, 0, padT + plotH);
    fillGrad.addColorStop(0, 'rgba(56, 189, 248, 0.38)');
    fillGrad.addColorStop(1, 'rgba(56, 189, 248, 0.02)');
    ctx.fillStyle = fillGrad;
    ctx.fill();

    // Eğri çizgisi
    ctx.beginPath();
    for (let t = 0; t <= 95; t += 1) {
      const x = padL + (t / 95) * plotW;
      const y = padT + plotH - (activityFn(t) / 100) * plotH;
      if (t === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Optimum 37°C işareti
    const optX = padL + (37 / 95) * plotW;
    ctx.setLineDash([4, 3]);
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.7)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(optX, padT);
    ctx.lineTo(optX, padT + plotH);
    ctx.stroke();
    ctx.setLineDash([]);
    if (Math.abs(currentTempC - 37) > 8) {
      ctx.fillStyle = '#34d399';
      ctx.font = '600 9px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('Opt 37°C', optX, padT - 4);
    }

    // X ekseni sıcaklık değerleri
    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 10px ui-monospace, monospace';
    [0, 20, 40, 60, 80, 95].forEach((t) => {
      const x = padL + (t / 95) * plotW;
      ctx.fillText(`${t}°`, x, padT + plotH + 15);
    });

    // Kullanıcının seçtiği sıcaklık noktası
    const curAct = activityFn(currentTempC);
    const cx = padL + (currentTempC / 95) * plotW;
    const cy = padT + plotH - (curAct / 100) * plotH;

    ctx.beginPath();
    ctx.arc(cx, cy, 8, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(251, 191, 36, 0.28)';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = '#fbbf24';
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#fde68a';
    ctx.font = '700 10px ui-monospace, monospace';
    ctx.textAlign = currentTempC > 70 ? 'right' : 'left';
    ctx.fillText(`${currentTempC}°C: %${curAct}`, currentTempC > 70 ? cx - 9 : cx + 9, Math.max(padT + 10, cy - 6));
  }

  function drawLineSeries(canvas, opts) {
    const prep = prepareCanvas(canvas);
    if (!prep) return;
    const { ctx, w, h } = prep;
    const padL = 44;
    const padR = 14;
    const padT = 26;
    const padB = 30;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;
    const maxY = opts.maxY || 100;
    const maxX = opts.maxX || 24;

    drawGrid(ctx, padL, padT, plotW, plotH, maxY, opts.unit || '', opts.title || '');

    (opts.series || []).forEach((ser) => {
      ctx.beginPath();
      ser.points.forEach((pt, idx) => {
        const x = padL + (pt.x / maxX) * plotW;
        const y = padT + plotH - (pt.y / maxY) * plotH;
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.strokeStyle = ser.color || '#38bdf8';
      ctx.lineWidth = 2.4;
      ctx.stroke();

      if (ser.marker) {
        const mx = padL + (ser.marker.x / maxX) * plotW;
        const my = padT + plotH - (ser.marker.y / maxY) * plotH;
        ctx.beginPath();
        ctx.arc(mx, my, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = ser.color || '#38bdf8';
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
    });

    // X ekseni etiketleri
    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 10px ui-monospace, monospace';
    ctx.textAlign = 'center';
    const xTicks = opts.xTicks || [0, Math.round(maxX / 2), maxX];
    xTicks.forEach((xt) => {
      const x = padL + (xt / maxX) * plotW;
      ctx.fillText(`${xt}${opts.xUnit || ''}`, x, padT + plotH + 16);
    });
  }

  function roundTopRect(ctx, x, y, w, h, r) {
    if (h < 1) return;
    const rad = Math.min(r, w / 2, h);
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    ctx.lineTo(x, y + rad);
    ctx.arcTo(x, y, x + rad, y, rad);
    ctx.lineTo(x + w - rad, y);
    ctx.arcTo(x + w, y, x + w, y + rad, rad);
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
  }

  return {
    drawBarChart,
    drawEnzymeCurve,
    drawLineSeries
  };
})();

/**
 * BRUMINA: TauSpread — Summarized, Interactive Research & About Content
 * Reflects the BRUMINA poster (Full-Spectrum N = 557 + Preclinical N = 317),
 * interactive 6-step Hybrid PINN pipeline, count-up stat cards, flip-to-reveal limitations,
 * and team / Cairo University credits.
 */

export const PIPELINE_STEPS = [
  {
    num: '01',
    title: 'Input Data',
    tag: 'ADNI Tau-PET',
    highlight: false,
    summary: 'Longitudinal 18F-AV-1451 Tau-PET scans, Amyloid-β status (Centiloids), structural MRI gray-matter volumes, and follow-up interval Δt across 82 Desikan-Killiany brain regions.',
    pill: 'N = 557 Full-Spectrum · N = 317 Preclinical',
  },
  {
    num: '02',
    title: 'Data Preparation',
    tag: 'Leakage-Free CV',
    highlight: false,
    summary: 'Strict subject-level 5-fold cross-validation repeated 10× (50 splits) with training-fold-only harmonization (PVC + MMD) so zero test information leaks.',
    pill: '80% Train / 20% Test · 82 ROIs (68 Cort + 14 Sub)',
  },
  {
    num: '03',
    title: 'Trajectory MLP',
    tag: 'Amortized Neural Net',
    highlight: false,
    summary: 'A 3-layer tanh MLP predicts continuous regional tau trajectories directly in logit space, guaranteeing exact baseline initialization and strict [0, 1] bounds.',
    pill: 'ĉ(t) = σ(logit(c₀) + t · gθ(c₀, t, Aβ, x))',
  },
  {
    num: '04',
    title: 'Fisher-KPP Physics',
    tag: 'Key Science',
    highlight: true,
    summary: 'Couples connectome-guided axonal diffusion (−βLc) with amyloid-stratified logistic growth (α(Aβ)·c(1−c)) plus a bounded neural residual (rφ) checked via autodiff.',
    pill: 'dc/dt = −βLc + α(Aβ)⊙c⊙(1−c) + rφ',
  },
  {
    num: '05',
    title: 'Composite Objective',
    tag: 'Empirical Bayes',
    highlight: true,
    summary: 'Jointly minimizes data-fit negative log-likelihood, physics collocation residual, residual shrinkage, and empirical-Bayes priors learned on each training fold.',
    pill: 'ℒ = ℒ_data + λ_physℒ_phys + λ_resℒ_res + λ_priorℒ_prior',
  },
  {
    num: '06',
    title: 'Forecast & UQ',
    tag: 'Bootstrap Ensemble',
    highlight: false,
    summary: 'A bootstrapped deep ensemble blended with mechanistic Fisher-KPP ODEs outputs regional tau forecasts, Braak progression risk, and calibrated 95% intervals.',
    pill: 'Fast-Progressor AUC 0.8173 · 94.57% Coverage',
  },
];

export const KEY_FINDINGS = [
  {
    value: 0.8173,
    decimals: 4,
    prefix: '',
    suffix: '',
    label: 'Fast-Progressor AUC',
    sub: 'Multimodal Hybrid PINN M1 (N = 557)',
    accent: 'orange',
  },
  {
    value: 25.56,
    decimals: 2,
    prefix: '+',
    suffix: '%',
    label: 'Braak Composite Skill',
    sub: 'Gain vs. no-change persistence',
    accent: 'teal',
  },
  {
    value: 0.09944,
    decimals: 5,
    prefix: '',
    suffix: '',
    label: '82-ROI RMSE',
    sub: 'PINN M1 + Fisher-KPP ODE Blend',
    accent: 'lavender',
  },
  {
    value: 94.57,
    decimals: 2,
    prefix: '',
    suffix: '%',
    label: '95% Interval Coverage',
    sub: 'Calibrated out-of-fold uncertainty',
    accent: 'amber',
  },
];

export const LIMITATIONS = [
  'ADNI-only retrospective evaluation — independent external clinical validation is still required.',
  'Preclinical 1–8 yr tau changes are subtle and close to the ~0.06 SUVR test-retest PET noise floor (+0.98% preclinical skill vs. persistence).',
  'Uses a normative group structural connectome rather than patient-specific diffusion MRI wiring.',
  'Lower 95% interval coverage in advanced Dementia Aβ+ (87.16%) and MCI Aβ+ (91.02%) strata.',
  'Research prototype only — not clinically validated for diagnosis or medical prognosis.',
];

export const TEAM_CREDITS = {
  project: 'BRUMINA: TauSpread',
  department: 'Systems and Biomedical Engineering',
  university: 'Cairo University, Faculty of Engineering',
  supervisor: 'Dr. Ahmed Abd El Samea',
  authors: [
    'Dana Hamad',
    'David Bahaa',
    'Youssef Hesham',
    'Menna Ashraf',
    'Youssef Taha',
    'Abdullah Hany',
  ],
};

/**
 * Render the interactive Research overlay body into `container`.
 * @param {HTMLElement} container
 */
export function mountResearchView(container) {
  let activeStep = 3; // Highlight Step 04 (Fisher-KPP Physics) by default!
  let flipped = false;

  container.innerHTML = `
    <div class="research-scroll">
      <div class="research-hero">
        <div class="poster-badge-row">
          <span class="poster-pill">BRUMINA RESEARCH</span>
          <span class="poster-pill orange">30-SEC SUMMARY</span>
        </div>
        <h2>Spatiotemporal Modeling of Alzheimer’s Tau Pathology</h2>
        <p class="research-lead">
          Combining <strong>Network Fisher-KPP</strong> connectome physics, <strong>Spherical Harmonics</strong> baselines, and a <strong>Hybrid PINN</strong> to forecast regional tau spread across 82 brain regions.
        </p>
      </div>

      <!-- SECTION 1: INTERACTIVE 6-STEP PIPELINE -->
      <section class="poster-card">
        <div class="poster-section-head">
          <span class="section-num">1</span>
          <span>Interactive Hybrid PINN Pipeline</span>
          <span class="head-hint">Tap any node</span>
        </div>

        <div class="pipeline-track" role="tablist" aria-label="Hybrid PINN Pipeline Steps">
          ${PIPELINE_STEPS.map((s, idx) => `
            <button
              class="pipe-node ${s.highlight ? 'is-key' : ''} ${idx === activeStep ? 'active' : ''}"
              data-step="${idx}"
              role="tab"
              aria-selected="${idx === activeStep}"
            >
              <span class="pipe-num">${s.num}</span>
              <span class="pipe-title">${s.title}</span>
              <span class="pipe-tag">${s.tag}</span>
            </button>
            ${idx < PIPELINE_STEPS.length - 1 ? '<span class="pipe-arrow" aria-hidden="true"><span class="pipe-dot"></span></span>' : ''}
          `).join('')}
        </div>

        <div class="pipe-detail" id="pipe-detail-box" aria-live="polite"></div>
      </section>

      <!-- SECTION 2: ANIMATED KEY FINDINGS -->
      <section class="poster-card">
        <div class="poster-section-head">
          <span class="section-num">2</span>
          <span>Key Findings · Full-Spectrum Cohort (N = 557)</span>
        </div>

        <div class="stats-grid">
          ${KEY_FINDINGS.map((f, idx) => `
            <div class="stat-card accent-${f.accent}">
              <div class="stat-val" data-count-idx="${idx}">${f.prefix}${f.value.toFixed(f.decimals)}${f.suffix}</div>
              <div class="stat-label">${f.label}</div>
              <div class="stat-sub">${f.sub}</div>
            </div>
          `).join('')}
        </div>

        <div class="mini-findings-row">
          <div class="mini-pill">
            <span class="mini-num">+0.98%</span>
            <span>Preclinical PINN (N = 317)</span>
          </div>
          <div class="mini-pill orange">
            <span class="mini-num">+8.44%</span>
            <span>Long-Term 5y+ Clinical Blend</span>
          </div>
          <div class="mini-pill teal">
            <span class="mini-num">2.6–6.8×</span>
            <span>Aβ+ vs Aβ− Fitted Growth Rate</span>
          </div>
        </div>
      </section>

      <!-- SECTION 3: TAP-TO-FLIP HONEST LIMITATIONS CARD -->
      <section class="poster-card">
        <div class="poster-section-head">
          <span class="section-num">3</span>
          <span>Scientific Honesty &amp; Model Takeaway</span>
        </div>

        <div class="flip-card" id="limitations-flip" tabindex="0" role="button" aria-pressed="false">
          <div class="flip-inner">
            <div class="flip-face flip-front">
              <div class="flip-badge">TAP TO FLIP ↻</div>
              <h3>Why Connectome Physics + AI?</h3>
              <p>
                Pure Spherical Harmonics misses deep subcortical hubs (hippocampus, amygdala). Pure 2-parameter ODEs struggle with PET scanner noise in preclinical scans. Blending <strong>Fisher-KPP physics</strong> with a <strong>multimodal Hybrid PINN</strong> delivers strong full-spectrum risk stratification (AUC 0.8173) and calibrated uncertainty.
              </p>
              <span class="flip-cta">Tap card to inspect Study Limitations →</span>
            </div>
            <div class="flip-face flip-back">
              <div class="flip-badge orange">LIMITATIONS · TAP TO RETURN ↻</div>
              <h3>Honest Caveats &amp; Next Steps</h3>
              <ul class="lim-list">
                ${LIMITATIONS.map((l) => `<li>${l}</li>`).join('')}
              </ul>
            </div>
          </div>
        </div>
      </section>
    </div>
  `;

  const detailBox = container.querySelector('#pipe-detail-box');
  const stepBtns = Array.from(container.querySelectorAll('.pipe-node'));

  const renderStepDetail = (idx) => {
    activeStep = idx;
    const s = PIPELINE_STEPS[idx];
    stepBtns.forEach((b, i) => {
      b.classList.toggle('active', i === idx);
      b.setAttribute('aria-selected', String(i === idx));
    });
    if (detailBox) {
      detailBox.classList.remove('pop');
      void /** @type {HTMLElement} */ (detailBox).offsetWidth;
      detailBox.classList.add('pop');
      detailBox.innerHTML = `
        <div class="pipe-detail-top">
          <span class="pipe-detail-num">${s.num}</span>
          <strong>${s.title}</strong>
          <span class="pipe-detail-chip ${s.highlight ? 'orange' : ''}">${s.pill}</span>
        </div>
        <p>${s.summary}</p>
      `;
    }
  };

  stepBtns.forEach((btn, idx) => {
    btn.addEventListener('click', () => renderStepDetail(idx));
  });
  renderStepDetail(activeStep);

  // Flip card interaction
  const flipEl = container.querySelector('#limitations-flip');
  const toggleFlip = () => {
    flipped = !flipped;
    flipEl?.classList.toggle('is-flipped', flipped);
    flipEl?.setAttribute('aria-pressed', String(flipped));
  };
  flipEl?.addEventListener('click', toggleFlip);
  flipEl?.addEventListener('keydown', (e) => {
    if (/** @type {KeyboardEvent} */ (e).key === 'Enter' || /** @type {KeyboardEvent} */ (e).key === ' ') {
      e.preventDefault();
      toggleFlip();
    }
  });

  // Return count-up animator so ui.js triggers it when opening the Research tab!
  return function animateStats() {
    const els = container.querySelectorAll('[data-count-idx]');
    const start = performance.now();
    const duration = 720;
    const frame = (now) => {
      const p = Math.min(1, (now - start) / duration);
      const ease = 1 - Math.pow(1 - p, 3);
      els.forEach((el) => {
        const idx = Number(el.getAttribute('data-count-idx'));
        const f = KEY_FINDINGS[idx];
        el.textContent = `${f.prefix}${(f.value * ease).toFixed(f.decimals)}${f.suffix}`;
      });
      if (p < 1) requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  };
}

/**
 * Render the About & Credits view into `container`
 * @param {HTMLElement} container
 */
export function mountAboutView(container) {
  container.innerHTML = `
    <div class="about-scroll">
      <div class="about-hero">
        <img src="./public/mascot/dumbbell.png" alt="BRUMINA Mascot" class="about-mascot" />
        <div>
          <span class="poster-pill orange">CAIRO UNIVERSITY</span>
          <h2>${TEAM_CREDITS.project}</h2>
          <p class="about-dept">${TEAM_CREDITS.department}<br>${TEAM_CREDITS.university}</p>
        </div>
      </div>

      <section class="poster-card">
        <div class="poster-section-head">
          <span class="section-num">★</span>
          <span>Research Team &amp; Supervision</span>
        </div>
        <div class="supervisor-row">
          <span class="sup-label">Supervised by</span>
          <strong>${TEAM_CREDITS.supervisor}</strong>
        </div>
        <div class="authors-grid">
          ${TEAM_CREDITS.authors.map((a) => `<div class="author-chip">${a}</div>`).join('')}
        </div>
      </section>

      <section class="poster-card disclaimer-card">
        <div class="poster-section-head">
          <span class="section-num">!</span>
          <span>Scientific &amp; Data Transparency</span>
        </div>
        <ul class="lim-list">
          <li><strong>Synthetic Connectome:</strong> Uses a procedurally generated 82-region Desikan-Killiany brain graph for interactive visualization. Zero ADNI or HCP patient data is embedded or redistributed.</li>
          <li><strong>Accelerated Timescale:</strong> Real preclinical tau growth unfolds over decades; the live demo accelerates simulated years so reaction-diffusion dynamics are visible in seconds.</li>
          <li><strong>Creative Game Layer:</strong> While spread follows the paper’s Network Fisher-KPP equation, the <em>Defend</em> gadgets (Nano-Cleaners, Synapse Firewalls, Resonance Pulses) are fictional game mechanics.</li>
          <li><strong>Not a Medical Tool:</strong> Educational and research demonstration only — not intended for diagnosis, clinical prediction, or medical advice.</li>
        </ul>
      </section>
    </div>
  `;
}

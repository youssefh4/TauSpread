# BRUMINA: TauSpread

Interactive **3D Playable Brain Adventure** and **Connectome Science Sandbox** inspired by Cairo University's **BRUMINA** research project (*Spatiotemporal Predictive Modeling of Alzheimer's Tau Pathology via Network Fisher-KPP, Spherical Harmonics, and PINNs*).

## Features
- **Dive Inside a Sculpted 3D Brain (Play Mode):**
  - Hit **Dive Into Your Mind** and the camera zooms straight inside a sculpted, folded 3D human brain (gyri/sulci cortical vault, cerebellum, brainstem, luminous 3D axon highway tubes, and floating neurotransmitter spores).
  - Fly **BRUMINA** in 3rd-person over-the-shoulder 3D flight across the 82-region connectome using the **mobile touch joystick** or **`WASD` / Arrow keys** (plus tap any Memory chip or hub to **Rocket-Dash** straight there).
  - **Dash-Smash** spiky crimson 3D **Tau Tangles**, scoop golden **Neuro-Orbs** along axon bridges, build **Combo Chains**, ignite **Golden Overdrive Fever**, unleash **Resonance Pulse ⚡**, **Autonomous 3D Microglia Swarms 🛸**, and **Hub Shields 🛡️**, face mid-chapter **Story Dilemmas**, and experience live **Lobe Sensory FX**.
  - **5 Personal Memory Chapters** (starting with *Chapter 1: Salma · 2nd Secondary*, *Chapter 2: Close Friends*, *Chapter 3: Family & Home*, *Chapter 4: Cairo Univ. Nights*, *Chapter 5: The Quiet Storm*) + **Endless Mind** arcade survival + **Upgrade Lab** + **Memory Album** + **Judge / Demo Unlock All**.
  - Edit your personal chapter titles & memories anytime in `src/memories.js`.
- **Live 3D Connectome Sandbox (Explore Mode):** 82 Desikan-Killiany regions (68 cortical + 14 subcortical) running an RK4 **Network Fisher-KPP** solver, with `Aβ−`/`Aβ+` presets, 4 SuStaIn subtypes, a **Network vs. Spherical Harmonics (cortical-only)** toggle, tap-to-seed interaction, and a live trajectory chart.
- **Interactive Research Overview:** 6-step clickable Hybrid PINN pipeline, animated count-up full-spectrum findings (`N = 557`), and a tap-to-flip Limitations card.
- **Procedural Web Audio:** Zero external audio files — synthesized chimes, smashes, shockwaves, ambient pad, and a 1-tap `🔊/🔇` mute toggle.

## Run Locally
Zero build step required — serve the folder with any static server:
```bash
python -m http.server 8765
```
Then open `http://localhost:8765`.

## Run Unit & Balance Tests
```bash
node --test tests/*.test.js
```

## Deploy (Vercel or GitHub Pages)
- **Vercel:** Drag-and-drop this folder in Vercel (or run `vercel`) — `vercel.json` is preconfigured for static hosting.
- **GitHub Pages:** Push this folder to a GitHub repository and enable **Settings → Pages → Deploy from branch (`main` / root)**.

## Team & Disclaimer
- **Team:** Dana Hamad, David Bahaa, Youssef Hesham, Menna Ashraf, Youssef Taha, Abdullah Hany
- **Supervisor:** Dr. Ahmed Abd El Samea — Systems and Biomedical Engineering, Cairo University
- **Disclaimer:** Uses a **synthetic 82-ROI connectome** (zero ADNI or HCP patient data embedded) and an accelerated visual timescale. Educational & research demonstration only — not a clinical or diagnostic tool.

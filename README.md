# Jogi Gana Sai Surya · 3D portfolio

[Visit my portfolio](https://jogi-gana-sai-surya.vercel.app/) · [Explore my projects](https://jogi-gana-sai-surya.vercel.app/#projects) · [View my certificates](https://jogi-gana-sai-surya.vercel.app/#certificates)

I’m a computer science student in Hyderabad working on AI, data science and full-stack applications. I built this portfolio around a retro computer you can rotate, spin and interact with.

## Explore the site

My name turns into a pixel heart that appears on the computer screen. After the camera pulls back, the computer stays in view for one second before the homepage fades in. You can skip the intro with Escape. The site also respects reduced-motion preferences and supports light and dark themes.

Drag the computer or use the arrow keys to rotate it. Click it or press Enter to change the display. Press Home to restore its original angle.

Scroll down to the bottom of a section or back up to its top. The page pauses for 0.5 seconds, then slides to the adjacent section over 1.45 seconds. Header links use the same timing, with one pause even when you skip several sections. Change direction or press Escape to interrupt the transition. Reduced motion turns off both the pause and the slide.

## Selected work

| Project | What you can try |
| --- | --- |
| [DataSteps](https://datasteps-learn.vercel.app/) | Run Python and see how each step changes the data. Explore queries in the SQL lab. |
| CareerLens AI | Compare a sample résumé with two job descriptions and see which skills match. |
| [Smart Campus](https://github.com/Gana9989/smart-campus-issues) | Follow a Wi-Fi issue from a student report to a staff resolution. |
| Smart Parking | Follow an arriving vehicle as a parking space is assigned, occupied and released. |

## Run locally

I built the site with Node.js 26 and npm. The repository includes a lockfile.

```sh
npm ci
npm run dev
```

To build and preview the static site, run the following commands.

```sh
npm run build
npm run preview
```

On Windows, double-click **Start Portfolio.cmd** to install missing dependencies and open a local preview. The production build goes into `dist/` and can be served by any static host. Vercel uses the settings in `vercel.json`.

## Automatic deployments

Vercel builds each push to `main`, including merged pull requests. A successful production build updates [jogi-gana-sai-surya.vercel.app](https://jogi-gana-sai-surya.vercel.app/). Push a feature branch to preview changes before merging.

## How it works

- **Three.js** renders the computer, keyboard and mouse. The model and camera are in `src/model.js` and `src/scene.js`. A still image replaces the 3D scene when WebGL 2 is unavailable.
- **GSAP and ScrollTrigger** animate the opening sequence and section entrances. The timing is in `src/intro.js`, and `src/heart.js` defines the shared pixel pattern.
- **Lenis** handles smooth scrolling. Navigation lives in `src/main.js`, the pause and slide timing in `src/section-hold.js`, and the section animations in `src/layers.js`. Lenis and ScrollTrigger share the GSAP ticker.
- **Vite** bundles the site. The project walkthroughs and certificate gallery are in `src/projects.js` and `src/gallery.js`.

## Credits

The scene uses [Studio Small 08](https://polyhaven.com/a/studio_small_08) and [Metal Plate](https://polyhaven.com/a/metal_plate) from Poly Haven. Design references include [AW Portfolio](https://www.awwwards.com/sites/aw-portfolio) and [HelloHello](https://www.unsection.com/section/hellohello-design-work-portfolio-section). Third-party notices are in [public/licenses](public/licenses/).

[LinkedIn](https://www.linkedin.com/in/jogi-gana-sai-surya-b6bb36315/) · [GitHub](https://github.com/Gana9989)

<div align="center">

<a href="#kalapa-coconut-kaya">
  <img src="https://readme-typing-svg.demolab.com?font=Cormorant+Garamond&weight=500&size=38&duration=2800&pause=900&color=51372B&center=true&vCenter=true&width=720&height=75&lines=KALAPA+%E2%80%94+COCONUT+KAYA;A+slow-made+taste+of+home;Crafted+with+care%2C+shared+with+love" alt="KALAPA — Coconut Kaya">
</a>

<h3>✦ A little heritage. A lot of heart. ✦</h3>
<p><b>Made by Kamlesh Singh Kotwal</b></p>

<p>
  <img src="https://img.shields.io/badge/Experience-Interactive-51372B?style=for-the-badge&labelColor=DED5C4" alt="Interactive experience">
  <img src="https://img.shields.io/badge/3D-Three.js-8A5534?style=for-the-badge&labelColor=F3EEE6" alt="Three.js 3D">
  <img src="https://img.shields.io/badge/Responsive-Desktop%20%2B%20Mobile-86BC52?style=for-the-badge&labelColor=F3EEE6" alt="Responsive design">
</p>

<p><i>Scroll slowly. Discover every jar.</i></p>

</div>

---

## The experience

KALAPA is a full-screen, scroll-driven showcase for a fictional small-batch coconut kaya. The page unfolds like a story: from a floating coconut to a finished jar, around the ingredients, through six flavours, and finally to the table.

### ✨ Made to feel special

- **A cinematic opening** — scroll to scrub through the coconut-and-kaya film.
- **A jar with dimension** — Three.js and GLB models create a rotating, flavour-changing 3D carousel.
- **Little details that move** — pixel-dissolve transitions, a dotted orbit, floating coconut pieces, soft glows, and expressive type.
- **Six jars, six moods** — Classic, Pandan, Gula Melaka, Coffee, Salted, and Ube.
- **A story worth sharing** — a final film and a few words about the recipe.
- **Designed to adapt** — desktop, tablet, phone, and reduced-motion preferences.
- **No scroll traps** — use the wheel, touch gestures, keyboard, menu, or flavour arrows.

<div align="center">

| 🥥 **Slow-made** | 🫙 **Six flavours** | ✦ **A little 3D** |
|:---:|:---:|:---:|
| Stirred for four slow hours | Find your favourite jar | Built with Three.js |

</div>

## Take it for a spin

1. Open `index.html` through a local web server (ES modules and the import map need HTTP).
2. Scroll or swipe to move through the story.
3. Use **↑ / ↓**, **Page Up / Page Down**, or **Space** to step between scenes.
4. In the flavour carousel, tap the arrows to browse and **Add to basket** to try the interaction.
5. Open **Menu** to jump to a scene.

### Run locally

With Python installed:

```bash
python -m http.server 8000
```

Then visit [http://localhost:8000](http://localhost:8000).

> The page loads its photography, film, fonts, Three.js, and jar models from external URLs configured in `script.js`. An internet connection is needed for those assets. Hero scrubbing uses native browser video seeking, so exact frame smoothness can vary by browser and device. If a 3D model or video cannot load, the page keeps its navigation usable and shows the available visual fallback.

## Built with

<div align="center">
  <img src="https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white" alt="HTML5">
  <img src="https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white" alt="CSS3">
  <img src="https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=222222" alt="JavaScript">
  <img src="https://img.shields.io/badge/Three.js-000000?style=for-the-badge&logo=threedotjs&logoColor=white" alt="Three.js">
</div>

## Project files

| File | Purpose |
| --- | --- |
| [`index.html`](./index.html) | Page structure, accessible controls, and the Three.js import map |
| [`styles.css`](./styles.css) | Responsive layout, visual styling, and motion |
| [`script.js`](./script.js) | Scene navigation, media, transitions, and 3D jar rendering |

## A note about motion on GitHub

This README uses an animated title and badge-style icons to bring the project to life. GitHub sanitizes custom scripts and page styles in README files, so the interactive 3D carousel and scene transitions run in the **web page**, not inside GitHub's README preview. Open the project locally to experience the motion.

<div align="center">

**A slower stir. A softer morning. A jar worth passing around.**

Made with care by **Kamlesh Singh Kotwal** · KALAPA Coconut Kaya

</div>

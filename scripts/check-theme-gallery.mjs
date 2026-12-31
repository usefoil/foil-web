import { JSDOM } from "jsdom";

const finishes = [
  ["ink", "Ink"],
  ["brushed", "Brushed Aluminum"],
  ["folded", "Folded Foil"],
  ["chrome", "Black Chrome"]
];

export const appearanceAssets = [...finishes.map(([id]) => id), "menu"].flatMap((name) =>
  ["light", "dark"].map((mode) => `assets/appearance/${name}-${mode}.png`)
);

// Run against the initial HTML, before scripts can insert or change a preview.
export function checkThemeGallery(html, assert) {
  const page = JSDOM.fragment(html);
  const galleries = page.querySelectorAll("#themes");
  assert(galleries.length === 1, "home page must include one static theme gallery");
  const gallery = galleries[0];
  if (!gallery) return;

  const examples = gallery.querySelectorAll("figure");
  assert(examples.length === finishes.length, "show exactly four theme examples");
  assert(gallery.textContent.includes("System"), "mention the System setting alongside the four finishes");
  const controls = [
    "a", "button", "input", "select", "textarea", "summary", "[tabindex]",
    "[contenteditable]", "[onclick]", "[role=button]", "[role=switch]",
    "[role=radio]", "[role=option]", "[role=tab]", "[role=checkbox]"
  ].join(", ");
  assert(!gallery.matches(controls) && !gallery.querySelector(controls), "theme examples must be non-interactive");

  const hidden = "[hidden], [aria-hidden=true]";
  finishes.forEach(([id, name], index) => {
    const figure = examples[index];
    const caption = figure?.querySelector("figcaption");
    assert(caption?.textContent.trim() === name && !caption.closest(hidden), `missing or misplaced ${name} caption`);
    checkPair(figure?.querySelector("picture"), id);
  });
  const diagram = page.querySelector(".hero picture.signal");
  assert(page.querySelectorAll(".signal").length === 1 && !page.querySelector('img[src*="/dictation.svg"]'),
    "show only the animated iPhone and Mac diagram");
  const image = diagram?.querySelector("img");
  const still = diagram?.querySelector('source[media="all"]');
  assert(image?.alt.trim() && image.getAttribute("src")?.split("?")[0] === "/assets/iphone/foil-signals.svg",
    "describe the animated iPhone and Mac exchange in the hero");
  assert(still?.getAttribute("srcset")?.split("?")[0] === "/assets/iphone/foil-signals-still.svg",
    "provide the still diagram for reduced motion and script-free browsing");
  assert(page.querySelector('.hero button.motion[aria-label]'), "provide a pause button for the diagram");

  const sections = [...page.querySelectorAll("main > section")];
  const phone = sections.findIndex((section) => section.id === "iphone");
  const agents = sections.findIndex((section) => section.id === "features");
  assert(phone >= 0 && phone < agents && agents < sections.indexOf(gallery),
    "show iPhone dictation and Agent Access before theme customization");
  checkPair(page.querySelector("#iphone .dictation-example picture"), "ink");
  checkPair(page.querySelector(".mac picture"), "menu");

  function checkPair(picture, id) {
    const light = picture?.querySelector("img");
    const dark = picture?.querySelector('source[media="(prefers-color-scheme: dark)"]');
    assert(light?.getAttribute("src") === `assets/appearance/${id}-light.png`, `missing ${id} light capture`);
    assert(dark?.getAttribute("srcset") === `assets/appearance/${id}-dark.png`, `missing ${id} dark capture`);
    assert(light?.alt.trim() && !light.closest(hidden), `${id} example needs a visible image and text alternative`);
  }
}

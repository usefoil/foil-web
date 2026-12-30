import { JSDOM } from "jsdom";

// Run against the initial HTML, before scripts can insert or change a preview.
export function checkThemeGallery(html, assert) {
  const page = JSDOM.fragment(html);
  const galleries = page.querySelectorAll("#themes");
  assert(galleries.length === 1, "home page must include one static theme gallery");
  const gallery = galleries[0];
  if (!gallery) return;

  const names = ["Ink", "Brushed Aluminum", "Folded Foil", "Black Chrome"];
  const examples = gallery.querySelectorAll("figure");
  assert(examples.length === names.length, "show exactly four theme examples");
  const controls = [
    "a", "button", "input", "select", "textarea", "summary", "[tabindex]",
    "[contenteditable]", "[onclick]", "[role=button]", "[role=switch]",
    "[role=radio]", "[role=option]", "[role=tab]", "[role=checkbox]"
  ].join(", ");
  assert(!gallery.matches(controls) && !gallery.querySelector(controls), "theme examples must be non-interactive");

  const hidden = "[hidden], [aria-hidden=true]";
  names.forEach((name, index) => {
    const figure = examples[index];
    const caption = figure?.querySelector("figcaption");
    assert(caption?.textContent.trim() === name && !caption.closest(hidden), `missing or misplaced ${name} caption`);
    const image = figure?.querySelector("img, [role=img]");
    const text = image?.getAttribute("alt")?.trim() || image?.getAttribute("aria-label")?.trim();
    assert(text && !image.closest(hidden), `${name} example needs a text alternative`);
  });
}

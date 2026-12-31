import { JSDOM } from "jsdom";

// Check the initial HTML so the product examples also work without JavaScript.
export function checkProductSections(html, assert) {
  const page = JSDOM.fragment(html);
  const order = [...page.querySelectorAll("main > section")].map((section) => section.id);
  assert(order.indexOf("iphone") >= 0 && order.indexOf("iphone") < order.indexOf("features")
    && order.indexOf("features") < order.indexOf("mac"), "show iOS, Agent Access and Mac in order");
  assert(!page.querySelector('#themes, a[href="#themes"], .finish'), "omit the theme gallery and its links");
  assert(page.querySelector("#features .agent-guide"), "include the Agent Access guide");
  assert(page.querySelector("#mac h2")?.textContent.includes("Mac"), "label Mac dictation separately");
  checkPair(page.querySelector("#mac picture.menu-preview"), "menu");

  const phone = page.querySelector("#iphone");
  assert(phone?.querySelector("h2")?.textContent.includes("iOS"), "identify the iOS app");
  assert(!phone?.querySelector(".menu-preview"), "keep the Mac menu in the Mac section");
  checkPair(phone?.querySelector(".dictation-example picture"), "ink");
  const diagram = phone?.querySelector("picture.signal");
  assert(page.querySelectorAll(".signal").length === 1 && !page.querySelector('img[src*="/dictation.svg"]'),
    "show a single phone-to-Mac diagram");
  const image = diagram?.querySelector("img");
  const still = diagram?.querySelector('source[media="all"]');
  assert(image?.alt.trim() && image.getAttribute("src")?.split("?")[0] === "/assets/iphone/foil-signals.svg",
    "describe the animated iPhone and Mac exchange in the iOS section");
  assert(still?.getAttribute("srcset")?.split("?")[0] === "/assets/iphone/foil-signals-still.svg",
    "provide the still diagram for reduced motion and script-free browsing");
  assert(phone?.querySelector("button.motion[aria-label]"), "provide a pause button for the diagram");
  assert(phone?.querySelector('a[href="/docs/iphone/"]'), "include the iPhone setup guide");
  const demo = phone?.querySelector("a.watch");
  const video = phone?.querySelector("dialog video");
  const path = "assets/videos/foil-dictation-brain";
  assert(video?.getAttribute("poster")?.split("?")[0] === `${path}-poster.png`, "missing iPhone demo poster");
  for (const format of ["mp4", "webm"]) {
    const source = video?.querySelector(`source[type="video/${format}"]`);
    assert(source?.getAttribute("src")?.split("?")[0] === `${path}.${format}`, `missing iPhone demo ${format}`);
  }
  const fallback = video?.querySelector('source[type="video/mp4"]');
  assert(demo?.textContent.includes("iPhone") && demo.textContent.includes("12s")
    && demo.getAttribute("href") === fallback?.getAttribute("src"), "link the 12-second iPhone demo and MP4 fallback");

  function checkPair(picture, id) {
    const light = picture?.querySelector("img");
    const dark = picture?.querySelector('source[media="(prefers-color-scheme: dark)"]');
    assert(light?.getAttribute("src") === `assets/appearance/${id}-light.png`, `missing ${id} light capture`);
    assert(dark?.getAttribute("srcset") === `assets/appearance/${id}-dark.png`, `missing ${id} dark capture`);
    assert(light?.alt.trim() && !light.closest("[hidden], [aria-hidden=true]"), `${id} example needs a visible image and text alternative`);
  }
}

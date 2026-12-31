import { JSDOM } from "jsdom";

export const headline = "Talk to your agents at the speed of thought.";
export const description = "Private, open-source AI dictation for your Mac and iPhone. Run powerful Whisper models locally on your Mac and dictate from either device.";

// Check the initial HTML so the product examples also work without JavaScript.
export function checkProductSections(html, assert, stylesheet) {
  const { window } = new JSDOM(html);
  const page = window.document;
  const copy = (selector) => page.querySelector(selector)?.textContent.trim().replace(/\s+/g, " ");
  assert(copy(".hero h1") === headline && copy(".hero-copy p") === description, "preserve the production headline and introduction");
  const devices = page.querySelector('.hero .devices[role="img"]');
  assert(devices?.getAttribute("aria-label")?.trim() && !devices.closest("[hidden], [aria-hidden=true]"),
    "describe the Mac and iPhone illustration in the hero");
  assert(copy(".hero .devices .laptop .dictated") === "Build a search bar with live results and keyboard shortcuts.",
    "keep the coding prompt on the Mac");
  assert(copy(".hero .devices .phone .dictated") === "Invite the first testers and share the new build.",
    "keep the launch note on the iPhone");
  const recorder = devices?.querySelector(".laptop img.recorder");
  assert(recorder?.getAttribute("src") === "assets/appearance/ink-dark-recording-panel.png" && recorder.getAttribute("alt") === "",
    "show the native recording panel inside the Mac illustration");
  checkPair(devices?.querySelector(".phone picture.keyboard"), "ink", { decorative: true });
  assert(page.querySelector(".hero button.motion[aria-label]"), "provide a pause button for the hero animation");
  assert(copy(".footer-brand + p") === headline, "repeat the headline in the footer");
  assert(copy("#features .copy p") === "Let your coding agent teach Foil your project’s vocabulary. Dictate naturally and get the technical names right.",
    "preserve the project vocabulary explanation");

  const sections = [...page.querySelectorAll("main > section")];
  const order = sections.map((section) => section.matches(".hero") ? "hero" : section.id);
  assert(order.join(",") === "hero,iphone,features,mac,faq", "show the intro, iOS, Agent Access, Mac and FAQ in order");
  assert(page.querySelector('.hero a[href="#iphone"][aria-label]'), "link the opening screen to the iOS example");

  // Catch missing or mismatched section styles in the built site. Verify scroll behavior in a browser.
  if (stylesheet !== undefined) {
    const style = page.createElement("style");
    style.textContent = stylesheet;
    page.head.append(style);
    for (const section of sections) {
      const { minHeight, scrollSnapAlign } = window.getComputedStyle(section);
      assert(minHeight === "calc(100dvh - var(--header-height))" && scrollSnapAlign === "start",
        `${section.id || "hero"} must fill the screen below the header and align to its top`);
    }
  }
  assert(!page.querySelector('#themes, a[href="#themes"], .finish'), "omit the theme gallery and its links");
  assert(page.querySelector("#features .agent-guide"), "include the Agent Access guide");
  assert(page.querySelector("#mac h2")?.textContent.includes("Mac"), "label Mac dictation separately");
  checkPair(page.querySelector("#mac picture.menu-preview"), "menu");

  const phone = page.querySelector("#iphone");
  assert(copy("#iphone h2") === "Upgrade your iPhone’s speech-to-text using the power of your Mac.",
    "keep the iPhone headline in the iOS section");
  assert(copy("#iphone .copy p") === "Connect your iPhone or iPad to powerful Whisper models running locally on your Mac."
    && copy("#iphone .copy strong") === "Private. Self-hosted. Free forever.", "include the iOS subtitle and privacy message");
  assert(phone?.querySelector('a[href="https://testflight.apple.com/join/uraQHmqj"]'), "include the beta invitation in the iOS section");
  assert(!phone?.querySelector(".menu-preview"), "keep the Mac menu in the Mac section");
  assert(!phone?.querySelector('.dictation-example, .watch, dialog, video, a[href*=".mp4"], a[href*=".webm"]'),
    "keep the iOS section free of a separate keyboard preview or demo");
  assert(phone?.querySelectorAll("img").length === 1 && phone.querySelectorAll(".setup-steps li").length === 3,
    "show just the diagram and three setup steps alongside the iOS introduction");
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
  checkDemo(page.querySelector("#features"), "foil-mac-walkthrough", 27);

  function checkDemo(section, name, seconds) {
    const demo = section?.querySelector("a.watch");
    const video = section?.querySelector("dialog video");
    const path = `assets/videos/${name}`;
    assert(video?.getAttribute("poster")?.split("?")[0] === `${path}-poster.png`, `missing ${name} poster`);
    for (const format of ["mp4", "webm"]) {
      const source = video?.querySelector(`source[type="video/${format}"]`);
      assert(source?.getAttribute("src")?.split("?")[0] === `${path}.${format}`, `missing ${name} ${format}`);
    }
    const fallback = video?.querySelector('source[type="video/mp4"]');
    assert(demo?.textContent.includes(`${seconds}s`) && demo.getAttribute("href") === fallback?.getAttribute("src"),
      `link the ${seconds}-second ${name} demo and its MP4 fallback`);
  }

  function checkPair(picture, id, { decorative = false } = {}) {
    const light = picture?.querySelector("img");
    const dark = picture?.querySelector('source[media="(prefers-color-scheme: dark)"]');
    assert(light?.getAttribute("src") === `assets/appearance/${id}-light.png`, `missing ${id} light capture`);
    assert(dark?.getAttribute("srcset") === `assets/appearance/${id}-dark.png`, `missing ${id} dark capture`);
    if (decorative) {
      assert(light?.getAttribute("alt") === "", "use the hero illustration’s shared text alternative for the keyboard");
    } else {
      assert(light?.alt.trim() && !light.closest("[hidden], [aria-hidden=true]"), `${id} example needs a visible image and text alternative`);
    }
  }
}

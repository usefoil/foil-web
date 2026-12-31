(() => {
  window.addEventListener("load", () => {
    requestAnimationFrame(() => document.body.classList.add("ready"));
  });

  // WebKit can finish a wheel snap after a link click and pull the page back.
  // Let native fragment navigation settle before restoring proximity snapping.
  let snapTimer;
  function restoreSnapWhenIdle() {
    clearTimeout(snapTimer);
    snapTimer = setTimeout(() => {
      window.removeEventListener("scroll", restoreSnapWhenIdle);
      document.body.classList.remove("navigating");
    }, 150);
  }
  document.addEventListener("click", (event) => {
    if (!event.target.closest('a[href^="#"]')) return;
    document.body.classList.add("navigating");
    window.addEventListener("scroll", restoreSnapWhenIdle);
    restoreSnapWhenIdle();
  });

  const one = (selector) => document.querySelector(selector);
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const motion = one(".motion");
  const vocabulary = one(".vocabulary");
  const replay = one(".replay");
  const diagramStill = one(".signal source");
  const paused = () => reduce.matches || document.body.classList.contains("paused");

  function motionState() {
    motion.hidden = reduce.matches;
    replay.hidden = paused();
    // CSS animation-play-state cannot reach inside an SVG loaded as an image.
    diagramStill.media = paused() ? "all" : "(prefers-reduced-motion: reduce)";
    const label = paused() ? "Play animations" : "Pause animations";
    motion.title = label;
    motion.setAttribute("aria-label", label);
  }
  motion.addEventListener("click", () => {
    document.body.classList.toggle("paused");
    motionState();
  });
  reduce.addEventListener("change", motionState);
  motionState();

  replay.addEventListener("click", () => {
    vocabulary.classList.add("arrive");
    for (const animation of vocabulary.querySelector("tbody").getAnimations({subtree: true})) {
      animation.currentTime = 0;
      animation.play();
    }
  });

  if ("IntersectionObserver" in window) {
    const reveal = new IntersectionObserver((entries) => {
      entries.forEach(({target, isIntersecting}) => {
        if (!isIntersecting) return;
        reveal.unobserve(target);
        if (paused()) return;
        target.classList.add("arrive");
      });
    });
    document.querySelectorAll("[data-reveal]").forEach((section) => reveal.observe(section));
  }

  for (const link of document.querySelectorAll(".watch")) {
    const dialog = link.closest("section").querySelector("dialog");
    const video = dialog.querySelector("video");
    dialog.querySelector("button").addEventListener("click", () => dialog.close());
    link.addEventListener("click", (event) => {
      if (!dialog.showModal || event.metaKey || event.ctrlKey || event.shiftKey) return;
      event.preventDefault();
      dialog.showModal();
      video.play().catch(() => { /* Playback is also available via native controls. */ });
    });
    dialog.addEventListener("close", () => video.pause());
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) dialog.close();
    });
  }

  function openAnswer() {
    const answer = document.getElementById(location.hash.slice(1));
    if (answer?.matches("details")) answer.open = true;
  }
  window.addEventListener("hashchange", openAnswer);
  openAnswer();
  document.querySelectorAll('a[href="#install"], a[href="#providers"]').forEach((link) => {
    link.addEventListener("click", () => { one(link.hash).open = true; });
  });

  const copy = one(".copy-brew");
  copy.hidden = !navigator.clipboard;
  let reset;
  copy.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(one("#install code").textContent);
      copy.textContent = "Copied";
    } catch {
      copy.textContent = "Select and copy the commands above";
    }
    clearTimeout(reset);
    reset = setTimeout(() => { copy.textContent = "Copy commands"; }, 3000);
  });
})();

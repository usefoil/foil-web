(() => {
  const one = (selector) => document.querySelector(selector);
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const motion = one(".motion");
  const paused = () => reduce.matches || document.body.classList.contains("paused");

  // Keep the illustration legible with scripting disabled or motion paused.
  const phrases = Array.from(document.querySelectorAll(".dictated"), (element) => ({
    element, text: element.textContent
  }));
  const devices = one(".devices");
  let typing;
  function showPhrase(index = 0, word = 3) {
    const {element, text} = phrases[index];
    const words = text.split(" ");
    element.textContent = words.slice(0, word).join(" ");
    typing = word < words.length
      ? setTimeout(() => showPhrase(index, word + 1), 255)
      : setTimeout(() => showPhrase(1 - index), 3600);
  }
  function updateTyping() {
    clearTimeout(typing);
    phrases.forEach(({element, text}) => { element.textContent = text; });
    if (!paused() && !document.hidden && !devices.classList.contains("offscreen")) {
      typing = setTimeout(showPhrase, 1900);
    }
  }
  document.addEventListener("visibilitychange", updateTyping);

  function motionState() {
    updateTyping();
    motion.hidden = reduce.matches;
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

  document.querySelectorAll(".bars").forEach((wave) => {
    for (let i = 0; i < 37; i++) {
      const bar = document.createElement("i");
      const amp = Math.abs(Math.sin(i * 0.43) * Math.cos(i * 0.16));
      bar.style.setProperty("--amp", (22 + 78 * amp) + "%");
      bar.style.setProperty("--period", (320 + (i * 97) % 365) + "ms");
      bar.style.setProperty("--delay", (-i * 120) + "ms");
      wave.append(bar);
    }
  });

  const examples = [
    [one(".before p").textContent, one(".after p").textContent],
    ["“hey sam thanks for the draft um can we go over it tomorrow morning”",
      "Hi Sam, thanks for the draft. Can we go over it tomorrow morning?"],
    ["“next steps test the new build then update the release notes”",
      "Next steps\n• Test the new build\n• Update the release notes"]
  ];
  const choices = one(".choices");
  const output = one(".after p");
  function animateOutput() {
    if (paused()) return;
    const words = output.textContent.split(/(\s+)/);
    output.replaceChildren(...words.map((word, index) => {
      if (!word.trim()) return word;
      const span = document.createElement("span");
      span.textContent = word;
      span.style.setProperty("--delay", (index * 45) + "ms");
      return span;
    }));
  }
  choices.hidden = false;
  choices.querySelectorAll("button").forEach((choice, index) => {
    choice.addEventListener("click", () => {
      choices.querySelector('[aria-pressed="true"]').setAttribute("aria-pressed", "false");
      choice.setAttribute("aria-pressed", "true");
      one(".before p").textContent = examples[index][0];
      output.textContent = examples[index][1];
      animateOutput();
    });
  });

  if ("IntersectionObserver" in window) {
    const visibility = new IntersectionObserver((entries) => {
      entries.forEach(({target, isIntersecting}) => {
        target.classList.toggle("offscreen", !isIntersecting);
        if (target === devices) updateTyping();
      });
    });
    visibility.observe(devices);
    visibility.observe(one(".signal"));

    const reveal = new IntersectionObserver((entries) => {
      entries.forEach(({target, isIntersecting}) => {
        if (!isIntersecting) return;
        reveal.unobserve(target);
        if (paused()) return;
        target.classList.add("arrive");
        if (target.contains(output)) animateOutput();
      });
    }, {threshold: 0.16});
    document.querySelectorAll("[data-reveal]").forEach((section) => reveal.observe(section));
  }

  const dialog = one("dialog");
  const video = one("video");
  one("dialog button").addEventListener("click", () => dialog.close());
  one(".watch").addEventListener("click", (event) => {
    if (!dialog.showModal || event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    dialog.showModal();
    video.play().catch(() => { /* Playback is also available via native controls. */ });
  });
  dialog.addEventListener("close", () => video.pause());
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });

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

// Zoom into the same capture the visitor sees, even after a change in appearance.
for (const image of document.querySelectorAll("figure a picture img")) {
  const link = image.closest("a");
  const update = () => {
    if (image.currentSrc) link.href = image.currentSrc;
  };
  image.addEventListener("load", update);
  update();
}

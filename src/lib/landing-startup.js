const landingFonts = [
  '400 16px "DM Sans"',
  '600 24px "Manrope"',
  '400 48px "Fraunces"',
  'italic 400 48px "Fraunces"',
];

export function waitForLandingAssets({ fonts, image, view, minimumDuration, onReady }) {
  let active = true;
  let assetsReady = false;
  let minimumElapsed = false;

  function finish() {
    if (!active || !assetsReady || !minimumElapsed) return;
    active = false;
    onReady();
  }

  const timer = view.setTimeout(() => {
    minimumElapsed = true;
    finish();
  }, minimumDuration);

  const fontReady = Promise.resolve()
    .then(() => Promise.allSettled(landingFonts.map((font) => fonts?.load(font))))
    .then(() => fonts?.ready);
  const imageReady = Promise.resolve().then(() => image?.decode());

  Promise.allSettled([fontReady, imageReady]).then(() => {
    assetsReady = true;
    finish();
  });

  return () => {
    active = false;
    view.clearTimeout(timer);
  };
}

export function afterNextPaint(view, callback) {
  let active = true;
  let frame = view.requestAnimationFrame(() => {
    if (!active) return;
    frame = view.requestAnimationFrame(() => {
      if (active) callback();
    });
  });

  return () => {
    active = false;
    view.cancelAnimationFrame(frame);
  };
}

export function dismissLoadingScreen(element, onExited, reducedMotion = false) {
  const view = element.ownerDocument.defaultView;
  let active = true;
  let timer;

  function detach() {
    view.clearTimeout(timer);
    element.removeEventListener("transitionend", transitionEnded);
  }

  function finish() {
    if (!active) return;
    active = false;
    element.style.visibility = "hidden";
    detach();
    onExited();
  }

  function transitionEnded(event) {
    if (event.target === element && event.propertyName === "opacity") finish();
  }

  element.addEventListener("transitionend", transitionEnded);
  element.dataset.exiting = "true";
  timer = view.setTimeout(finish, reducedMotion ? 0 : 600);

  return () => {
    active = false;
    detach();
  };
}

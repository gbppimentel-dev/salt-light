const waiting = [];
let subscribers = 0;

export function celebrate(detail) {
  const event = { ...detail, key: crypto.randomUUID() };
  if (!subscribers) waiting.push(event);
  if (waiting.length > 24) waiting.shift();
  window.dispatchEvent(new CustomEvent("salt-light:celebrate", { detail: event }));
}

export function subscribeCelebrations(listener) {
  subscribers++;
  let active = true;
  let delivered = false;
  const receive = (event) => listener(event.detail);
  window.addEventListener("salt-light:celebrate", receive);
  const backlog = waiting.splice(0);
  queueMicrotask(() => {
    if (active) {
      delivered = true;
      backlog.forEach(listener);
    }
  });
  return () => {
    active = false;
    if (!delivered) waiting.unshift(...backlog);
    subscribers--;
    window.removeEventListener("salt-light:celebrate", receive);
  };
}

document.querySelectorAll(".experience-card").forEach((card) => {
  const summary = card.querySelector("summary");
  let hovered = false;
  let focused = false;
  let automaticallyOpened = false;
  let manuallyControlled = false;

  const updateAutomaticState = () => {
    if (manuallyControlled) return;

    const shouldOpen = hovered || focused;
    card.open = shouldOpen;
    automaticallyOpened = shouldOpen;
  };

  card.addEventListener("pointerenter", () => {
    hovered = true;
    updateAutomaticState();
  });

  card.addEventListener("pointerleave", () => {
    hovered = false;
    updateAutomaticState();
  });

  card.addEventListener("focusin", () => {
    focused = true;
    updateAutomaticState();
  });

  card.addEventListener("focusout", (event) => {
    if (!card.contains(event.relatedTarget)) {
      focused = false;
      updateAutomaticState();
    }
  });

  summary.addEventListener("click", (event) => {
    if (automaticallyOpened) {
      event.preventDefault();
      automaticallyOpened = false;
      manuallyControlled = true;
      card.open = true;
      return;
    }

    manuallyControlled = true;
  });
});

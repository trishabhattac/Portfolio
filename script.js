const panelContent = document.querySelector("#panel-content");
const panelIndex = document.querySelector(".panel-index");
const orbitButtons = [...document.querySelectorAll(".orbit-node")];
let activeButton;

function showPanel(button) {
  const template = document.querySelector(`#panel-${button.dataset.panel}`);

  if (!template || !panelContent || button === activeButton) {
    return;
  }

  activeButton = button;
  panelContent.replaceChildren(template.content.cloneNode(true));
  panelContent.classList.remove("is-entering");
  void panelContent.offsetWidth;
  panelContent.classList.add("is-entering");
  panelIndex.textContent = `FIELD NOTES / ${String(orbitButtons.indexOf(button) + 1).padStart(2, "0")}`;

  for (const orbitButton of orbitButtons) {
    const active = orbitButton === button;
    orbitButton.classList.toggle("is-active", active);
    orbitButton.setAttribute("aria-pressed", String(active));
  }
}

for (const button of orbitButtons) {
  button.addEventListener("pointerenter", () => showPanel(button));
  button.addEventListener("focus", () => showPanel(button));
  button.addEventListener("click", () => showPanel(button));
}

const initialPanel = orbitButtons.find((button) => button.dataset.panel === "experience");
if (initialPanel) {
  showPanel(initialPanel);
}

const infoPanel = document.querySelector("#info-panel");
const orbitNodes = [...document.querySelectorAll(".orbit-node")];

function showPanel(node) {
  const template = document.querySelector(`#panel-${node.dataset.panel}`);
  if (!template || node.getAttribute("aria-pressed") === "true") return;

  infoPanel.replaceChildren(template.content.cloneNode(true));

  for (const orbitNode of orbitNodes) {
    orbitNode.setAttribute("aria-pressed", String(orbitNode === node));
  }
}

for (const node of orbitNodes) {
  node.addEventListener("pointerenter", () => showPanel(node));
  node.addEventListener("focus", () => showPanel(node));
  node.addEventListener("click", () => showPanel(node));
}

const initialNode = orbitNodes.find((node) => node.getAttribute("aria-pressed") === "true");
if (initialNode) {
  const initialTemplate = document.querySelector(`#panel-${initialNode.dataset.panel}`);
  if (initialTemplate) infoPanel.replaceChildren(initialTemplate.content.cloneNode(true));
}

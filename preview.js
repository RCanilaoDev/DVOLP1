const panels = [...document.querySelectorAll(".panel")];
const progress = [...document.querySelectorAll(".steptrack span")];
const fill = document.querySelector("#fill");
const done = document.querySelector("#done");
const error = document.querySelector("#error");
const form = panels.map(panel => panel.querySelector("form"));
const day = new Date();
form[0].elements.date.max = day.toISOString().slice(0, 10);
form[1].elements.year.max = day.getFullYear() + 1;
const code = form[3].querySelector("input");
let current = 0;

function show(step) {
  current = step;
  error.textContent = "";
  panels.forEach((panel, index) => { panel.hidden = index !== step; });
  progress.forEach((label, index) => {
    label.classList.toggle("on", index <= step);
    if (index === step) label.setAttribute("aria-current", "step");
    else label.removeAttribute("aria-current");
  });
  done.hidden = step < panels.length;
  fill.hidden = step !== 0;
  const visible = done.hidden ? panels[step] : done;
  visible.querySelector("h3").focus();
}

function finish(message) {
  done.querySelector("p").textContent = message;
  show(panels.length);
}

form.forEach((item, index) => {
  item.addEventListener("submit", event => {
    event.preventDefault();
    if (index !== current || !item.reportValidity()) return;
    if (!index && item.elements.cost.value === "unsupported") {
      finish("The online form has no matching repair-cost range for that answer. If your estimate is pending, return when you have it. For an estimate under $1,000, ask support@dvoptics.com how to proceed.");
    } else if (index < 3) {
      show(index + 1);
    } else if (code.value === "482619") {
      finish("Preview complete. In the live flow, DV Optics returns a decision here. A qualified visitor continues directly to DV Optics to set up their account.");
    } else {
      error.textContent = "Use the six-digit sample code shown above.";
      code.focus();
    }
  });
});
document.querySelectorAll("[data-back]").forEach(button => {
  button.addEventListener("click", () => { code.value = ""; show(current - 1); });
});
fill.addEventListener("click", () => {
  const sample = {
    state: "NJ", date: new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10),
    fault: "other_driver", cost: "1000_10000", year: "2022", make: "Honda", model: "Accord",
    first: "Jordan", last: "Sample", email: "jordan@example.com", phone: "202-555-0143"
  };
  Object.entries(sample).forEach(([name, value]) => {
    document.querySelector('[name="' + name + '"]').value = value;
  });
  form[0].elements.repair[0].checked = true;
  form[2].elements.prior[1].checked = true;
  form[2].elements.share[0].checked = true;
  form[2].querySelector('[type="checkbox"]').checked = true;
});
document.querySelector("#again").addEventListener("click", () => {
  form.forEach(item => item.reset());
  show(0);
});

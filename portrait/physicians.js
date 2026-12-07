const fieldNav = document.querySelector("[data-physician-filters]");
const doctors = [...document.querySelectorAll("#team-list > li")];
if (fieldNav && doctors.length) {
  fieldNav.hidden = false;
  const filters = [...fieldNav.querySelectorAll("[data-field]")];
  for (const button of filters) {
    button.setAttribute("aria-controls", "team-list");
    button.addEventListener("click", () => {
      for (const filter of filters) {
        filter.setAttribute("aria-pressed", String(filter === button));
      }
      let visibleCount = 0;
      for (const doctor of doctors) {
        doctor.hidden = button.dataset.field !== "all" && doctor.dataset.specialty !== button.dataset.field;
        if (!doctor.hidden) visibleCount++;
      }
      document.getElementById("doctor-count").textContent = "表示中の医師は" + visibleCount + "名です。";
    });
  }
}

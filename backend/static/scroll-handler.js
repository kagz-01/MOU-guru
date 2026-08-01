if (location.search.includes("section=obligations")) {
  setTimeout(function () {
    const el = document.getElementById("obligations");
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }, 500);
}

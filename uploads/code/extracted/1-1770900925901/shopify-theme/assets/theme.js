document.addEventListener("DOMContentLoaded", function() {
  const buttons = document.querySelectorAll(".add-to-cart");
  buttons.forEach(function(btn) {
    btn.addEventListener("click", function(e) {
      e.preventDefault();
      var form = this.closest("form");
      fetch("/cart/add.js", { method: "POST", body: new FormData(form) })
        .then(function(r) { return r.json(); })
        .then(function(data) { console.log("Added:", data); });
    });
  });
});

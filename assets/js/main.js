/* main.js — інлайн-скрипти головної сторінки, винесені в окремий файл (ЛР №12):
   менше HTML, кешування браузером, готовність до суворої Content-Security-Policy.
   Підключається з defer, тому DOM уже побудований. */
/* Мобільне меню: перемикаємо hidden/flex та aria-атрибути */
(function () {
  var btn = document.getElementById("menu-toggle");
  var menu = document.getElementById("menu");
  var icon = btn.querySelector("use");

  function setOpen(open) {
    menu.classList.toggle("hidden", !open);
    menu.classList.toggle("flex", open);
    btn.setAttribute("aria-expanded", String(open));
    btn.setAttribute("aria-label", open ? "Закрити меню" : "Відкрити меню");
    icon.setAttribute("href", "#i-" + (open ? "xmark" : "bars"));
  }

  btn.addEventListener("click", function () {
    setOpen(btn.getAttribute("aria-expanded") !== "true");
  });
  menu.querySelectorAll("a").forEach(function (a) {
    a.addEventListener("click", function () { setOpen(false); });
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && btn.getAttribute("aria-expanded") === "true") {
      setOpen(false);
      btn.focus();
    }
  });
})();

/* Таймер знижки: зворотний відлік 14:59 */
(function () {
  var timer = document.querySelector("#pricing time");
  var display = timer && timer.querySelector("[data-countdown]");
  if (!timer || !display) return;

  var deadline = Date.now() + (14 * 60 + 59) * 1000;
  var intervalId;

  function updateTimer() {
    var remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
    var minutes = Math.floor(remaining / 60);
    var seconds = remaining % 60;
    display.textContent = String(minutes).padStart(2, "0") + ":" + String(seconds).padStart(2, "0");
    timer.setAttribute("datetime", "PT" + minutes + "M" + seconds + "S");
    if (remaining === 0) window.clearInterval(intervalId);
  }

  intervalId = window.setInterval(updateTimer, 250);
  updateTimer();

  /* Після відповіді в міні-тренажері знижка знову доступна (див. FAQ) */
  window.addEventListener("ukrmovych:answered", function () {
    if (Date.now() < deadline) return;
    deadline = Date.now() + (14 * 60 + 59) * 1000;
    window.clearInterval(intervalId);
    intervalId = window.setInterval(updateTimer, 250);
    updateTimer();
  });
})();

/* Інформер №1: годинник за київським часом */
(function () {
  var clock = document.getElementById("kyiv-time");
  if (!clock) return;

  var formatter = new Intl.DateTimeFormat("uk-UA", {
    timeZone: "Europe/Kyiv",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23"
  });

  function updateKyivTime() {
    var now = new Date();
    clock.textContent = formatter.format(now);
    clock.setAttribute("datetime", now.toISOString());
  }

  updateKyivTime();
  window.setInterval(updateKyivTime, 1000);
})();

/* Інформер №2: погода у Києві зі стороннього сервісу Open-Meteo (без API-ключа) */
(function () {
  var temp = document.getElementById("weather-temp");
  var info = document.getElementById("weather-details");
  if (!temp || !info) return;

  var url = "https://api.open-meteo.com/v1/forecast?latitude=50.45&longitude=30.52" +
    "&current=temperature_2m,relative_humidity_2m,wind_speed_10m&timezone=Europe%2FKyiv";

  fetch(url)
    .then(function (response) {
      if (!response.ok) throw new Error("HTTP " + response.status);
      return response.json();
    })
    .then(function (data) {
      var c = data.current;
      temp.textContent = Math.round(c.temperature_2m) + "°C";
      info.textContent = "Вологість: " + c.relative_humidity_2m + "% • Вітер: " + Math.round(c.wind_speed_10m) + " км/год";
    })
    .catch(function () {
      temp.textContent = "—";
      info.textContent = "Не вдалося завантажити погоду. Спробуйте оновити сторінку.";
    });
})();

/* Флешкартки: переворот кліком по кнопці або по картці; прихована грань недоступна для Tab і екранних рідерів */
(function () {
  var cards = document.querySelectorAll("[data-flipcard]");
  cards.forEach(function (card) {
    var front = card.querySelector('[data-face="front"]');
    var back = card.querySelector('[data-face="back"]');
    if (!front || !back) return;

    function sync() {
      var flipped = card.classList.contains("is-flipped");
      front.inert = flipped;
      back.inert = !flipped;
    }
    function toggle(focusSelector) {
      card.classList.toggle("is-flipped");
      sync();
      var target = card.querySelector(focusSelector);
      if (target) target.focus({ preventScroll: true });
    }
    sync();

    card.addEventListener("click", function (event) {
      var flipBtn = event.target.closest("[data-flip]");
      if (flipBtn) {
        toggle(card.classList.contains("is-flipped") ? '[data-face="front"] [data-flip]' : '[data-face="back"] [data-flip]');
        return;
      }
      if (event.target.closest("a, button")) return;
      toggle('[data-face="' + (card.classList.contains("is-flipped") ? "back" : "front") + '"] [data-flip]');
    });
  });

  /* «Потренувати…» на звороті картки одразу вмикає потрібну тему тренажера */
  document.querySelectorAll("[data-topic-link]").forEach(function (link) {
    link.addEventListener("click", function () {
      var chip = document.querySelector('[data-topic="' + link.dataset.topicLink + '"]');
      if (chip) chip.click();
    });
  });
})();
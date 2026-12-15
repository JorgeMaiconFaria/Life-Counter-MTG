const INITIAL_LIFE = 20;
const LIFE_MIN = -100;
const LIFE_MAX = 1000;
const POISON_MAX = 10;
const MENU_TRANSITION_MS = 300;
const HOLD_DELAY_MS = 400;
const HOLD_REPEAT_MS = 100;

const BACKGROUNDS = {
    branco:   { image: "plains.webp",    color: "black" },
    azul:     { image: "island.webp",    color: "black" },
    preto:    { image: "swamp.webp",     color: "black" },
    vermelho: { image: "mountain.webp",  color: "black" },
    verde:    { image: "forest.webp",    color: "black" },
    azorius:  { image: "azorius.webp",   color: "black" },
    boros:    { image: "boros.webp",     color: "black" },
    dimir:    { image: "dimir.webp",     color: "black" },
    golgari:  { image: "golgari2.webp",  color: "darkgreen" },
    gruul:    { image: "gruul.webp",     color: "black" },
    izzet:    { image: "izzet.webp",     color: "black" },
    simic:    { image: "simic.webp",     color: "black" },
    selesnya: { image: "selesnya.webp",  color: "lightgreen" },
    rakdos:   { image: "rakdos.webp",    color: "darkred" },
    orzhov:   { image: "orzhov1.webp",   color: "black" },
};

const $ = (id) => document.getElementById(id);

function isKeyboardClick(event) {
    return event.detail === 0;
}

function on(id, handler, event = "pointerdown") {
    const element = $(id);
    element.addEventListener(event, handler);
    if (event === "pointerdown") {
        element.addEventListener("click", (e) => isKeyboardClick(e) && handler(e));
    }
}

let holdDelayTimer;
let holdRepeatTimer;

function stopHold() {
    clearTimeout(holdDelayTimer);
    clearInterval(holdRepeatTimer);
}

function onHold(id, action) {
    const element = $(id);
    element.addEventListener("pointerdown", () => {
        stopHold();
        action();
        holdDelayTimer = setTimeout(() => {
            holdRepeatTimer = setInterval(action, HOLD_REPEAT_MS);
        }, HOLD_DELAY_MS);
    });
    ["pointerup", "pointercancel", "pointerleave"].forEach((event) =>
        element.addEventListener(event, stopHold)
    );
    element.addEventListener("click", (e) => isKeyboardClick(e) && action());
}

function toggleShow(id) {
    $(id).classList.toggle("show");
}

const state = {
    life: INITIAL_LIFE,
    poison: 0,
    energy: 0,
    isDay: true,
};

function render(key) {
    $(`${key}Span`).textContent = state[key];
}

function changeLife(delta) {
    state.life = Math.min(LIFE_MAX, Math.max(LIFE_MIN, state.life + delta));
    render("life");
}

function changeEnergy(delta) {
    if (delta < 0 && state.energy <= 0) return;
    state.energy += delta;
    render("energy");
}

function changePoison(delta) {
    if (delta > 0 && state.poison >= POISON_MAX) return;
    if (delta < 0 && state.poison <= 0) return;
    state.poison += delta;
    render("poison");
}

function setDayNight(isDay) {
    const icon = $("dayNightIcon");
    state.isDay = isDay;
    icon.src = isDay ? "img/sun-small.png" : "img/moon.png";
    icon.alt = isDay ? "Dia" : "Noite";
}

function toggleDayNight() {
    setDayNight(!state.isDay);
}

function toggleMonarchActive() {
    $("monarchBtn").classList.toggle("inactive");
}

function resetAll() {
    state.life = INITIAL_LIFE;
    state.poison = 0;
    state.energy = 0;
    ["life", "poison", "energy"].forEach(render);

    ["poisonCounter", "energyCounter", "monarchBtn", "dayNightBtn"].forEach((id) =>
        $(id).classList.remove("show")
    );
    $("monarchBtn").classList.remove("inactive");
    setDayNight(true);
}

let menuHideTimer;

function openMenu() {
    const menu = $("menu");
    clearTimeout(menuHideTimer);
    menu.style.display = "block";
    $("menuBTN").setAttribute("aria-expanded", "true");
    setTimeout(() => menu.classList.add("show"));
}

function closeMenu() {
    const menu = $("menu");
    menu.classList.remove("show");
    $("menuBTN").setAttribute("aria-expanded", "false");
    menuHideTimer = setTimeout(() => (menu.style.display = "none"), MENU_TRANSITION_MS);
}

function toggleMenu() {
    $("menu").classList.contains("show") ? closeMenu() : openMenu();
}

function closeMenuOnOutsideClick(event) {
    const isMenuOpen = $("menu").classList.contains("show");
    const isInsideMenu = event.target.closest("#menu, #menuBTN");
    if (isMenuOpen && !isInsideMenu) closeMenu();
}

function changeBackground(id) {
    const { image, color } = BACKGROUNDS[id];
    document.body.style.backgroundImage = `url(img/${image})`;
    $("lifeSpan").style.color = color;
}

onHold("lifeIncrease1", () => changeLife(1));
onHold("lifeIncrease5", () => changeLife(5));
onHold("lifeDecrease1", () => changeLife(-1));
onHold("lifeDecrease5", () => changeLife(-5));

onHold("energyIncrease", () => changeEnergy(1));
onHold("energyDecrease", () => changeEnergy(-1));
onHold("poisonIncrease", () => changePoison(1));
onHold("poisonDecrease", () => changePoison(-1));

on("menuBTN", toggleMenu, "click");
document.addEventListener("pointerdown", closeMenuOnOutsideClick);
on("resetAll", resetAll);
on("moon", () => toggleShow("dayNightBtn"));
on("dayNightBtn", toggleDayNight);
on("crown", () => toggleShow("monarchBtn"));
on("monarchBtn", toggleMonarchActive);
on("energy", () => toggleShow("energyCounter"));
on("poison", () => toggleShow("poisonCounter"));

Object.keys(BACKGROUNDS).forEach((id) => on(id, () => changeBackground(id)));

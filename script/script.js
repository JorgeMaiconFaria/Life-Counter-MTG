const INITIAL_LIFE = 20;
const LIFE_MIN = -100;
const LIFE_MAX = 1000;
const POISON_MAX = 10;
const MENU_TRANSITION_MS = 300;

const BACKGROUNDS = {
    branco:   { image: "plains.jpg",    color: "black" },
    azul:     { image: "island.jpg",    color: "black" },
    preto:    { image: "swamp.jpg",     color: "black" },
    vermelho: { image: "mountain.jpg",  color: "black" },
    verde:    { image: "forest.jpg",    color: "black" },
    azhorus:  { image: "azhorus.jpg",   color: "black" },
    boros:    { image: "boros.jpg",     color: "black" },
    dimir:    { image: "dimir.jpg",     color: "black" },
    golgari:  { image: "golgari2.jpg",  color: "darkgreen" },
    gruul:    { image: "gruul.jpg",     color: "black" },
    izzit:    { image: "izzit.jpg",     color: "black" },
    simic:    { image: "simic.jpg",     color: "black" },
    selesnya: { image: "selesnya.jpg",  color: "lightgreen" },
    rakdos:   { image: "rakdos.jpg",    color: "darkred" },
    orzhov:   { image: "orzhov1.jpg",   color: "black" },
};

const $ = (id) => document.getElementById(id);

function on(id, handler, event = "mousedown") {
    $(id).addEventListener(event, handler);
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

function resetCounters() {
    state.life = INITIAL_LIFE;
    state.poison = 0;
    state.energy = 0;
    ["life", "poison", "energy"].forEach(render);
}

function toggleDayNight() {
    const img = $("dayNightImg");
    state.isDay = !state.isDay;
    img.src = state.isDay ? "img/sun-small.png" : "img/moon.png";
    img.alt = state.isDay ? "Dia" : "Noite";
}

function toggleMonarchActive() {
    const monarch = $("monarchImg");
    const isVisible = monarch.classList.contains("show");
    monarch.style.opacity = isVisible && monarch.style.opacity != 0.2 ? 0.2 : 1;
}

let menuHideTimer;

function openMenu() {
    const menu = $("menu");
    clearTimeout(menuHideTimer);
    menu.style.display = "block";
    setTimeout(() => menu.classList.add("show"));
}

function closeMenu() {
    const menu = $("menu");
    menu.classList.remove("show");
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

on("lifeIncrease1", () => changeLife(1));
on("lifeIncrease5", () => changeLife(5));
on("lifeDecrease1", () => changeLife(-1));
on("lifeDecrease5", () => changeLife(-5));

on("energyIncrease", () => changeEnergy(1));
on("energyDecrease", () => changeEnergy(-1));
on("poisonIncrease", () => changePoison(1));
on("poisonDecrease", () => changePoison(-1));

on("menuBTN", toggleMenu, "click");
document.addEventListener("mousedown", closeMenuOnOutsideClick);
on("resetCounters", resetCounters);
on("moon", () => toggleShow("dayNightImg"));
on("dayNightImg", toggleDayNight);
on("crown", () => toggleShow("monarchImg"));
on("monarchImg", toggleMonarchActive);
on("energy", () => toggleShow("energyCounter"));
on("poison", () => toggleShow("poisonCounter"));

Object.keys(BACKGROUNDS).forEach((id) => on(id, () => changeBackground(id)));

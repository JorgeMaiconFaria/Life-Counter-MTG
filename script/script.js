const INITIAL_LIFE = 20;
const COMMANDER_LIFE = 40;
const LIFE_MIN = -100;
const LIFE_MAX = 1000;
const POISON_MAX = 10;
const COMMANDER_DAMAGE_MAX = 21;
const MENU_TRANSITION_MS = 300;
const DICE_ROLL_MS = 1000;
const DICE_TICK_MS = 80;
const STORAGE_KEY = "lifeCounterState";
const HOLD_DELAY_MS = 400;
const HOLD_REPEAT_MS = 100;

const COLOR_ORDER = ["W", "U", "B", "R", "G"];

const COLOR_BUTTONS = {
    branco: "W",
    azul: "U",
    preto: "B",
    vermelho: "R",
    verde: "G",
};

const COLOR_VARS = {
    W: "var(--white)",
    U: "var(--blue)",
    B: "var(--black)",
    R: "var(--red)",
    G: "var(--green)",
};

const THEMES = {
    W: { image: "plains.webp" },
    U: { image: "island.webp" },
    B: { image: "swamp.webp" },
    R: { image: "mountain.webp" },
    G: { image: "forest.webp" },
    WU: { image: "azorius.webp" },
    UB: { image: "dimir.webp" },
    BR: { image: "rakdos.webp" },
    RG: { image: "gruul.webp" },
    WG: { image: "selesnya.webp" },
    WB: { image: "orzhov.webp" },
    UR: { image: "izzet.webp" },
    BG: { image: "golgari.webp" },
    WR: { image: "boros.webp" },
    UG: { image: "simic.webp" },
    WUB: { image: "esper.webp" },
    UBR: { image: "grixis.webp" },
    BRG: { image: "jund.webp" },
    WRG: { image: "naya.webp" },
    WUG: { image: "bant.webp" },
    WBG: { image: "abzan.webp" },
    WUR: { image: "jeskai.webp" },
    UBG: { image: "sultai.webp" },
    WBR: { image: "mardu.webp" },
    URG: { image: "temur.webp" },
};

const DICE = {
    coin: { buttonId: "diceCoin", icon: "img/coin.svg", label: "Moeda", faces: ["Cara", "Coroa"] },
    d6: { buttonId: "diceD6", icon: "img/d6.svg", label: "d6", faces: [1, 2, 3, 4, 5, 6] },
    d20: {
        buttonId: "diceD20",
        icon: "img/d20.svg",
        label: "d20",
        faces: Array.from({ length: 20 }, (_, i) => i + 1),
    },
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

function setMenuButtonActive(buttonId, isActive) {
    const button = $(buttonId);
    button.classList.toggle("active", isActive);
    button.setAttribute("aria-pressed", isActive);
}

const INDICATORS = {
    poison: { buttonId: "poison", targetId: "poisonCounter" },
    energy: { buttonId: "energy", targetId: "energyCounter" },
    monarch: { buttonId: "crown", targetId: "monarchBtn" },
    dayNight: { buttonId: "moon", targetId: "dayNightBtn" },
};

const LIMITS = {
    life: [LIFE_MIN, LIFE_MAX],
    poison: [0, POISON_MAX],
    energy: [0, Infinity],
    commander: [0, COMMANDER_DAMAGE_MAX],
};

const state = {
    life: INITIAL_LIFE,
    poison: 0,
    energy: 0,
    commander: 0,
    commanderMode: false,
    isDay: true,
    monarchInactive: false,
    colors: "",
    indicators: {
        poison: false,
        energy: false,
        monarch: false,
        dayNight: false,
    },
};

function clamp(value, [min, max]) {
    return Math.min(max, Math.max(min, value));
}

function renderCounter(key) {
    $(`${key}Span`).textContent = state[key];
}

function renderIndicators() {
    Object.entries(INDICATORS).forEach(([key, { buttonId, targetId }]) => {
        $(targetId).classList.toggle("show", state.indicators[key]);
        setMenuButtonActive(buttonId, state.indicators[key]);
    });
}

function renderCommanderMode() {
    $("commanderCounter").classList.toggle("show", state.commanderMode);
    setMenuButtonActive("commander", state.commanderMode);
}

function renderDayNight() {
    const icon = $("dayNightIcon");
    icon.src = state.isDay ? "img/sun-small.png" : "img/moon.png";
    icon.alt = state.isDay ? "Dia" : "Noite";
}

function renderColorButtons() {
    Object.entries(COLOR_BUTTONS).forEach(([buttonId, letter]) =>
        setMenuButtonActive(buttonId, state.colors.includes(letter))
    );
}

function renderBackground() {
    const theme = THEMES[state.colors];
    let background = "";
    if (theme?.image) {
        background = `url(img/${theme.image})`;
    } else if (state.colors) {
        const stops = [...state.colors].map((letter) => COLOR_VARS[letter]);
        background = `linear-gradient(160deg, ${stops.join(", ")})`;
    }
    document.body.style.backgroundImage = background;
}
function renderAll() {
    ["life", "poison", "energy", "commander"].forEach(renderCounter);
    renderIndicators();
    renderCommanderMode();
    renderDayNight();
    $("monarchBtn").classList.toggle("inactive", state.monarchInactive);
    renderColorButtons();
    renderBackground();
}

function saveState() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
        return;
    }
}

function mergeSaved(target, saved) {
    Object.keys(target).forEach((key) => {
        const defaultValue = target[key];
        const savedValue = saved?.[key];
        if (typeof defaultValue === "object") {
            mergeSaved(defaultValue, savedValue);
        } else if (typeof savedValue === typeof defaultValue) {
            target[key] = savedValue;
        }
    });
}

function normalizeColors(value) {
    return COLOR_ORDER.filter((letter) => value.includes(letter)).join("");
}

function loadState() {
    try {
        mergeSaved(state, JSON.parse(localStorage.getItem(STORAGE_KEY)));
    } catch {
        return;
    }
    Object.entries(LIMITS).forEach(([key, limits]) => {
        state[key] = clamp(Math.round(state[key]) || 0, limits);
    });
    state.colors = normalizeColors(state.colors);
}

function update() {
    renderAll();
    saveState();
}

function toggleIndicator(key) {
    state.indicators[key] = !state.indicators[key];
    update();
}

function changeLife(delta) {
    state.life = clamp(state.life + delta, LIMITS.life);
    update();
}

function changeEnergy(delta) {
    state.energy = clamp(state.energy + delta, LIMITS.energy);
    update();
}

function changePoison(delta) {
    state.poison = clamp(state.poison + delta, LIMITS.poison);
    update();
}

function changeCommander(delta) {
    state.commander = clamp(state.commander + delta, LIMITS.commander);
    update();
}

function toggleDayNight() {
    state.isDay = !state.isDay;
    update();
}

function toggleMonarchActive() {
    state.monarchInactive = !state.monarchInactive;
    update();
}

function startingLife() {
    return state.commanderMode ? COMMANDER_LIFE : INITIAL_LIFE;
}

function toggleCommanderMode() {
    state.commanderMode = !state.commanderMode;
    state.life = startingLife();
    state.commander = 0;
    update();
}

function toggleColor(letter) {
    const selected = new Set(state.colors);
    selected.has(letter) ? selected.delete(letter) : selected.add(letter);
    state.colors = normalizeColors([...selected].join(""));
    update();
}

function resetAll() {
    state.life = startingLife();
    state.poison = 0;
    state.energy = 0;
    state.commander = 0;
    state.isDay = true;
    state.monarchInactive = false;
    Object.keys(state.indicators).forEach((key) => (state.indicators[key] = false));
    update();
}
let selectedDie = null;
let diceTickTimer;
let diceEndTimer;

function randomInt(max) {
    const limit = Math.floor(2 ** 32 / max) * max;
    const buffer = new Uint32Array(1);
    do {
        crypto.getRandomValues(buffer);
    } while (buffer[0] >= limit);
    return buffer[0] % max;
}

function randomFace(faces) {
    return faces[randomInt(faces.length)];
}

function stopDiceTimers() {
    clearInterval(diceTickTimer);
    clearTimeout(diceEndTimer);
}

function prefersReducedMotion() {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function rollDice() {
    const stage = $("diceStage");
    if (!selectedDie || stage.classList.contains("rolling")) return;

    const { faces, label } = DICE[selectedDie];
    const result = randomFace(faces);

    const finish = () => {
        stopDiceTimers();
        stage.classList.remove("rolling");
        $("diceResult").textContent = result;
        $("diceAnnounce").textContent = `${label}: ${result}`;
    };

    if (prefersReducedMotion()) {
        finish();
        return;
    }

    stage.classList.add("rolling");
    diceTickTimer = setInterval(() => {
        $("diceResult").textContent = randomFace(faces);
    }, DICE_TICK_MS);
    diceEndTimer = setTimeout(finish, DICE_ROLL_MS);
}

function selectDie(die) {
    const stage = $("diceStage");
    const icon = $("diceIcon");
    stopDiceTimers();
    stage.classList.remove("rolling");

    selectedDie = die;
    Object.entries(DICE).forEach(([name, { buttonId }]) =>
        setMenuButtonActive(buttonId, name === die)
    );

    stage.dataset.die = die;
    icon.src = DICE[die].icon;
    icon.alt = DICE[die].label;
    $("diceResult").textContent = "";
    $("diceHint").hidden = true;
    stage.hidden = false;
    rollDice();
}

function openDiceModal() {
    $("diceModal").classList.add("show");
    $("diceCoin").focus();
}

function closeDiceModal() {
    stopDiceTimers();
    selectedDie = null;
    $("diceModal").classList.remove("show");
    $("diceStage").classList.remove("rolling");
    $("diceStage").hidden = true;
    $("diceHint").hidden = false;
    $("diceResult").textContent = "";
    $("diceAnnounce").textContent = "";
    Object.values(DICE).forEach(({ buttonId }) => setMenuButtonActive(buttonId, false));
}

function closeDiceModalOnOutsideClick(event) {
    if (event.target === event.currentTarget) closeDiceModal();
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

onHold("lifeIncrease1", () => changeLife(1));
onHold("lifeIncrease5", () => changeLife(5));
onHold("lifeDecrease1", () => changeLife(-1));
onHold("lifeDecrease5", () => changeLife(-5));

onHold("energyIncrease", () => changeEnergy(1));
onHold("energyDecrease", () => changeEnergy(-1));
onHold("poisonIncrease", () => changePoison(1));
onHold("poisonDecrease", () => changePoison(-1));
onHold("commanderIncrease", () => changeCommander(1));
onHold("commanderDecrease", () => changeCommander(-1));

on("menuBTN", toggleMenu, "click");
document.addEventListener("pointerdown", closeMenuOnOutsideClick);
on("resetAll", resetAll);
on("dice", () => {
    closeMenu();
    openDiceModal();
});
on("diceCoin", () => selectDie("coin"));
on("diceD6", () => selectDie("d6"));
on("diceD20", () => selectDie("d20"));
on("diceStage", rollDice);
on("diceClose", closeDiceModal);
$("diceModal").addEventListener("pointerdown", closeDiceModalOnOutsideClick);
document.addEventListener("keydown", (event) => event.key === "Escape" && closeDiceModal());
on("moon", () => toggleIndicator("dayNight"));
on("dayNightBtn", toggleDayNight);
on("crown", () => toggleIndicator("monarch"));
on("monarchBtn", toggleMonarchActive);
on("energy", () => toggleIndicator("energy"));
on("poison", () => toggleIndicator("poison"));
on("commander", toggleCommanderMode);

Object.entries(COLOR_BUTTONS).forEach(([id, letter]) => on(id, () => toggleColor(letter)));

loadState();
renderAll();

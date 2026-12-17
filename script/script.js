const MAX_PLAYERS = 2;
const INITIAL_LIFE = 20;
const COMMANDER_LIFE = 40;
const LIFE_MIN = -100;
const LIFE_MAX = 1000;
const POISON_MAX = 10;
const COMMANDER_DAMAGE_MAX = 21;
const HOLD_DELAY_MS = 400;
const HOLD_REPEAT_MS = 100;
const DICE_ROLL_MS = 1000;
const DICE_TICK_MS = 80;
const STORAGE_KEY = "lifeCounterState";
const CLEAR_CONFIRM_MS = 3000;

const COLOR_ORDER = ["W", "U", "B", "R", "G"];

const COLOR_VARS = {
    W: "var(--white)",
    U: "var(--blue)",
    B: "var(--black)",
    R: "var(--red)",
    G: "var(--green)",
};

const THEMES = {
    "": { image: "minimal/colorless.webp" },
    W: { image: "minimal/plains.webp" },
    U: { image: "minimal/island.webp" },
    B: { image: "minimal/swamp.webp" },
    R: { image: "minimal/mountain.webp" },
    G: { image: "minimal/forest.webp" },
    WU: { image: "minimal/azorius.webp" },
    UB: { image: "minimal/dimir.webp" },
    BR: { image: "minimal/rakdos.webp" },
    RG: { image: "minimal/gruul.webp" },
    WG: { image: "minimal/selesnya.webp" },
    WB: { image: "minimal/orzhov.webp" },
    UR: { image: "minimal/izzet.webp" },
    BG: { image: "minimal/golgari.webp" },
    WR: { image: "minimal/boros.webp" },
    UG: { image: "minimal/simic.webp" },
    WUB: { image: "minimal/esper.webp" },
    UBR: { image: "minimal/grixis.webp" },
    BRG: { image: "minimal/jund.webp" },
    WRG: { image: "minimal/naya.webp" },
    WUG: { image: "minimal/bant.webp" },
    WBG: { image: "minimal/abzan.webp" },
    WUR: { image: "minimal/jeskai.webp" },
    UBG: { image: "minimal/sultai.webp" },
    WBR: { image: "minimal/mardu.webp" },
    URG: { image: "minimal/temur.webp" },
    WUBR: { image: "minimal/yore-tiller.webp" },
    UBRG: { image: "minimal/glint-eye.webp" },
    WBRG: { image: "minimal/dune-brood.webp" },
    WURG: { image: "minimal/ink-treader.webp" },
    WUBG: { image: "minimal/witch-maw.webp" },
    WUBRG: { image: "minimal/five-colors.webp", position: "center 97%" },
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

const LIMITS = {
    life: [LIFE_MIN, LIFE_MAX],
    poison: [0, POISON_MAX],
    energy: [0, Infinity],
    commander: [0, COMMANDER_DAMAGE_MAX],
};

const $ = (id) => document.getElementById(id);

function clamp(value, [min, max]) {
    return Math.min(max, Math.max(min, value));
}

function isKeyboardClick(event) {
    return event.detail === 0;
}

function bind(element, handler, event = "pointerdown") {
    element.addEventListener(event, handler);
    if (event === "pointerdown") {
        element.addEventListener("click", (e) => isKeyboardClick(e) && handler(e));
    }
}

function on(id, handler, event) {
    bind($(id), handler, event);
}

function setActive(element, isActive) {
    element.classList.toggle("active", isActive);
    element.setAttribute("aria-pressed", isActive);
}

function newPlayer() {
    return {
        life: INITIAL_LIFE,
        poison: 0,
        energy: 0,
        colors: "",
        commanderDamage: [0, 0],
    };
}

function createInitialState() {
    return {
        playerCount: 1,
        commanderMode: false,
        isDay: true,
        dayNightVisible: false,
        monarch: -1,
        single: {
            poisonVisible: false,
            energyVisible: false,
            monarchVisible: false,
            monarchInactive: false,
        },
        players: Array.from({ length: MAX_PLAYERS }, newPlayer),
    };
}

const state = createInitialState();

const openPanels = new Set();

function startingLife() {
    return state.commanderMode ? COMMANDER_LIFE : INITIAL_LIFE;
}

function normalizeColors(value) {
    return COLOR_ORDER.filter((letter) => value.includes(letter)).join("");
}

function commanderSources(index) {
    return state.playerCount === 1 ? [1] : [1 - index];
}

function isFlipped(index) {
    return state.playerCount === 2 && index === 0;
}

function backgroundFor(colors) {
    const theme = THEMES[colors];
    if (theme) return `url(img/${theme.image})`;
    if (!colors) return "";
    const stops = [...colors].map((letter) => COLOR_VARS[letter]);
    return `linear-gradient(160deg, ${stops.join(", ")})`;
}

function backgroundPositionFor(colors) {
    return THEMES[colors]?.position ?? "";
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

function toLimitedInt(value, limits) {
    return clamp(Math.round(value) || 0, limits);
}

function loadState() {
    try {
        mergeSaved(state, JSON.parse(localStorage.getItem(STORAGE_KEY)));
    } catch {
        return;
    }
    state.playerCount = clamp(Math.round(state.playerCount) || 1, [1, MAX_PLAYERS]);
    const monarchIsValid =
        Number.isInteger(state.monarch) && state.monarch >= -1 && state.monarch < state.playerCount;
    if (!monarchIsValid) state.monarch = -1;
    state.players.forEach((player) => {
        player.life = toLimitedInt(player.life, LIMITS.life);
        player.poison = toLimitedInt(player.poison, LIMITS.poison);
        player.energy = toLimitedInt(player.energy, LIMITS.energy);
        player.colors = normalizeColors(player.colors);
        player.commanderDamage = player.commanderDamage.map((value) =>
            toLimitedInt(value, LIMITS.commander)
        );
    });
}

function saveState() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
        return;
    }
}

const zones = Array.from({ length: MAX_PLAYERS }, (_, index) => {
    const zone = $("playerTemplate").content.firstElementChild.cloneNode(true);
    zone.dataset.player = index;
    $("table").appendChild(zone);
    return zone;
});

function setBadge(zone, key, value) {
    const badge = zone.querySelector(`[data-badge="${key}"]`);
    badge.hidden = !(value > 0);
    badge.lastElementChild.textContent = value;
}

function renderCommanderRows(zone, index) {
    const sources = commanderSources(index);
    const damage = state.players[index].commanderDamage;
    zone.querySelectorAll(".commanderRow").forEach((row, slot) => {
        const source = sources[slot];
        row.hidden = !state.commanderMode || source === undefined;
        if (row.hidden) return;
        row.dataset.source = source;
        row.querySelector(".rowLabel").textContent = "Comandante";
        row.querySelector(".value").textContent = damage[source];
    });
}

function renderPanel(zone, index) {
    const player = state.players[index];
    const isOpen = openPanels.has(index);
    zone.querySelector(".panel").hidden = !isOpen;
    zone.querySelector(".panelToggle").setAttribute("aria-expanded", isOpen);
    zone.querySelectorAll("[data-color]").forEach((button) =>
        setActive(button, player.colors.includes(button.dataset.color))
    );
    zone.querySelectorAll("[data-counter]").forEach((row) => {
        row.querySelector(".value").textContent = player[row.dataset.counter];
    });
    renderCommanderRows(zone, index);
}

function renderPlayer(index) {
    const zone = zones[index];
    const player = state.players[index];
    zone.querySelector(".life").textContent = player.life;
    setBadge(zone, "poison", player.poison);
    setBadge(zone, "energy", player.energy);
    setBadge(zone, "commander", state.commanderMode ? Math.max(...player.commanderDamage) : 0);
    const crown = zone.querySelector(".zoneCrown");
    crown.hidden = state.monarch === -1;
    crown.classList.toggle("inactive", state.monarch !== index);
    crown.setAttribute("aria-pressed", state.monarch === index);
    zone.style.backgroundImage = backgroundFor(player.colors);
    zone.style.backgroundPosition = backgroundPositionFor(player.colors);
    renderPanel(zone, index);
}

function renderSingle() {
    const player = state.players[0];
    $("lifeSpan").textContent = player.life;
    $("poisonSpan").textContent = player.poison;
    $("energySpan").textContent = player.energy;
    $("commanderSpan").textContent = player.commanderDamage[1];
    $("poisonCounter").classList.toggle("show", state.single.poisonVisible);
    $("energyCounter").classList.toggle("show", state.single.energyVisible);
    $("commanderCounter").classList.toggle("show", state.commanderMode);
    $("monarchBtn").classList.toggle("show", state.single.monarchVisible);
    $("monarchBtn").classList.toggle("inactive", state.single.monarchInactive);
    $("single").style.backgroundImage = backgroundFor(player.colors);
    setActive($("poison"), state.single.poisonVisible);
    setActive($("energy"), state.single.energyVisible);
    document.querySelectorAll("#colors [data-color]").forEach((button) =>
        setActive(button, player.colors.includes(button.dataset.color))
    );
}

function renderGlobal() {
    const isSingle = state.playerCount === 1;
    document.body.dataset.players = state.playerCount;
    $("single").hidden = !isSingle;
    $("table").hidden = isSingle;
    document.querySelectorAll(".singleOnly").forEach((element) => (element.hidden = !isSingle));
    zones.forEach((zone, index) => {
        zone.hidden = index >= state.playerCount;
        zone.classList.toggle("flipped", isFlipped(index));
    });
    document.querySelectorAll(".countBtn").forEach((button) =>
        setActive(button, Number(button.dataset.count) === state.playerCount)
    );
    setActive($("commander"), state.commanderMode);
    setActive($("moon"), state.dayNightVisible);
    setActive($("crown"), isSingle ? state.single.monarchVisible : state.monarch !== -1);
    $("dayNightBtn").classList.toggle("show", state.dayNightVisible);
    $("dayNightIcon").src = state.isDay ? "img/sun-small.png" : "img/moon.png";
    $("dayNightIcon").alt = state.isDay ? "Dia" : "Noite";
}

function renderAll() {
    renderGlobal();
    renderSingle();
    zones.forEach((_, index) => renderPlayer(index));
}

function update() {
    renderAll();
    saveState();
}

function changeLife(index, delta) {
    const player = state.players[index];
    player.life = clamp(player.life + delta, LIMITS.life);
    update();
}

function changeCounter(index, key, delta) {
    const player = state.players[index];
    player[key] = clamp(player[key] + delta, LIMITS[key]);
    update();
}

function changeCommanderDamage(index, source, delta) {
    const damage = state.players[index].commanderDamage;
    damage[source] = clamp(damage[source] + delta, LIMITS.commander);
    update();
}

function toggleColor(index, letter) {
    const player = state.players[index];
    const selected = new Set(player.colors);
    selected.has(letter) ? selected.delete(letter) : selected.add(letter);
    player.colors = normalizeColors([...selected].join(""));
    update();
}

function toggleMonarchMode() {
    state.monarch = state.monarch === -1 ? 1 : -1;
    update();
}

function swapMonarch() {
    if (state.monarch === -1) return;
    state.monarch = 1 - state.monarch;
    update();
}

function togglePanel(index) {
    openPanels.has(index) ? openPanels.delete(index) : openPanels.add(index);
    renderAll();
}

function closeAllPanels() {
    if (openPanels.size === 0) return;
    openPanels.clear();
    renderAll();
}

function setPlayerCount(count) {
    state.playerCount = count;
    if (state.monarch >= count) state.monarch = -1;
    [...openPanels].filter((index) => index >= count).forEach((index) => openPanels.delete(index));
    update();
}

function toggleCommanderMode() {
    state.commanderMode = !state.commanderMode;
    state.players.forEach((player) => {
        player.life = startingLife();
        player.commanderDamage.fill(0);
    });
    update();
}

function toggleSingle(key) {
    state.single[key] = !state.single[key];
    update();
}

function toggleDayNightVisible() {
    state.dayNightVisible = !state.dayNightVisible;
    update();
}

function toggleDayNight() {
    state.isDay = !state.isDay;
    update();
}

function resetAll() {
    state.players.forEach((player) => {
        player.life = startingLife();
        player.poison = 0;
        player.energy = 0;
        player.commanderDamage.fill(0);
    });
    state.isDay = true;
    state.dayNightVisible = false;
    state.monarch = -1;
    Object.keys(state.single).forEach((key) => (state.single[key] = false));
    update();
}

let clearDataTimer;

function disarmClearData() {
    clearTimeout(clearDataTimer);
    const button = $("clearData");
    button.textContent = "Limpar dados";
    button.removeAttribute("aria-label");
    button.classList.remove("armed");
}

function clearData() {
    const button = $("clearData");
    if (!button.classList.contains("armed")) {
        button.textContent = "Toque de novo para confirmar";
        button.setAttribute("aria-label", "Confirmar limpeza dos dados salvos");
        button.classList.add("armed");
        clearDataTimer = setTimeout(disarmClearData, CLEAR_CONFIRM_MS);
        return;
    }
    disarmClearData();
    try {
        localStorage.removeItem(STORAGE_KEY);
    } catch {
        return;
    }
    Object.assign(state, createInitialState());
    openPanels.clear();
    closeMenu();
    renderAll();
}

const ACTIONS = {
    life: (index, button) => changeLife(index, Number(button.dataset.delta)),
    poison: (index, button) => changeCounter(index, "poison", Number(button.dataset.delta)),
    energy: (index, button) => changeCounter(index, "energy", Number(button.dataset.delta)),
    commander: (index, button) =>
        changeCommanderDamage(
            index,
            Number(button.closest("[data-source]").dataset.source),
            Number(button.dataset.delta)
        ),
    color: (index, button) => toggleColor(index, button.dataset.color),
    "monarch-swap": () => swapMonarch(),
    "monarch-single": () => toggleSingle("monarchInactive"),
    panel: (index) => togglePanel(index),
};

const REPEATABLE_ACTIONS = new Set(["life", "poison", "energy", "commander"]);

let holdDelayTimer;
let holdRepeatTimer;

function stopHold() {
    clearTimeout(holdDelayTimer);
    clearInterval(holdRepeatTimer);
}

function runAction(button) {
    const index = Number(button.closest("[data-player]").dataset.player);
    ACTIONS[button.dataset.action](index, button);
}

function handleTablePointerDown(event) {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    const button = event.target.closest("[data-action]");
    if (!button) return;
    stopHold();
    runAction(button);
    if (REPEATABLE_ACTIONS.has(button.dataset.action)) {
        holdDelayTimer = setTimeout(() => {
            holdRepeatTimer = setInterval(() => runAction(button), HOLD_REPEAT_MS);
        }, HOLD_DELAY_MS);
    }
}

function handleTableClick(event) {
    if (!isKeyboardClick(event)) return;
    const button = event.target.closest("[data-action]");
    if (button) runAction(button);
}

function openMenu() {
    $("menu").classList.add("show");
    $("menuBTN").setAttribute("aria-expanded", "true");
}

function closeMenu() {
    disarmClearData();
    $("menu").classList.remove("show");
    $("menuBTN").setAttribute("aria-expanded", "false");
}

function toggleMenu() {
    $("menu").classList.contains("show") ? closeMenu() : openMenu();
}

function closeOnOutsideClick(close) {
    return (event) => event.target === event.currentTarget && close();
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
        setActive($(buttonId), name === die)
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
    Object.values(DICE).forEach(({ buttonId }) => setActive($(buttonId), false));
}

const app = $("app");
app.addEventListener("pointerdown", handleTablePointerDown);
app.addEventListener("click", handleTableClick);
document.addEventListener("pointerup", stopHold);
document.addEventListener("pointercancel", stopHold);

on("menuBTN", toggleMenu, "click");
on("menuClose", closeMenu);
$("menu").addEventListener("pointerdown", closeOnOutsideClick(closeMenu));
document.querySelectorAll(".countBtn").forEach((button) =>
    button.addEventListener("click", () => setPlayerCount(Number(button.dataset.count)))
);
on("energy", () => toggleSingle("energyVisible"));
on("poison", () => toggleSingle("poisonVisible"));
on("crown", () => (state.playerCount === 1 ? toggleSingle("monarchVisible") : toggleMonarchMode()));
document.querySelectorAll("#colors [data-color]").forEach((button) =>
    bind(button, () => toggleColor(0, button.dataset.color))
);
on("commander", toggleCommanderMode);
on("moon", toggleDayNightVisible);
on("dayNightBtn", toggleDayNight);
on("resetAll", resetAll);
on("clearData", clearData);
on("dice", () => {
    closeMenu();
    openDiceModal();
});

on("diceCoin", () => selectDie("coin"));
on("diceD6", () => selectDie("d6"));
on("diceD20", () => selectDie("d20"));
on("diceStage", rollDice);
on("diceClose", closeDiceModal);
$("diceModal").addEventListener("pointerdown", closeOnOutsideClick(closeDiceModal));

document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    closeDiceModal();
    closeMenu();
    closeAllPanels();
});

loadState();
renderAll();

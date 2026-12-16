import {Dimensions} from "react-native";
import {getSeatColorIndex, rgbaThemes} from "../constants/themes";
import {isPlayerCounter} from "../constants/playerCounters";

const windowWidth = Dimensions.get('window').width;
const windowHeight = Dimensions.get('window').height;

const playerThemes = [
    rgbaThemes.MOUNTAIN,
    rgbaThemes.ISLAND,
    rgbaThemes.SWAMP,
    rgbaThemes.FOREST,
    rgbaThemes.PLAINS,
    rgbaThemes.GOLD
]

export function getWindow() {
    return {windowWidth, windowHeight};
}

export function getDefaultTheme(id, seatCount) {
    return playerThemes[getSeatColorIndex(id, seatCount)];
}

function createPlayer(id, seatCount) {
    return {
        id,
        life: 40,
        partner: false,
        counters: {},
        commanderDamage: {

        },
        theme: getDefaultTheme(id, seatCount)
    }
}
export function createInitialState() {
    return {
        selectedMenuItem: null,
        players: [
            createPlayer(1),
            createPlayer(2)
        ],
        settings: {
            startingLife: 40
        }
    }
}

export function setNumberOfPlayers(state, count) {
    if (!Number.isInteger(count) || count < 2 || count > 6 || count === state.players.length) return state;

    const players = state.players.slice(0, count).map(player => {
        const previousDefault = getDefaultTheme(player.id, state.players.length);
        if (player.theme !== previousDefault) return player;
        return {...player, theme: getDefaultTheme(player.id, count)};
    });
    while (players.length < count) {
        players.push(createPlayer(players.length + 1, count));
    }
    return resetLife({...state, players});
}

export function getNumberOfPlayers(state) {
    return state.players.length
}

export function getDeadPlayerFlags(state) {
    const deadFlags = [0, 0, 0, 0, 0, 0];
    state.players.forEach((player) => {
        const hasLethalCommanderDamage = Object.values(player.commanderDamage)
            .some((damage) => damage >= 21);
        const hasLethalPoison = (player.counters?.poison ?? 0) >= 10;
        if (player.id >= 1 && player.id <= 6 && (player.life <= 0 || hasLethalCommanderDamage || hasLethalPoison)) {
            deadFlags[player.id - 1] = 1;
        }
    });
    return deadFlags;
}

function updatePlayer(state, player, updateValue) {
    return {
        ...state,
        players: state.players
            .reduce((result, p) => {
                if (p.id === player.id) {
                    return result.concat({...p, ...updateValue})
                }
                return result.concat(p);
            }, [])
    }
}

export function adjustCounter(state, {id, key, delta}) {
    if (!isPlayerCounter(key) || !Number.isSafeInteger(delta)) return state;
    const player = state.players.find(p => p.id === id);
    if (!player) return state;

    const previous = player.counters?.[key] ?? 0;
    const next = Math.max(0, Math.min(Number.MAX_SAFE_INTEGER, previous + delta));
    if (previous === next) return state;
    return updatePlayer(state, player, {counters: {...player.counters, [key]: next}});
}

function doDamage({player, dmgValue}) {
    return {
        life: player.life + dmgValue
    };
}

function healLife({player, dmgValue}) {
    return {
        life: player.life - dmgValue
    };
}

function getCommanderDamageForId(player, commanderId) {
    const commanderDamage = player.commanderDamage[commanderId];
    return commanderDamage ? commanderDamage : 0;
}

export function getAdjustedCommanderDamage(damage, delta) {
    return Math.max(0, Math.min(21, damage + delta));
}

function adjustCommander(state, {player, commanderId}, delta) {
    const recipient = state.players.find(p => p.id === player.id);
    const previous = getCommanderDamageForId(recipient, commanderId);
    const next = getAdjustedCommanderDamage(previous, delta);
    if (previous === next) return state;
    return updatePlayer(state, recipient, {
        life: recipient.life - (next - previous),
        commanderDamage: {...recipient.commanderDamage, [commanderId]: next}
    });
}

export function addDamage(state, {player, dmgValue}) {
    return updatePlayer(state, player, doDamage({player: state.players.find(p => p.id === player.id), dmgValue}));
}

export function subtractDamage(state, {player, dmgValue}) {
    return updatePlayer(state, player, healLife({player: state.players.find(p => p.id === player.id), dmgValue}));
}

export function addCommanderDmg(state, {player, commanderId, amount = 1}) {
    return adjustCommander(state, {player, commanderId}, amount)
}

export function subtractCommanderDmg(state, {player, commanderId, amount = 1}) {
    return adjustCommander(state, {player, commanderId}, -amount)
}

export function getCommanderDamage(state, playerId) {
    return state.players.find((p) => p.id === playerId).commanderDamage;
}

export function setMenuItem(state, data) {
    return {
        ...state,
        selectedMenuItem: data
    }
}

export function setMenuOpen(state, data) {
    return {
        ...state,
        menuOpen: data
    }
}

export function resetLife(state) {
    return {
        ...state,
        players: state.players.map((player) => (
            {...player, life: state.settings.startingLife, partner: false, commanderDamage: {}, counters: {}}
        ))
    }
}

export function getPlayerRows({players}) {
    const length = players.length;
    switch (length) {
        case 2:
            return [
                {players: players.slice(0, 1), type: 'bottom'},
                {players: players.slice(1, 2), type: 'bottom'}
            ];
        case 3:
            return [
                {players: players.slice(0, 2), type: 'half'},
                {players: players.slice(2, 3), type: 'bottom'}
            ];
        case 4:
            return [
                {players: players.slice(0, 2), type: 'half'},
                {players: players.slice(2, 4), type: 'half'}
            ];
        case 5:
            return [
                {players: players.slice(0, 2), type: 'half'},
                {players: players.slice(2, 4), type: 'half'},
                {players: players.slice(4, 5), type: 'bottom'}
            ];
        case 6:
            return [
                {players: players.slice(0, 1), type: 'top'},
                {players: players.slice(1, 3), type: 'half'},
                {players: players.slice(3, 5), type: 'half'},
                {players: players.slice(5, 6), type: 'bottom'}
            ];
        default:
            return [
                {players: players.slice(0, 1), type: 'bottom'},
                {players: players.slice(1, 2), type: 'bottom'}
            ];
    }
}

export function switchTheme(state, player) {
    const playerThemeIndex = playerThemes
        .indexOf(state.players.find((p) => p.id === player.id).theme);
    const shouldStartOver = playerThemeIndex === playerThemes.length - 1
    return updatePlayer(state, player, {
        theme: shouldStartOver ? playerThemes[0] : playerThemes[playerThemeIndex + 1]
    });
}

export function configureSeat(state, {id, theme, partner}) {
    const player = state.players.find(p => p.id === id);
    if (!player) return state;
    if (theme && playerThemes.includes(theme)) return updatePlayer(state, player, {theme});
    if (typeof partner !== 'boolean') return state;
    if (!partner && state.players.some(p => p.commanderDamage[id + ':2'] > 0)) return state;
    return updatePlayer(state, player, {partner});
}

export function setStartingLife(state, life) {
    if (!Number.isSafeInteger(life) || life <= 0) return state;
    return resetLife({...state, settings: {...state.settings, startingLife: life}});
}

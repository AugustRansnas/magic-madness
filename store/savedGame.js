import {File, Paths} from 'expo-file-system';
import {createInitialState, getDefaultTheme} from './core';
import {isPlayerCounter} from '../constants/playerCounters';

const slots = [0, 1].map(i => new File(Paths.document, 'game-v1-' + i + '.json'));
let revision = 0;

function validCounters(counters) {
    return counters === undefined || (counters !== null && typeof counters === 'object' &&
        !Array.isArray(counters) && Object.entries(counters).every(([key, value]) =>
            isPlayerCounter(key) && Number.isSafeInteger(value) && value >= 0));
}

export function decodeGame(text) {
    const record = JSON.parse(text);
    const {players, startingLife} = record;
    if (record.version !== 1 || !Number.isSafeInteger(record.revision) || record.revision < 1 ||
        !Number.isSafeInteger(startingLife) || startingLife < 1 ||
        !Array.isArray(players) || players.length < 2 || players.length > 6) return null;
    const valid = players.every((p, index) => p?.id === index + 1 && Number.isSafeInteger(p.life) &&
        typeof p.partner === 'boolean' && validCounters(p.counters) &&
        p.commanderDamage && typeof p.commanderDamage === 'object' && !Array.isArray(p.commanderDamage) &&
        Object.entries(p.commanderDamage).every(([key, n]) => {
            const [seat] = key.split(':');
            const source = players[Number(seat) - 1];
            return source && (key === String(source.id) || (source.partner && key === source.id + ':2')) &&
                Number.isInteger(n) && n >= 0 && n <= 21;
        }));
    if (!valid) return null;
    return {
        ...record,
        players: players.map(p => ({...p, counters: p.counters ?? {}, theme: getDefaultTheme(p.id, players.length)})),
    };
}

export function restoreGame() {
    const initial = createInitialState();
    let latest;
    for (const file of slots) {
        try {
            const record = file.exists && decodeGame(file.textSync());
            if (record && (!latest || record.revision > latest.revision)) latest = record;
        } catch { /* The other slot may still hold an intact save. */ }
    }
    if (!latest) return initial;
    revision = latest.revision;
    return {...initial, players: latest.players, settings: {...initial.settings, startingLife: latest.startingLife}};
}

export function saveGame(state) {
    const next = revision + 1;
    const file = slots[next % 2];
    if (!file.exists) file.create();
    file.writeSync(JSON.stringify({version: 1, revision: next, players: state.players, startingLife: state.settings.startingLife}));
    revision = next;
}

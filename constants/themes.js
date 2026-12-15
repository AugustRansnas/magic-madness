export const rgbaThemes = {
    MOUNTAIN: '#a62a36',
    ISLAND: '#1c54a1',
    SWAMP: '#25242c',
    FOREST: '#126949',
    PLAINS: '#cddee3',
    GOLD: '#956313',
};

export const silverSeatInk = "#141d23";

// Red, blue, black, green, silver, gold, in the same order as the Free palette.
export const premiumSeatColors = ["#f03a48", "#347ff0", "#292535", "#1bb977", "#e4f4fa", "#ffc052"];

const threeSeatColorOrder = [0, 2, 1];
// Keep the same two pairs as the full-width green and gold seats are added.
const pairedSeatColorOrder = [4, 2, 0, 1, 3];
const sixSeatColorOrder = [5, ...pairedSeatColorOrder];

export function getSeatColorIndex(id, seatCount) {
    if (seatCount === 6) return sixSeatColorOrder[id - 1];
    if (seatCount >= 4) return pairedSeatColorOrder[id - 1] ?? id - 1;
    if (seatCount === 3) return threeSeatColorOrder[id - 1] ?? id - 1;
    return id - 1;
}

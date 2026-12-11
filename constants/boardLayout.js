const rotations = {
    2: {1: 180, 2: 0},
    3: {1: 90, 2: -90, 3: 0},
    4: {1: 90, 2: -90, 3: 90, 4: -90},
    5: {1: 90, 2: -90, 3: 90, 4: -90, 5: 0},
    6: {1: 180, 2: 90, 3: -90, 4: 90, 5: -90, 6: 0}
};


export function calculateRotation(numberOfPlayers, id) {
    return rotations[numberOfPlayers][id];
}

export function getRowHeight(numPlayers, rowType) {
    switch (numPlayers) {
        case 2: case 3: case 4:
            return "50%";
        case 5:
            return rowType === 'bottom' ? "30%" : "35%";
        case 6:
            return (rowType === 'top' || rowType === 'bottom') ? "20%" : "30%";
        default:
            return "50%";
    }
}

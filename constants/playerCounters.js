export const playerCounters = [
    {key: "poison", label: "Poison"},
    {key: "energy", label: "Energy"},
    {key: "experience", label: "Experience"},
];

export function isPlayerCounter(key) {
    return playerCounters.some(counter => counter.key === key);
}

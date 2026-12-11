import {useEffect, useRef, useState} from "react";

const visibleDuration = 1750;

export default function useRecentAdjustment(source) {
    const [recent, setRecent] = useState(null);
    const timer = useRef(null);

    useEffect(() => () => clearTimeout(timer.current), []);

    function record(amount) {
        clearTimeout(timer.current);
        setRecent(previous => ({
            source,
            amount: (previous && previous.source === source ? previous.amount : 0) + amount,
        }));
        timer.current = setTimeout(() => setRecent(null), visibleDuration);
    }

    return [recent && recent.source === source ? recent.amount : null, record];
}

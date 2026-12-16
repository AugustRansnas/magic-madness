import {useEffect, useRef, useState} from "react";
import {AccessibilityInfo, Animated, Easing} from "react-native";
import {impactAsync, ImpactFeedbackStyle} from "expo-haptics";

const sweepTimes = [0, 55, 120, 195, 280, 375, 490, 630, 790, 975];
const settleTime = 1190;
const traceDuration = 520;
const winnerHold = 1600;

export default function useSeatHighlight(draw) {
    const [highlight, setHighlight] = useState(null);
    const [opacity] = useState(() => new Animated.Value(1));
    const [trace] = useState(() => new Animated.Value(0));
    const announced = useRef(null);

    useEffect(() => {
        if (!draw) return;
        const {id, order, winner, animate} = draw;
        const timers = [];
        let traceAnimation;
        let fade;
        opacity.setValue(1);

        function clearHighlight() {
            setHighlight(current => current?.id === id ? null : current);
        }

        function settle() {
            trace.setValue(animate ? 0 : 1);
            setHighlight({id, seatId: winner, opacity, trace});
            if (announced.current !== id) {
                AccessibilityInfo.announceForAccessibility("Seat " + winner + " starts");
                impactAsync(ImpactFeedbackStyle.Medium).catch(() => {});
                announced.current = id;
            }
            if (animate) {
                traceAnimation = Animated.timing(trace, {
                    toValue: 1, duration: traceDuration, easing: Easing.linear, useNativeDriver: true, isInteraction: false,
                });
                traceAnimation.start();
                fade = Animated.timing(opacity, {
                    toValue: 0, delay: traceDuration + winnerHold, duration: 480, useNativeDriver: true, isInteraction: false,
                });
                fade.start(({finished}) => { if (finished) clearHighlight(); });
            } else {
                timers.push(setTimeout(clearHighlight, winnerHold));
            }
        }

        if (animate) {
            const last = order.indexOf(winner);
            const first = (last + order.length - sweepTimes.length % order.length) % order.length;
            sweepTimes.forEach((time, step) => {
                const seatId = order[(first + step) % order.length];
                timers.push(setTimeout(() => setHighlight({id, seatId, opacity}), time));
            });
            timers.push(setTimeout(settle, settleTime));
        } else {
            settle();
        }

        return () => {
            timers.forEach(clearTimeout);
            traceAnimation?.stop();
            fade?.stop();
        };
    }, [draw, opacity, trace]);

    return draw && highlight?.id === draw.id ? highlight : null;
}

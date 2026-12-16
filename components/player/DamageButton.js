import React, {useEffect, useRef} from "react";
import {Pressable, StyleSheet} from "react-native";
import {impactAsync, ImpactFeedbackStyle} from "expo-haptics";
import ExoText from "../buildingblocks/ExoText";

const repeatDelay = 500;
const followUpDelay = 65;

export default function DamageButton({label, symbol, onAdjust, textStyle, style, disabled}) {
    const interval = useRef(null);
    const followUp = useRef(null);
    const held = useRef(false);
    const latestAdjust = useRef(onAdjust);
    latestAdjust.current = onAdjust;

    function stopRepeat() {
        clearInterval(interval.current);
        interval.current = null;
    }

    useEffect(() => () => {
        stopRepeat();
        clearTimeout(followUp.current);
    }, []);

    function adjust(amount) {
        if (latestAdjust.current(amount) === false) return;
        clearTimeout(followUp.current);
        impactAsync(ImpactFeedbackStyle.Heavy).catch(() => {});
        followUp.current = setTimeout(() => {
            const style = amount === 10 ? ImpactFeedbackStyle.Heavy : ImpactFeedbackStyle.Medium;
            impactAsync(style).catch(() => {});
        }, followUpDelay);
    }

    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={label}
            disabled={disabled}
            style={({pressed}) => [styles.half, style, pressed && styles.highlight]}
            onPressIn={() => { held.current = false; }}
            onPressOut={stopRepeat}
            onLongPress={() => {
                stopRepeat();
                held.current = true;
                adjust(10);
                interval.current = setInterval(() => adjust(10), repeatDelay);
            }}
            onPress={() => { if (!held.current) adjust(1); }}
        >
            <ExoText style={textStyle}>{symbol}</ExoText>
        </Pressable>
    );
}

const styles = StyleSheet.create({
    half: {
        flex: 1,
        alignSelf: "stretch",
        alignItems: "center",
        justifyContent: "center"
    },
    highlight: {backgroundColor: "rgba(255, 255, 255, 0.30)"}
});

import React, {useEffect, useMemo, useRef, useState} from "react";
import {AccessibilityInfo, Animated, Easing, StyleSheet, Text, View} from "react-native";
import Svg, {Path, Polygon} from "react-native-svg";

const dieShapes = {
    4: ["16,2 30,28 2,28", "M16 2v19L2 28m14-7 14 7"],
    6: ["16,2 29,9 29,23 16,30 3,23 3,9", "M3 9l13 7 13-7M16 16v14"],
    8: ["16,2 28,16 16,30 4,16", "M16 2v28M4 16h24"],
    10: ["16,2 28,12 25,22 16,30 7,22 4,12", "M16 2l6 15-6 13-6-13zM4 12l6 5m12 0 6-5"],
    12: ["16,2 29,11 24,27 8,27 3,11", "M16 8l8 6-3 9H11l-3-9zm0 0V2m8 12 5-3m-8 12 3 4m-13-4-3 4m0-13-5-3"],
    20: ["16,2 29,9 29,23 16,30 3,23 3,9", "M16 2 7 22h18zM3 9l4 13 9 8 9-8 4-13"],
};

const faceChangeTimes = [55, 115, 185, 270, 370, 490, 630];
const rollDuration = 770;
const resultHold = 1500;
const dieSize = 100;

export const roll = sides => 1 + Math.floor(Math.random() * sides);

export function Die({sides, size = 30, featured = false}) {
    const [outline, edges] = dieShapes[sides];
    return (
        <Svg width={size} height={size} viewBox="0 0 32 32" accessible={false}>
            <Polygon points={outline} fill={featured ? "#18383f" : "#3a414b"} stroke="#d8dce4"
                strokeWidth={featured ? 0.8 : 1.5}/>
            <Path d={edges} stroke={featured ? "#537b83" : "#d8dce4"}
                strokeWidth={featured ? 0.55 : 1.2} fill="none"/>
        </Svg>
    );
}

export default function DiceRoll({sides, value, animate}) {
    const [face, setFace] = useState(() => animate ? roll(sides) : value);
    const [settled, setSettled] = useState(!animate);
    const [visible, setVisible] = useState(true);
    const tumble = useRef(new Animated.Value(animate ? 0 : 1)).current;
    const exit = useRef(new Animated.Value(0)).current;
    const announced = useRef(false);
    const motionStyle = useMemo(() => ({
        opacity: exit.interpolate({inputRange: [0, 1], outputRange: [1, 0]}),
        transform: [
            {translateX: tumble.interpolate({inputRange: [0, 0.28, 0.56, 0.78, 1], outputRange: [-42, -12, 14, -4, 0]})},
            {translateY: Animated.add(
                tumble.interpolate({inputRange: [0, 0.24, 0.44, 0.63, 0.8, 0.9, 1], outputRange: [-6, -23, 10, -5, 14, 8, 12]}),
                exit.interpolate({inputRange: [0, 1], outputRange: [0, 28]}),
            )},
        ],
    }), [exit, tumble]);
    const dieStyle = useMemo(() => ({
        transform: [
            {rotate: tumble.interpolate({inputRange: [0, 0.32, 0.62, 0.85, 1], outputRange: ["-52deg", "202deg", "319deg", "368deg", "360deg"]})},
            {scaleX: tumble.interpolate({inputRange: [0, 0.24, 0.46, 0.67, 1], outputRange: [0.78, 0.63, 1, 0.85, 1]})},
        ],
    }), [tumble]);

    useEffect(() => {
        if (!animate) return;
        const faceTimers = faceChangeTimes.map(time => setTimeout(() => {
            const step = roll(sides - 1);
            setFace(previous => 1 + (previous - 1 + step) % sides);
        }, time));
        const animation = Animated.timing(tumble, {
            toValue: 1, duration: rollDuration, easing: Easing.linear, useNativeDriver: true, isInteraction: false,
        });
        animation.start(({finished}) => {
            if (!finished) return;
            faceTimers.forEach(clearTimeout);
            setFace(value);
            setSettled(true);
        });
        return () => {
            faceTimers.forEach(clearTimeout);
            animation.stop();
        };
    }, [animate, sides, tumble, value]);

    useEffect(() => {
        if (!settled) return;
        if (!announced.current) {
            AccessibilityInfo.announceForAccessibility(`d${sides} rolled ${value}`);
            announced.current = true;
        }
        if (!animate) {
            const timer = setTimeout(() => setVisible(false), resultHold);
            return () => clearTimeout(timer);
        }
        const animation = Animated.timing(exit, {
            toValue: 1, delay: resultHold, duration: 300, useNativeDriver: true, isInteraction: false,
        });
        animation.start(({finished}) => {
            if (finished) setVisible(false);
        });
        return () => animation.stop();
    }, [animate, exit, settled, sides, value]);

    if (!visible) return null;

    return (
        <Animated.View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
            style={[styles.roll, motionStyle]}>
            <View style={styles.face}>
                <Animated.View style={dieStyle}>
                    <Die sides={sides} size={dieSize} featured/>
                </Animated.View>
                <View style={styles.faceLabel}>
                    <Text style={[styles.number, sides === 4 && styles.triangleNumber]}>{face}</Text>
                </View>
            </View>
            <Text style={styles.detail}>d{sides}</Text>
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    roll: {alignItems: "center"},
    face: {width: dieSize, height: dieSize},
    faceLabel: {...StyleSheet.absoluteFill, alignItems: "center", justifyContent: "center"},
    number: {
        color: "#f3fcff",
        fontFamily: "Exo_400Regular",
        fontSize: 33,
        fontVariant: ["tabular-nums"],
        textShadowColor: "#07181c",
        textShadowRadius: 4,
        textShadowOffset: {width: 0, height: 1},
    },
    triangleNumber: {marginTop: 16},
    detail: {
        marginTop: 2,
        color: "#eaf3f4",
        backgroundColor: "#20242b",
        paddingHorizontal: 7,
        paddingVertical: 2,
        borderRadius: 4,
        fontFamily: "Exo_400Regular",
        fontSize: 12,
    },
});

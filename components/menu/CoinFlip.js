import React, {useEffect, useMemo, useRef, useState} from "react";
import {AccessibilityInfo, Animated, Easing, StyleSheet, Text, View} from "react-native";

const flipDuration = 820;
const resultHold = 1500;
const coinSize = 78;
const faceSwitches = [0, 0.075, 0.085, 0.24, 0.25, 0.415, 0.425, 0.615, 0.625, 0.845, 0.855, 1];
const finalFaceVisibility = [0, 0, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1];
const otherFaceVisibility = finalFaceVisibility.map(value => 1 - value);

export default function CoinFlip({heads, animate}) {
    const outcome = heads ? "Heads" : "Tails";
    const [settled, setSettled] = useState(!animate);
    const [visible, setVisible] = useState(true);
    const [flip] = useState(() => new Animated.Value(animate ? 0 : 1));
    const [exit] = useState(() => new Animated.Value(0));
    const announced = useRef(false);

    useEffect(() => {
        let holdTimer;
        const toss = Animated.timing(flip, {
            toValue: 1, duration: flipDuration, easing: Easing.linear, useNativeDriver: true, isInteraction: false,
        });
        const fade = Animated.timing(exit, {
            toValue: 1, delay: resultHold, duration: 300, useNativeDriver: true, isInteraction: false,
        });

        function settle() {
            setSettled(true);
            if (!announced.current) {
                AccessibilityInfo.announceForAccessibility(outcome);
                announced.current = true;
            }
            if (animate) {
                fade.start(({finished}) => { if (finished) setVisible(false); });
            } else {
                holdTimer = setTimeout(() => setVisible(false), resultHold);
            }
        }

        if (animate) toss.start(({finished}) => { if (finished) settle(); });
        else settle();

        return () => {
            clearTimeout(holdTimer);
            toss.stop();
            fade.stop();
        };
    }, [animate, exit, flip, outcome]);

    const motion = useMemo(() => ({
        opacity: exit.interpolate({inputRange: [0, 1], outputRange: [1, 0]}),
        transform: [{translateY: Animated.add(
            flip.interpolate({inputRange: [0, 0.3, 0.72, 0.86, 0.94, 1], outputRange: [12, -23, 12, 4, 14, 12]}),
            exit.interpolate({inputRange: [0, 1], outputRange: [0, 25]}),
        )}],
    }), [exit, flip]);
    const tossStyle = useMemo(() => ({
        transform: [
            {rotate: flip.interpolate({inputRange: [0, 0.32, 0.68, 0.88, 1], outputRange: ["-17deg", "16deg", "-9deg", "5deg", "0deg"]})},
            {scaleX: flip.interpolate({
                inputRange: [0, 0.08, 0.16, 0.245, 0.33, 0.42, 0.51, 0.62, 0.72, 0.85, 1],
                outputRange: [1, 0.06, 1, 0.06, 1, 0.06, 1, 0.06, 1, 0.06, 1],
            })},
        ],
    }), [flip]);
    const faces = useMemo(() => ({
        heads: flip.interpolate({inputRange: faceSwitches, outputRange: heads ? finalFaceVisibility : otherFaceVisibility}),
        tails: flip.interpolate({inputRange: faceSwitches, outputRange: heads ? otherFaceVisibility : finalFaceVisibility}),
    }), [flip, heads]);

    if (!visible) return null;

    return (
        <Animated.View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
            style={[styles.result, motion]}>
            <Animated.View style={[styles.coin, tossStyle]}>
                <Animated.View style={[styles.face, {opacity: faces.heads}]}>
                    <View style={styles.rim}>
                        <Text style={styles.mark}>H</Text>
                    </View>
                </Animated.View>
                <Animated.View style={[styles.face, styles.reverse, {opacity: faces.tails}]}>
                    <View style={styles.rim}>
                        <Text style={styles.mark}>T</Text>
                    </View>
                </Animated.View>
            </Animated.View>
            {settled && <Text style={styles.detail}>{outcome}</Text>}
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    result: {alignItems: "center"},
    coin: {width: coinSize, height: coinSize},
    face: {
        ...StyleSheet.absoluteFill,
        backgroundColor: "#906731",
        borderColor: "#ebc780",
        borderWidth: 3,
        borderRadius: coinSize / 2,
        alignItems: "center",
        justifyContent: "center",
    },
    reverse: {backgroundColor: "#77572f"},
    rim: {
        width: 61,
        height: 61,
        borderRadius: 30.5,
        borderWidth: 1,
        borderColor: "#d8ae68",
        alignItems: "center",
        justifyContent: "center",
    },
    mark: {color: "#f7e1b4", fontFamily: "Exo_400Regular", fontSize: 33, lineHeight: 40},
    detail: {
        marginTop: 6,
        color: "#f7e1b4",
        backgroundColor: "#20242b",
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 4,
        fontFamily: "Exo_400Regular",
        fontSize: 13,
    },
});

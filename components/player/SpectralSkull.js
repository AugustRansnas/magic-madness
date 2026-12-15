import React, {useEffect, useMemo, useState} from "react";
import {AccessibilityInfo, Animated, Easing, Image, StyleSheet, View} from "react-native";
import {Asset} from "expo-asset";

const artwork = require("../../assets/spectral-skull.png");
const mist = require("../../assets/spectral-mist.png");
const curledMist = require("../../assets/spectral-mist-curl.png");
const mistCycleDuration = 4400;
const puffEnd = 0.84;

export function preloadSpectralSkull() {
    return Asset.loadAsync([artwork, mist, curledMist]);
}

function MistWisp({
    phase, size, drift, opacity, startOffset = 0, spread = 1, rise = 1, sway = 0,
    direction = "up", fadeIn = 0.22, fadeOut = 1,
}) {
    const extent = size * 0.72;
    const horizontal = direction === "left" || direction === "right";
    const downward = direction === "down";
    const travelSign = downward || direction === "right" ? 1 : -1;
    const origin = horizontal ? 0.29 * travelSign : downward ? 0.11 : -0.20;
    const distance = rise * (horizontal ? 0.60 : 1);
    const across = phase.interpolate({
        inputRange: [0, 0.45, 1],
        outputRange: [startOffset, startOffset + 0.45 * drift + sway, startOffset + drift].map(value => value * size),
    });
    const along = phase.interpolate({
        inputRange: [0, 0.38, 1],
        outputRange: [0.035, 0.29 * distance, 0.80 * distance]
            .map(value => (origin + travelSign * value) * size),
    });

    return (
        <Animated.View style={[styles.wisp, {
            width: extent,
            height: extent,
            marginLeft: -extent / 2,
            marginTop: -extent / 2,
            opacity: phase.interpolate({
                inputRange: [0, fadeIn, 0.59, fadeOut],
                outputRange: [0, opacity, opacity * 0.65, 0],
                extrapolate: "clamp",
            }),
            transform: [
                {translateX: horizontal ? along : across},
                {translateY: horizontal ? across : along},
                {rotate: horizontal ? travelSign * 90 + "deg" : "0deg"},
                {scale: phase.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.50, 1.18],
                })},
                {scaleX: drift < 0 ? spread : -spread},
                {scaleY: downward ? -1 : 1},
            ],
        }]}>
            <Animated.Image source={mist} accessible={false} resizeMode="contain" fadeDuration={0}
                style={[styles.mistShape, {opacity: phase.interpolate({
                    inputRange: [0, 0.20, 0.46, 0.70, 1],
                    outputRange: [1, 0.90, 0.20, 0.46, 0.15],
                })}]}/>
            <Animated.Image source={curledMist} accessible={false} resizeMode="contain" fadeDuration={0}
                style={[styles.mistShape, {opacity: phase.interpolate({
                    inputRange: [0, 0.20, 0.46, 0.70, 1],
                    outputRange: [0, 0.08, 0.57, 0.35, 0.68],
                })}]}/>
        </Animated.View>
    );
}

function samplePuff() {
    return {
        duration: 3200 + Math.round(Math.random() * 2400),
        delay: Math.round(Math.random() * 250),
        drift: 0.67 + Math.random() * 0.55,
        rise: 0.80 + Math.random() * 0.36,
        opacity: 0.63 + Math.random() * 0.45,
        sway: (Math.random() - 0.5) * 0.12,
    };
}

function AnimatedWisp({size, startOffset, drift, opacity, direction, spread}) {
    const [phase] = useState(() => new Animated.Value(0));
    const [puff, setPuff] = useState(samplePuff);

    useEffect(() => {
        let active = true;
        // Both ends are transparent, so the next puff can change paths cleanly.
        phase.setValue(0);
        const animation = Animated.timing(phase, {
            toValue: puffEnd,
            duration: Math.round(puff.duration * 1.3 * puffEnd),
            delay: puff.delay,
            easing: Easing.linear,
            useNativeDriver: true,
            isInteraction: false,
        });
        animation.start(({finished}) => {
            if (active && finished) setPuff(samplePuff());
        });
        return () => {
            active = false;
            animation.stop();
        };
    }, [phase, puff]);

    return <MistWisp phase={phase} size={size} startOffset={startOffset} drift={drift * puff.drift} spread={spread}
        opacity={opacity * puff.opacity} rise={puff.rise} sway={puff.sway} direction={direction}
        fadeIn={0.14} fadeOut={puffEnd}/>;
}

export default function SpectralSkull({style}) {
    const [size, setSize] = useState(0);
    const [reduceMotion, setReduceMotion] = useState(true);
    const [phase] = useState(() => new Animated.Value(0));
    const [phaseOffset] = useState(() => Math.random());
    const plumePhase = useMemo(
        () => Animated.modulo(Animated.add(phase, phaseOffset), 1),
        [phase, phaseOffset],
    );

    useEffect(() => {
        let subscribed = true;
        const listener = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduceMotion);
        AccessibilityInfo.isReduceMotionEnabled().then(enabled => {
            if (subscribed) setReduceMotion(enabled);
        }).catch(() => {});

        return () => {
            subscribed = false;
            listener.remove();
        };
    }, []);

    useEffect(() => {
        if (reduceMotion || size <= 0) return;

        phase.setValue(0);
        const animation = Animated.loop(Animated.timing(phase, {
            toValue: 1,
            duration: mistCycleDuration,
            easing: Easing.linear,
            useNativeDriver: true,
            isInteraction: false,
        }));
        animation.start();
        return () => animation.stop();
    }, [phase, reduceMotion, size]);

    return (
        <View pointerEvents="none" style={styles.overlay}>
            <View style={[styles.artworkFrame, style]} onLayout={({nativeEvent: {layout}}) => {
                setSize(Math.min(layout.width, layout.height));
            }}>
                <Image testID="spectral-skull" accessible={false} source={artwork} resizeMode="contain" fadeDuration={0}
                    style={styles.artwork}/>
                {!reduceMotion && size > 0 && (
                    <>
                        <MistWisp phase={plumePhase} size={size} drift={-0.34} opacity={0.40} spread={1.65} rise={0.65}/>
                        <AnimatedWisp size={size} startOffset={-0.09} drift={-0.12} opacity={0.41} spread={0.68} direction="left"/>
                        <AnimatedWisp size={size} startOffset={0.05} drift={0.12} opacity={0.41} spread={0.68} direction="right"/>
                        <AnimatedWisp size={size} startOffset={-0.17} drift={-0.18} opacity={0.82} direction="down"/>
                        <AnimatedWisp size={size} startOffset={0.17} drift={0.17} opacity={0.56} direction="down"/>
                        <AnimatedWisp size={size} startOffset={-0.17} drift={-0.18} opacity={0.82}/>
                        <AnimatedWisp size={size} startOffset={0.17} drift={0.17} opacity={0.56}/>
                    </>
                )}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    overlay: {
        ...StyleSheet.absoluteFill,
        alignItems: "center",
        justifyContent: "center",
    },
    artworkFrame: {
        width: "72%",
        height: "72%",
    },
    artwork: {
        width: "100%",
        height: "100%",
    },
    mistShape: {
        position: "absolute",
        left: 0,
        top: 0,
        width: "100%",
        height: "100%",
    },
    wisp: {
        position: "absolute",
        left: "50%",
        top: "50%",
    },
});

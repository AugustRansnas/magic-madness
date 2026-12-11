import React, {useEffect, useRef, useState} from "react";
import {AccessibilityInfo, Alert, Animated, Image, KeyboardAvoidingView, Platform, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View} from "react-native";
import {useStore} from "../../store/store";
import actions from "../../store/actions";

import Svg, {Path, Polygon} from "react-native-svg";
import SeatsIcon from "../../assets/number-of-players.svg";
import ResetIcon from "../../assets/reset.svg";
import DiceIcon from "../../assets/dice.svg";

const stripInk = "#e4e6eb";
const stripAccent = "#9098a5";
const openLogoLift = 28;

const dice = [4, 6, 8, 20, 10, 12];
const dieShapes = {
    4: ["16,2 30,28 2,28", "M16 2v19L2 28m14-7 14 7"],
    6: ["16,2 29,9 29,23 16,30 3,23 3,9", "M3 9l13 7 13-7M16 16v14"],
    8: ["16,2 28,16 16,30 4,16", "M16 2v28M4 16h24"],
    10: ["16,2 28,12 25,22 16,30 7,22 4,12", "M16 2l6 15-6 13-6-13zM4 12l6 5m12 0 6-5"],
    12: ["16,2 29,11 24,27 8,27 3,11", "M16 8l8 6-3 9H11l-3-9zm0 0V2m8 12 5-3m-8 12 3 4m-13-4-3 4m0-13-5-3"],
    20: ["16,2 29,9 29,23 16,30 3,23 3,9", "M16 2 7 22h18zM3 9l4 13 9 8 9-8 4-13"],
};

function Die({sides}) {
    const [outline, edges] = dieShapes[sides];
    return <Svg width={30} height={30} viewBox="0 0 32 32">
        <Polygon points={outline} fill="#3a414b" stroke="#d8dce4" strokeWidth={1.5}/>
        <Path d={edges} stroke="#d8dce4" strokeWidth={1.2} fill="none"/>
    </Svg>;
}

const roll = sides => 1 + Math.floor(Math.random() * sides);

function Choice({label, selected, onPress, disabled, icon, strip, accessibilityLabel = label}) {
    return <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel} accessibilityState={{selected: !!selected, disabled: !!disabled}}
        disabled={disabled} onPress={onPress}
        style={({pressed}) => [styles.choice, strip && styles.stripChoice, selected && styles.selected, selected && strip && styles.stripSelected, {opacity: pressed || disabled ? 0.6 : 1}]}>
        {icon}<Text style={[styles.label, strip && styles.stripLabel]}>{label}</Text>
    </Pressable>;
}

export default function Menu({children}) {
    const {state, dispatch} = useStore();
    const [bar, setBar] = useState(null);
    const [customLifeOpen, setCustomLifeOpen] = useState(false);
    const [life, setLife] = useState("40");
    const [result, setResult] = useState(null);
    const opening = useRef(new Animated.Value(0)).current;
    const isOpen = Boolean(bar);
    useEffect(() => {
        const animation = Animated.timing(opening, {toValue: isOpen ? 1 : 0, duration: 230, useNativeDriver: false});
        animation.start();
        return () => animation.stop();
    }, [isOpen, opening]);
    const isFivePlayerLayout = state.players.length === 5;
    const split = useRef(new Animated.Value(isFivePlayerLayout ? 0.7 : 0.5)).current;
    useEffect(() => {
        const animation = Animated.timing(split, {toValue: isFivePlayerLayout ? 0.7 : 0.5, duration: 280, useNativeDriver: false});
        animation.start();
        return () => animation.stop();
    }, [isFivePlayerLayout, split]);
    const logoTop = split.interpolate({inputRange: [0.5, 0.7], outputRange: ["50%", "70%"]});
    const logoOffset = Animated.add(-45, Animated.multiply(opening, Animated.add(-openLogoLift, Animated.multiply(-76, split))));

    const motion = useRef(new Animated.Value(0)).current;
    useEffect(() => () => motion.stopAnimation(), [motion]);
    function showResult(value) {
        motion.stopAnimation();
        motion.setValue(0);
        setResult(value);
        AccessibilityInfo.announceForAccessibility(value.text);
        Animated.timing(motion, {toValue: 1, duration: 1600, useNativeDriver: true}).start();
    }
    const validLife = /^\d+$/.test(life) && Number.isSafeInteger(Number(life)) && Number(life) > 0;
    function openCustomLife() {
        setLife(String(state.settings.startingLife));
        setCustomLifeOpen(true);
    }
    function restart() {
        Alert.alert("Restart game?", "Reset all seats to " + state.settings.startingLife + " life and clear commander damage and partners.", [
            {text: "Cancel", style: "cancel"},
            {text: "Restart", style: "destructive", onPress: () => {
                dispatch({type: actions.RESET_LIFE});
                setBar(null);
                setResult(null);
            }}
        ]);
    }

    function changeSeatCount(count) {
        dispatch({type: actions.SET_NUMBER_OF_PLAYERS, data: count});
        setBar(null);
        setResult(null);
    }

    function saveStartingLife(value) {
        dispatch({type: actions.SET_STARTING_LIFE, data: value});
        setCustomLifeOpen(false);
        setBar(null);
        setResult(null);
    }

    function togglePremium() {
        dispatch({type: actions.TOGGLE_BACKGROUND_ANIMATION});
        setBar(null);
        setResult(null);
    }

    function pickSeat() {
        const picked = state.players[roll(state.players.length) - 1];
        showResult({text: "Seat " + picked.id + " starts", color: picked.theme});
    }
    function toggleMenu() {
        setBar(bar ? null : "main");
        setResult(null);
    }
    const strip = (
            <Animated.View pointerEvents={isOpen ? "auto" : "none"} style={[styles.bar, {height: opening.interpolate({inputRange: [0, 1], outputRange: [0, 76]})}]}>
              <ScrollView key={bar} horizontal showsHorizontalScrollIndicator contentContainerStyle={styles.barItems}>
                {bar === "main" && <>
                    <Choice strip label="Seats" icon={<SeatsIcon width={28} height={28} color={stripInk}/>} onPress={() => setBar("seats")}/>
                    <Choice strip label="Restart" icon={<ResetIcon width={28} height={28} color={stripInk}/>} onPress={restart}/>
                    <Choice strip label="Starting life" icon={<Text style={styles.lifeIcon}>♥</Text>} onPress={() => setBar("life")}/>
                    <Choice strip label="Dice" icon={<DiceIcon width={28} height={28} color={stripInk}/>} onPress={() => setBar("dice")}/>
                    <Choice strip label="Premium"
                        accessibilityLabel={state.settings.backgroundAnimationEnabled ? "Disable premium preview" : "Enable premium preview"}
                        selected={state.settings.backgroundAnimationEnabled}
                        icon={<Text style={styles.lifeIcon}>{state.settings.backgroundAnimationEnabled ? "✦" : "✧"}</Text>}
                        onPress={togglePremium}/>
                </>}
                {bar === "seats" && <>
                    <Choice strip label="Back" onPress={() => setBar("main")}/>
                    {[2, 3, 4, 5, 6].map(count => <Choice strip key={count}
                        label={String(count)} accessibilityLabel={count + " seats"}
                        selected={state.players.length === count} onPress={() => changeSeatCount(count)}/>)}
                </>}
                {bar === "life" && <>
                    <Choice strip label="Back" onPress={() => setBar("main")}/>
                    {[20, 25, 30, 40].map(value => <Choice strip key={value}
                        label={String(value)} accessibilityLabel={value + " starting life"}
                        selected={state.settings.startingLife === value} onPress={() => saveStartingLife(value)}/>)}
                    <Choice strip label="Custom" selected={![20, 25, 30, 40].includes(state.settings.startingLife)}
                        onPress={openCustomLife}/>
                </>}
                {bar === "dice" && <>
                    <Choice strip label="Back" onPress={() => setBar("main")}/>
                    {dice.map(n => <Choice strip key={n} label={"d" + n} icon={<Die sides={n}/>}
                        onPress={() => showResult({text: String(roll(n)), detail: "d" + n})}/>)}
                    <Choice strip label="Coin" onPress={() => showResult({text: roll(2) === 1 ? "Heads" : "Tails"})}/>
                    <Choice strip label="Start seat" onPress={pickSeat}/>
                </>}
              </ScrollView>
            </Animated.View>
    );
    return <>
        {children(strip, split, Animated.subtract(1, split))}
        <Animated.View pointerEvents="box-none" style={[styles.anchor, {
            top: logoTop,
            transform: [{translateY: logoOffset}],
        }]}>
            <Pressable accessibilityRole="button" accessibilityLabel={bar ? "Close table menu" : "Open table menu"}
                onPress={toggleMenu} style={styles.logo}>
                <Image source={require("../../assets/test-menu-button-3.png")} style={styles.logoImage}/>
            </Pressable>
            {result && bar === "dice" && <Animated.View pointerEvents="none" style={[styles.float, result.color && {backgroundColor: result.color}, {
                opacity: motion.interpolate({inputRange: [0, 0.65, 1], outputRange: [1, 1, 0]}),
                transform: [{translateY: motion.interpolate({inputRange: [0,1], outputRange: [0, 56]})}],
            }]}>
                {result.detail && <Text style={styles.label}>{result.detail}</Text>}
                <Text accessibilityLiveRegion="polite" style={styles.result}>{result.text}</Text>
            </Animated.View>}
        </Animated.View>
        <Modal visible={customLifeOpen} transparent animationType="fade" onRequestClose={() => setCustomLifeOpen(false)}>
            <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.scrim}>
                <ScrollView keyboardShouldPersistTaps="handled" style={styles.sheet} contentContainerStyle={styles.content}>
                    <View style={styles.header}>
                        <Text style={styles.title}>Custom life</Text>
                        <Choice label="Cancel" onPress={() => setCustomLifeOpen(false)}/>
                    </View>
                    <TextInput accessibilityLabel="Custom starting life" value={life} keyboardType="number-pad"
                        onChangeText={setLife} style={styles.input}/>
                    {!validLife && <Text style={styles.label}>Enter a positive whole number.</Text>}
                    <Choice label="Save starting life" onPress={() => saveStartingLife(Number(life))} disabled={!validLife}/>
                </ScrollView>
            </KeyboardAvoidingView>
        </Modal>
    </>;
}
const styles = StyleSheet.create({
    anchor: {left: 0, right: 0, alignItems: "center", position: "absolute", height: 90, zIndex: 5},
    logo: {width: 90, height: 90},
    logoImage: {width: 90, height: 90},
    bar: {backgroundColor: "#20242b", overflow: "hidden", flexShrink: 0, borderColor: "#383e47", borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth},
    barItems: {flexGrow: 1, flexDirection: "row", justifyContent: "space-evenly", alignItems: "center", gap: 8, paddingHorizontal: 10, paddingVertical: 5},
    float: {position: "absolute", top: 140 + openLogoLift, alignItems: "center", backgroundColor: "#20242b", borderRadius: 14, paddingHorizontal: 10, zIndex: 2},
    scrim: {flex: 1, justifyContent: "center", padding: 18, backgroundColor: "#000a"},
    sheet: {flexGrow: 0, maxHeight: "85%", borderRadius: 18, backgroundColor: "#1d2229", width: "100%", maxWidth: 520, alignSelf: "center"},
    content: {padding: 20, gap: 12},
    header: {flexDirection: "row", alignItems: "center", justifyContent: "space-between"},
    title: {fontFamily: "Exo_400Regular", fontSize: 28, color: "#fff"},
    choice: {minHeight: 44, minWidth: 44, justifyContent: "center", alignItems: "center", paddingHorizontal: 6, borderWidth: 2, borderColor: "transparent", backgroundColor: "#323943", borderRadius: 9},
    stripChoice: {backgroundColor: "transparent", paddingHorizontal: 5},
    lifeIcon: {color: stripInk, fontSize: 25, height: 28},
    stripSelected: {borderColor: stripAccent, backgroundColor: "#363c46"},
    stripLabel: {color: stripInk},
    selected: {borderColor: "#d8dce4"},
    label: {fontFamily: "Exo_400Regular", color: "#fff", fontSize: 15},
    input: {color: "#fff", borderBottomWidth: 1, borderColor: "#ad9d79", fontSize: 20, padding: 10},
    result: {fontFamily: "Exo_400Regular", fontSize: 34, color: "#fff", textAlign: "center", padding: 10, borderRadius: 8},
});

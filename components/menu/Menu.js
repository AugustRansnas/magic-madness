import React, {useEffect, useRef, useState} from "react";
import {AccessibilityInfo, Animated, Image, KeyboardAvoidingView, Platform, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View} from "react-native";
import {useStore} from "../../store/store";
import actions from "../../store/actions";
import {usePremium} from "../../store/premium/PremiumProvider";
import {products} from "../../store/premium/billing";
import {getPlayerRows} from "../../store/core";

import Svg, {Circle, Defs, RadialGradient, Stop} from "react-native-svg";
import SeatsIcon from "../../assets/number-of-players.svg";
import ResetIcon from "../../assets/reset.svg";
import DiceIcon from "../../assets/dice.svg";
import DiceRoll, {Die, roll} from "./DiceRoll";
import CoinFlip from "./CoinFlip";
import useSeatHighlight from "./useSeatHighlight";

const stripInk = "#e4e6eb";
const stripAccent = "#9098a5";
const premiumInk = "#5badaf";
const openLogoLift = 28;
const lensStuds = [
    {x: 50.5, y: 30},
    {x: 32.7, y: 60.3},
    {x: 67.8, y: 60.3},
];

const dice = [4, 6, 8, 20, 10, 12];

function Choice({label, selected, selectedInk, onPress, disabled, icon, strip, accessibilityLabel = label}) {
    return <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel} accessibilityState={{selected: !!selected, disabled: !!disabled}}
        disabled={disabled} onPress={onPress}
        style={({pressed}) => [
            styles.choice,
            strip && styles.stripChoice,
            selected && !selectedInk && (strip ? styles.stripSelected : styles.selected),
            {opacity: pressed || disabled ? 0.6 : 1},
        ]}>
        {icon}<Text style={[styles.label, strip && styles.stripLabel, selected && selectedInk && {color: selectedInk}]}>{label}</Text>
    </Pressable>;
}

function LensLight({opening}) {
    return (
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, {opacity: opening}]}>
            <Svg width="100%" height="100%" viewBox="0 0 100 100" accessible={false}>
                <Defs>
                    <RadialGradient id="lensStudGlow">
                        <Stop offset="0" stopColor="#cefaff" stopOpacity="0.95"/>
                        <Stop offset="0.23" stopColor="#82e5ee" stopOpacity="0.85"/>
                        <Stop offset="0.40" stopColor="#56d5e0" stopOpacity="0.30"/>
                        <Stop offset="1" stopColor="#56d5e0" stopOpacity="0"/>
                    </RadialGradient>
                </Defs>
                {lensStuds.map(({x, y}) => (
                    <Circle key={x} cx={x} cy={y} r={7.5} fill="url(#lensStudGlow)"/>
                ))}
            </Svg>
        </Animated.View>
    );
}

export default function Menu({children}) {
    const {state, dispatch} = useStore();
    const premium = usePremium();
    const [bar, setBar] = useState(null);
    const [premiumOpen, setPremiumOpen] = useState(false);
    const [customLifeOpen, setCustomLifeOpen] = useState(false);
    const [life, setLife] = useState("40");
    const [result, setResult] = useState(null);
    const [reduceMotion, setReduceMotion] = useState(true);
    const rollId = useRef(0);
    const seatHighlight = useSeatHighlight(result?.kind === "seat" ? result : null);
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

    useEffect(() => {
        let active = true;
        const subscription = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduceMotion);
        AccessibilityInfo.isReduceMotionEnabled().then(enabled => {
            if (active) setReduceMotion(enabled);
        }).catch(() => {});
        return () => {
            active = false;
            subscription.remove();
        };
    }, []);

    function rollDie(sides) {
        setResult({kind: "die", sides, value: roll(sides), animate: !reduceMotion, id: ++rollId.current});
    }

    function flipCoin() {
        setResult({kind: "coin", heads: roll(2) === 1, animate: !reduceMotion, id: ++rollId.current});
    }
    const validLife = /^\d+$/.test(life) && Number.isSafeInteger(Number(life)) && Number(life) > 0;
    function openCustomLife() {
        setLife(String(state.settings.startingLife));
        setCustomLifeOpen(true);
    }
    function restart() {
        dispatch({type: actions.RESET_LIFE});
        premium.finishGame();
        setBar(null);
        setResult(null);
    }

    function changeSeatCount(count) {
        if (count !== state.players.length) premium.finishGame();
        dispatch({type: actions.SET_NUMBER_OF_PLAYERS, data: count});
        setBar(null);
        setResult(null);
    }

    function saveStartingLife(value) {
        dispatch({type: actions.SET_STARTING_LIFE, data: value});
        premium.finishGame();
        setCustomLifeOpen(false);
        setBar(null);
        setResult(null);
    }

    function openPremium() {
        setBar(null);
        setResult(null);
        setPremiumOpen(true);
        if (premium.canUseStore) premium.loadCatalog().catch(() => {});
    }

    function pickSeat() {
        const rows = getPlayerRows(state).map(row => row.players);
        const order = [
            ...rows.map(players => players[players.length - 1].id),
            ...rows.filter(players => players.length > 1).reverse().map(players => players[0].id),
        ];
        setBar(null);
        setResult({
            kind: "seat", order, winner: order[roll(order.length) - 1], animate: !reduceMotion, id: ++rollId.current,
        });
    }
    function toggleMenu() {
        setBar(bar ? null : "main");
        if (result?.kind !== "seat") setResult(null);
    }
    const strip = (
            <Animated.View pointerEvents={isOpen ? "auto" : "none"} style={[styles.bar, {height: opening.interpolate({inputRange: [0, 1], outputRange: [0, 76]})}]}>
              <ScrollView key={bar} horizontal showsHorizontalScrollIndicator contentContainerStyle={styles.barItems}>
                {bar === "main" && <>
                    <Choice strip label="Restart" icon={<ResetIcon width={28} height={28} color={stripInk}/>} onPress={restart}/>
                    <Choice strip label="Seats" icon={<SeatsIcon width={28} height={28} color={stripInk}/>} onPress={() => setBar("seats")}/>
                    <Choice strip label="Starting life" icon={<Text style={styles.lifeIcon}>♥</Text>} onPress={() => setBar("life")}/>
                    <Choice strip label="Dice" icon={<DiceIcon width={28} height={28} color={stripInk}/>} onPress={() => setBar("dice")}/>
                    <Choice strip label="Premium"
                        selected={premium.animated}
                        selectedInk={premiumInk}
                        icon={<Text style={[styles.lifeIcon, premium.animated && {color: premiumInk}]}>{premium.animated ? "✦" : "✧"}</Text>}
                        onPress={openPremium}/>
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
                    <Choice strip label="Back" onPress={() => {
                        setResult(null);
                        setBar("main");
                    }}/>
                    <Choice strip label="Start seat" onPress={pickSeat}/>
                    {dice.map(n => <Choice strip key={n} label={"d" + n} icon={<Die sides={n}/>}
                        onPress={() => rollDie(n)}/>)}
                    <Choice strip label="Coin" onPress={flipCoin}/>
                </>}
              </ScrollView>
            </Animated.View>
    );
    return <>
        {children(strip, split, Animated.subtract(1, split), seatHighlight)}
        <Animated.View pointerEvents="box-none" style={[styles.anchor, {
            top: logoTop,
            transform: [{translateY: logoOffset}],
        }]}>
            <Pressable accessibilityRole="button" accessibilityLabel={isOpen ? "Close table menu" : "Open table menu"}
                accessibilityState={{expanded: isOpen}}
                onPress={toggleMenu} style={styles.logo}>
                <Image source={require("../../assets/arcane-lens.png")} style={styles.logoImage} resizeMode="contain"/>
                <LensLight opening={opening}/>
            </Pressable>
            {result && bar === "dice" && result.kind !== "seat" && (
                <View pointerEvents="none" style={styles.chanceResult}>
                    {result.kind === "die"
                        ? <DiceRoll key={result.id} sides={result.sides} value={result.value} animate={result.animate}/>
                        : <CoinFlip key={result.id} heads={result.heads} animate={result.animate}/>}
                </View>
            )}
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
        <Modal visible={premiumOpen} transparent animationType="fade" onRequestClose={() => setPremiumOpen(false)}>
            <View style={styles.scrim} accessibilityViewIsModal>
                <ScrollView style={styles.sheet} contentContainerStyle={styles.content}>
                    <View style={styles.header}>
                        <Text accessibilityRole="header" style={styles.title}>Premium</Text>
                        <Choice label="Done" onPress={() => setPremiumOpen(false)}/>
                    </View>
                    <Text style={styles.label}>Animated boards and the spectral skull elimination effect.</Text>
                    {premium.owned && <Text style={styles.label}>Premium unlocked</Text>}
                    {premium.daysLeft > 0 && !premium.owned && <Text style={styles.label}>
                        {premium.daysLeft === 1 ? "1 day left in your preview" : `${premium.daysLeft} days left in your preview`}
                    </Text>}
                    {!premium.hasAccess && premium.trialStartedAt && <Text style={styles.label}>
                        {premium.holdLook ? "Your preview ended. The static board returns with your next game." :
                            "Your preview ended. Unlock Premium to bring back the effects."}
                    </Text>}
                    {premium.hasAccess && <Choice label={premium.animated ? "Use static board" : "Use animated board"}
                        onPress={() => premium.setAnimated(!premium.animated)}/>}
                    {!premium.hasAccess && !premium.trialStartedAt && premium.canStartPreview && <>
                        <Text style={styles.label}>After 30 days, the effects turn off automatically.
                            {premium.catalog[products.unlock]
                                ? ` Keep them with a one-time ${premium.catalog[products.unlock].displayPrice} purchase.`
                                : " You can choose a one-time purchase to keep them."}</Text>
                        <Choice label="Try Premium free for 30 days" disabled={premium.busy} onPress={premium.startPreview}/>
                    </>}
                    {!premium.owned && premium.catalog[products.unlock] && <Choice
                        label={premium.pending ? "Purchase pending" : `Unlock Premium · ${premium.catalog[products.unlock].displayPrice}`}
                        disabled={premium.busy || premium.pending} onPress={() => premium.purchase(products.unlock)}/>}
                    {premium.canUseStore && <>
                        {!premium.owned && !premium.catalog[products.unlock] && <>
                            <Text style={styles.label}>Premium pricing is currently unavailable.</Text>
                            <Choice label="Refresh store" disabled={premium.busy} onPress={premium.reload}/>
                        </>}
                        <Choice label="Restore purchases" disabled={premium.busy} onPress={premium.restore}/>
                        {!premium.owned && <Choice label="Redeem code" disabled={premium.busy} onPress={premium.redeem}/>}
                    </>}
                    {!premium.canUseStore && <Text style={styles.label}>Purchases are available in the mobile store build.</Text>}
                    {premium.catalog[products.tip] && <>
                        <View style={styles.divider}/>
                        <Text style={styles.label}>Support the development of Magic Madness with an optional tip.</Text>
                        <Choice label={`Leave a tip · ${premium.catalog[products.tip].displayPrice}`}
                            disabled={premium.busy} onPress={() => premium.purchase(products.tip)}/>
                    </>}
                    {premium.busy && <Text accessibilityLiveRegion="polite" style={styles.label}>Connecting to the store…</Text>}
                    {(premium.notice || premium.message) && <Text accessibilityLiveRegion="polite" style={styles.label}>
                        {premium.notice || premium.message}
                    </Text>}
                </ScrollView>
            </View>
        </Modal>
    </>;
}
const styles = StyleSheet.create({
    anchor: {left: 0, right: 0, alignItems: "center", position: "absolute", height: 90, zIndex: 5},
    logo: {width: 90, height: 90},
    logoImage: {width: 90, height: 90},
    bar: {backgroundColor: "#20242b", overflow: "hidden", flexShrink: 0, borderColor: "#383e47", borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth},
    barItems: {flexGrow: 1, flexDirection: "row", justifyContent: "space-evenly", alignItems: "center", gap: 8, paddingHorizontal: 10, paddingVertical: 5},
    chanceResult: {position: "absolute", top: 148 + openLogoLift, zIndex: 2},
    scrim: {flex: 1, justifyContent: "center", padding: 18, backgroundColor: "#000a"},
    sheet: {flexGrow: 0, maxHeight: "85%", borderRadius: 18, backgroundColor: "#1d2229", width: "100%", maxWidth: 520, alignSelf: "center"},
    content: {padding: 20, gap: 12},
    header: {flexDirection: "row", alignItems: "center", justifyContent: "space-between"},
    title: {fontFamily: "Exo_400Regular", fontSize: 28, color: "#fff"},
    divider: {height: StyleSheet.hairlineWidth, backgroundColor: "#505862", marginTop: 6},
    choice: {minHeight: 44, minWidth: 44, justifyContent: "center", alignItems: "center", paddingHorizontal: 6, borderWidth: 2, borderColor: "transparent", backgroundColor: "#323943", borderRadius: 9},
    stripChoice: {backgroundColor: "transparent", paddingHorizontal: 5},
    lifeIcon: {color: stripInk, fontSize: 25, height: 28},
    stripSelected: {borderColor: stripAccent, backgroundColor: "#363c46"},
    stripLabel: {color: stripInk},
    selected: {borderColor: "#d8dce4"},
    label: {fontFamily: "Exo_400Regular", color: "#fff", fontSize: 15},
    input: {color: "#fff", borderBottomWidth: 1, borderColor: "#ad9d79", fontSize: 20, padding: 10},
});

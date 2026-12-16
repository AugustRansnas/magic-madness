import React from "react";
import {Pressable, StyleSheet, View} from "react-native";
import {playerCounters} from "../../../constants/playerCounters";
import ExoText from "../../buildingblocks/ExoText";
import DamageButton from "../DamageButton";
import CounterIcon from "../CounterIcon";

export default function PlayerCounters({counters, rotation, onAdjust, onBack}) {
    return (
        <View style={styles.overlay}>
            <Pressable accessible={false} onPress={onBack} style={StyleSheet.absoluteFill}/>
            <View accessibilityViewIsModal style={[styles.panel, {transform: [{rotate: rotation + "deg"}]}]}>
                {playerCounters.map(({key, label}) => {
                    const count = counters?.[key] ?? 0;
                    const atLimit = count === Number.MAX_SAFE_INTEGER;
                    return (
                        <View key={key} style={styles.row}>
                            <View style={styles.labelColumn}>
                                <CounterIcon counterKey={key}/>
                                <ExoText style={styles.label}>{label}</ExoText>
                            </View>
                            <View style={styles.controlColumn}>
                                <DamageButton label={"Remove " + label} symbol="−" disabled={count === 0}
                                    onAdjust={amount => count > 0 && onAdjust(key, -amount)}
                                    style={styles.control} textStyle={[styles.symbol, count === 0 && styles.disabled]}/>
                                <DamageButton label={"Add " + label} symbol="+" disabled={atLimit}
                                    onAdjust={amount => !atLimit && onAdjust(key, amount)}
                                    style={styles.control} textStyle={[styles.symbol, atLimit && styles.disabled]}/>
                                <View pointerEvents="none" style={styles.counterReadout}>
                                    <ExoText style={styles.count}>{count}</ExoText>
                                </View>
                            </View>
                        </View>
                    );
                })}
                <Pressable accessibilityRole="button" onPress={onBack} style={styles.back}>
                    <ExoText style={styles.label}>Back</ExoText>
                </Pressable>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    overlay: {
        ...StyleSheet.absoluteFill,
        backgroundColor: "rgba(0,0,0,0.64)",
        alignItems: "center",
        justifyContent: "center",
    },
    panel: {
        width: 250,
        borderRadius: 10,
        overflow: "hidden",
        backgroundColor: "#20242b",
        borderWidth: 1,
        borderColor: "#49525c",
    },
    row: {flexDirection: "row", alignItems: "center", borderBottomWidth: StyleSheet.hairlineWidth, borderColor: "#49525c"},
    labelColumn: {width: 104, paddingLeft: 10, flexDirection: "row", alignItems: "center", gap: 5},
    label: {fontSize: 13},
    controlColumn: {flex: 1, flexDirection: "row"},
    counterReadout: {...StyleSheet.absoluteFill, alignItems: "center", justifyContent: "center"},
    count: {fontSize: 18, lineHeight: 22, fontVariant: ["tabular-nums"]},
    control: {height: 62},
    back: {minHeight: 52, alignItems: "center", justifyContent: "center"},
    symbol: {fontSize: 26},
    disabled: {opacity: 0.35},
});

import React from "react";
import {StyleSheet, View} from "react-native";
import DamageButton from "./DamageButton";
import useRecentAdjustment from "./useRecentAdjustment";
import DamageTotal from "./DamageTotal";


export default function Damage({addDmg, subtractDmg, showRecentDmg, hitPoints}) {
    const [recentDmg, recordAdjustment] = useRecentAdjustment();

    const onAddPress = (dmgValue) => {
        addDmg(dmgValue);
        if (showRecentDmg) {
            recordAdjustment(dmgValue);
        }
    };

    const onSubPress = (dmgValue) => {
        subtractDmg(dmgValue);
        if (showRecentDmg) {
            recordAdjustment(-dmgValue);
        }
    };

    return (
        <View style={styles.dmgContainer}>
            <DamageButton label="Subtract life" symbol="−" onAdjust={onSubPress} textStyle={styles.buttonText}/>
            <DamageButton label="Add life" symbol="+" onAdjust={onAddPress} textStyle={styles.buttonText}/>
            <View pointerEvents="none" style={styles.lifeBox}>
                <DamageTotal value={hitPoints} recent={showRecentDmg ? recentDmg : null} textStyle={styles.lifeText}/>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    dmgContainer: {
        flex: 1,
        flexDirection: "row",
        justifyContent: "center",
        alignItems: "center",
    },
    lifeBox: {
        ...StyleSheet.absoluteFill,
        alignItems: "center",
        justifyContent: "center"
    },
    lifeText: {
        fontSize: 60,
        lineHeight: 64,
    },
    buttonText: {
        fontSize: 32, opacity: 0.8
    }
});

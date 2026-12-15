import React from "react";
import {StyleSheet, View} from "react-native";
import ExoText from "../buildingblocks/ExoText";

export default function DamageTotal({value, recent, textStyle, recentStyle, recentBeside}) {
    return (
        <View pointerEvents="none" style={styles.total}>
            {recent != null && (
                <View style={[styles.recent, recentBeside && styles.recentBeside]}>
                    <ExoText style={[styles.recentText, recentStyle]}>{recent}</ExoText>
                </View>
            )}
            <ExoText style={textStyle}>{value}</ExoText>
        </View>
    );
}

const styles = StyleSheet.create({
    total: {alignItems: "center"},
    recent: {position: "absolute", bottom: "100%", minWidth: "100%", alignItems: "center"},
    recentBeside: {bottom: 0, left: "100%", marginLeft: 8},
    recentText: {fontSize: 22, lineHeight: 26},
});

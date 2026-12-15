import React from "react";
import {StyleSheet, View} from "react-native";
import {useStore} from "../../store/store";
import * as core from "../../store/core";
import ExoText from "../buildingblocks/ExoText";
import {getSeatColorIndex, premiumSeatColors} from "../../constants/themes";

export default function Stats({isRotated, playerId, shaderEnabled}) {
    const {state} = useStore();
    const commanderDamage = core.getCommanderDamage(state, playerId);
    const seatCount = core.getNumberOfPlayers(state);
    const shortEndSeat = seatCount === 6 && !isRotated;

    return (
        <View pointerEvents="none" style={[styles.stats, {
            top: isRotated || shortEndSeat ? 10 : 60,
            left: isRotated ? 30 : 40,
        }]}>
            {state.players.map(({id, theme}) => {
                const commanderIds = [String(id), id + ":2"].filter(key => commanderDamage[key] > 0);
                if (!commanderIds.length) return null;

                const accent = shaderEnabled ? premiumSeatColors[getSeatColorIndex(id, seatCount)] : theme;
                return (
                    <View key={id} style={styles.source}>
                        {commanderIds.map(commanderId => (
                            <View key={commanderId} style={styles.stat}>
                                <ExoText style={styles.statText}>{commanderDamage[commanderId]}</ExoText>
                                {accent && <View style={[styles.underline, {backgroundColor: accent}]}/>}
                            </View>
                        ))}
                    </View>
                );
            })}
        </View>
    );
}

const styles = StyleSheet.create({
    stats: {
        position: "absolute",
        flexDirection: "row",
    },
    source: {flexDirection: "row", marginHorizontal: 8, columnGap: 4},
    stat: {alignItems: "center"},
    statText: {fontSize: 20, fontWeight: "bold"},
    underline: {width: 20, height: 5},
});

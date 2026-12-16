import React from "react";
import {StyleSheet, View} from "react-native";
import {useStore} from "../../store/store";
import * as core from "../../store/core";
import ExoText from "../buildingblocks/ExoText";
import {getSeatColorIndex, premiumSeatColors} from "../../constants/themes";
import {playerCounters} from "../../constants/playerCounters";
import CounterIcon from "./CounterIcon";

export default function Stats({isRotated, playerId, shaderEnabled, showOut}) {
    const {state} = useStore();
    const {commanderDamage, counters} = state.players.find(player => player.id === playerId);
    const seatCount = core.getNumberOfPlayers(state);
    const shortEndSeat = seatCount === 6 && !isRotated;
    const activeCounters = playerCounters.filter(({key}) => counters?.[key] > 0);

    return (
        <>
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
            {(activeCounters.length > 0 || showOut) && (
                <View pointerEvents="none" style={styles.footer}>
                    {activeCounters.length > 0 && (
                        <View style={styles.playerCounters}>
                            {activeCounters.map(({key, label}) => (
                                <View key={key} accessible accessibilityLabel={label + " " + counters[key]}
                                    style={styles.playerCounterPair}>
                                    <CounterIcon counterKey={key}/>
                                    <ExoText style={styles.playerCounter}>{counters[key]}</ExoText>
                                </View>
                            ))}
                        </View>
                    )}
                    {showOut && <ExoText style={styles.outText}>OUT</ExoText>}
                </View>
            )}
        </>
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
    footer: {position: "absolute", left: 8, right: 8, bottom: 10, alignItems: "center", gap: 2, zIndex: 1},
    playerCounters: {flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 8, marginBottom: 4},
    playerCounterPair: {flexDirection: "row", alignItems: "center", gap: 4},
    playerCounter: {fontSize: 14, lineHeight: 18},
    outText: {fontSize: 13, letterSpacing: 2},
});

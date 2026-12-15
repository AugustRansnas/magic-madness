import React, {useEffect} from "react";
import {Animated, StyleSheet, View} from "react-native";
import Menu from "./menu/Menu";
import Player from "./player/Player";
import {preloadSpectralSkull} from "./player/SpectralSkull";
import BackgroundShader from "./shaders/BackgroundShader";
import {useStore} from "../store/store";
import {usePremium} from "../store/premium/PremiumProvider";
import * as core from "../store/core";

import {getRowHeight} from "../constants/boardLayout";

function PlayerRow({row, numPlayers, seatHighlight}) {
    const weight = parseFloat(getRowHeight(numPlayers, row.type));
    return (
        <View style={[styles.playerRow, {flexGrow: weight}]}>
            {row.players.map((player) =>
                <Player key={player.id} player={player}
                    startHighlight={seatHighlight?.seatId === player.id ? seatHighlight : null}/>
            )}
        </View>
    );
}

export default function MainBoard() {
    const {state} = useStore();
    const {animated} = usePremium();

    useEffect(() => {
        if (animated) {
            // Warm the assets before the first elimination. Images can still load on demand.
            preloadSpectralSkull().catch(() => {});
        }
    }, [animated]);

    const rows = core.getPlayerRows(state);
    const numPlayers = core.getNumberOfPlayers(state);
    const split = numPlayers >= 5 ? 2 : 1;
    const renderRows = (group, seatHighlight) => group.map(row => (
        <PlayerRow key={row.players[0].id} row={row} numPlayers={numPlayers} seatHighlight={seatHighlight}/>
    ));

    return (
        <>
            {animated && <BackgroundShader/>}
            <Menu>{(strip, upperWeight, lowerWeight, seatHighlight) => <>
                <Animated.View style={[styles.rowGroup, {flexGrow: upperWeight}]}>
                    {renderRows(rows.slice(0, split), seatHighlight)}
                </Animated.View>
                {strip}
                <Animated.View style={[styles.rowGroup, {flexGrow: lowerWeight}]}>
                    {renderRows(rows.slice(split), seatHighlight)}
                </Animated.View>
            </>}</Menu>
        </>
    );
}

const styles = StyleSheet.create({
    rowGroup: {
        flexBasis: 0,
        minHeight: 0
    },
    playerRow: {
        flexDirection: "row",
        flexBasis: 0,
        minHeight: 0
    }
});

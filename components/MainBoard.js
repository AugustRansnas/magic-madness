import React from "react";
import {Animated, StyleSheet, View} from "react-native";
import Menu from "./menu/Menu";
import Player from "./player/Player";
import BackgroundShader from "./shaders/BackgroundShader";
import {useStore} from "../store/store";
import * as core from "../store/core";

import {getRowHeight} from "../constants/boardLayout";

function PlayerRow({row, numPlayers}) {
    const weight = parseFloat(getRowHeight(numPlayers, row.type));
    return (
        <View style={[styles.playerRow, {flexGrow: weight}]}>
            {row.players.map((player) =>
                <Player key={player.id} player={player}/>
            )}
        </View>
    );
}

export default function MainBoard() {
    const {state} = useStore();
    const rows = core.getPlayerRows(state);
    const numPlayers = core.getNumberOfPlayers(state);
    const split = numPlayers >= 5 ? 2 : 1;
    const renderRows = group => group.map(row => (
        <PlayerRow key={row.players[0].id} row={row} numPlayers={numPlayers}/>
    ));

    return (
        <>
            {core.isBackgroundAnimationEnabled(state) && <BackgroundShader/>}
            <Menu>{(strip, upperWeight, lowerWeight) => <>
                <Animated.View style={[styles.rowGroup, {flexGrow: upperWeight}]}>
                    {renderRows(rows.slice(0, split))}
                </Animated.View>
                {strip}
                <Animated.View style={[styles.rowGroup, {flexGrow: lowerWeight}]}>
                    {renderRows(rows.slice(split))}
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

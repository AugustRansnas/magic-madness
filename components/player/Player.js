import React, {useEffect, useRef, useState} from "react";
import {Animated, Easing, StyleSheet, View} from "react-native";
import {useStore} from "../../store/store";
import {usePremium} from "../../store/premium/PremiumProvider";
import * as core from "../../store/core";
import Stats from "./Stats";
import Damage from "./Damage";
import actions from "../../store/actions";
import PlayerModal from "./modal/PlayerModal";
import {ExoTextColor} from "../buildingblocks/ExoText";
import SpectralSkull from "./SpectralSkull";

import {calculateRotation} from "../../constants/boardLayout";
import {rgbaThemes, silverSeatInk} from "../../constants/themes";

const borderTrace = [
    {edge: "top", axis: "scaleX", origin: "left center"},
    {edge: "right", axis: "scaleY", origin: "center top"},
    {edge: "bottom", axis: "scaleX", origin: "right center"},
    {edge: "left", axis: "scaleY", origin: "center bottom"},
];

function SeatDrawHighlight({opacity, trace, silverSeat}) {
    const ink = silverSeat ? "#21616a" : "#b1f1f0";
    return (
        <Animated.View pointerEvents="none" style={[
            styles.startHighlight,
            trace ? styles.startWinner : {borderWidth: 2, borderColor: ink},
            {opacity},
        ]}>
            {trace && borderTrace.map(({edge, axis, origin}, index) => {
                const scale = trace.interpolate({
                    inputRange: [index / 4, (index + 1) / 4],
                    outputRange: [0, 1],
                    extrapolate: "clamp",
                });
                return (
                    <Animated.View key={edge} style={[styles[edge + "Stroke"], {
                        backgroundColor: ink, transformOrigin: origin, transform: [{[axis]: scale}],
                    }]}/>
                );
            })}
        </Animated.View>
    );
}

export default function Player({player, startHighlight}) {
    const {state, dispatch} = useStore();
    const rotation = useRef(new Animated.Value(0)).current;
    const numberOfPlayers = core.getNumberOfPlayers(state);
    const [bounds, setBounds] = useState({width: 0, height: 0});
    const calculatedRotation = calculateRotation(numberOfPlayers, player.id);

    useEffect(() => {
        Animated.timing(rotation, {
            toValue: calculatedRotation, duration: 750, easing: Easing.bounce, useNativeDriver: true
        }).start();
    }, [numberOfPlayers, calculatedRotation]);

    const spin = rotation.interpolate({
        inputRange: [-180, -90, 0, 90, 180],
        outputRange: ["-180deg", "-90deg", "0deg", "90deg", "180deg"]
    });


    const isRotated = Math.abs(calculatedRotation) === 90;
    const playerWidth = isRotated ? bounds.height : bounds.width;
    const {animated: shaderEnabled} = usePremium();
    const playerHeight = isRotated ? bounds.width : bounds.height;
    const isOut = Boolean(core.getDeadPlayerFlags(state)[player.id - 1]);
    const visibleTheme = shaderEnabled ? core.getDefaultTheme(player.id, numberOfPlayers) : player.theme;
    const textColor = visibleTheme === rgbaThemes.PLAINS && (!shaderEnabled || !isOut) ? silverSeatInk : null;
    const artworkSpace = shaderEnabled && isOut ? Math.min(playerWidth, playerHeight) : 0;
    const skullSize = artworkSpace * 0.63;
    const skullOffset = artworkSpace * 0.11;
    const lifeTotalOffset = -0.29 * artworkSpace;

    return (<View onLayout={event => setBounds(event.nativeEvent.layout)} style={[styles.playerContainer, {backgroundColor: shaderEnabled ? "transparent" : player.theme}]}>
        {startHighlight && (
            <SeatDrawHighlight {...startHighlight} silverSeat={visibleTheme === rgbaThemes.PLAINS}/>
        )}
        <Animated.View style={[{
            transform: [{
                rotate: spin,
            }], height: playerHeight, width: playerWidth
        }]}>
            <ExoTextColor.Provider value={textColor}>
                {artworkSpace > 0 && (
                    <SpectralSkull style={{
                        width: skullSize,
                        height: skullSize,
                        transform: [{translateY: skullOffset}],
                    }}/>
                )}
                <Stats isRotated={isRotated} playerId={player.id} shaderEnabled={shaderEnabled}
                    showOut={isOut && !shaderEnabled}/>
                <Damage
                    key={numberOfPlayers}
                    addDmg={(dmgValue) => dispatch({type: actions.ADD_DAMAGE, data: {player, dmgValue}})}
                    subtractDmg={(dmgValue) => dispatch({type: actions.SUBTRACT_DAMAGE, data: {player, dmgValue }})}
                    hitPoints={player.life}
                    lifeTotalOffset={lifeTotalOffset}
                    showRecentDmg={true}
                />
            </ExoTextColor.Provider>
            <PlayerModal
                player={player}
                isOut={isOut}
                playerHeight={playerHeight}
                skullTarget={skullSize > 0 ? {
                    width: skullSize,
                    height: skullSize,
                    top: (playerHeight - skullSize) / 2 + skullOffset,
                } : null}
                lifeTotalOffset={lifeTotalOffset}/>
        </Animated.View>
    </View>);
}


const styles = StyleSheet.create({
    startHighlight: {
        ...StyleSheet.absoluteFill,
        backgroundColor: "rgba(89, 207, 220, 0.09)",
    },
    startWinner: {backgroundColor: "rgba(89, 207, 220, 0.17)"},
    topStroke: {position: "absolute", top: 0, left: 0, right: 0, height: 3},
    rightStroke: {position: "absolute", top: 0, bottom: 0, right: 0, width: 3},
    bottomStroke: {position: "absolute", bottom: 0, left: 0, right: 0, height: 3},
    leftStroke: {position: "absolute", top: 0, bottom: 0, left: 0, width: 3},
    playerContainer: {
        borderWidth: 1, borderColor: "#20252b", flex: 1, justifyContent: "center", alignItems: "center"
    }
});

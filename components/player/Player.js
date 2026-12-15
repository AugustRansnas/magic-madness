import React, {useEffect, useRef, useState} from "react";
import {Animated, Easing, StyleSheet, View} from "react-native";
import {useStore} from "../../store/store";
import {usePremium} from "../../store/premium/PremiumProvider";
import * as core from "../../store/core";
import Stats from "./Stats";
import Damage from "./Damage";
import actions from "../../store/actions";
import PlayerModal from "./modal/PlayerModal";
import ExoText, {ExoTextColor} from "../buildingblocks/ExoText";
import SpectralSkull from "./SpectralSkull";

import {calculateRotation} from "../../constants/boardLayout";
import {rgbaThemes, silverSeatInk} from "../../constants/themes";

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
    const lifeTotalOffset = -0.29 * artworkSpace;

    return (<View onLayout={event => setBounds(event.nativeEvent.layout)} style={[styles.playerContainer, {backgroundColor: shaderEnabled ? "transparent" : player.theme}]}>
        {startHighlight && (
            <Animated.View pointerEvents="none" style={[
                styles.startHighlight,
                startHighlight.winner && styles.startWinner,
                visibleTheme === rgbaThemes.PLAINS && styles.silverHighlight,
                {opacity: startHighlight.opacity},
            ]}/>
        )}
        <Animated.View style={[{
            transform: [{
                rotate: spin,
            }], height: playerHeight, width: playerWidth
        }]}>
            <ExoTextColor.Provider value={textColor}>
                {artworkSpace > 0 && (
                    <SpectralSkull style={{
                        width: artworkSpace * 0.63,
                        height: artworkSpace * 0.63,
                        transform: [{translateY: artworkSpace * 0.11}],
                    }}/>
                )}
                {isOut && !shaderEnabled && (
                    <View pointerEvents="none" style={styles.outIndicator}>
                        <ExoText style={styles.outText}>OUT</ExoText>
                    </View>
                )}
                <Stats isRotated={isRotated} playerId={player.id} shaderEnabled={shaderEnabled}/>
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
                playerHeight={playerHeight}
                lifeTotalOffset={lifeTotalOffset}/>
        </Animated.View>
    </View>);
}


const styles = StyleSheet.create({
    startHighlight: {
        ...StyleSheet.absoluteFill,
        borderColor: "#b1f1f0",
        borderWidth: 2,
        backgroundColor: "rgba(89, 207, 220, 0.18)",
    },
    startWinner: {borderWidth: 4, backgroundColor: "rgba(89, 207, 220, 0.30)"},
    silverHighlight: {borderColor: "#21616a"},
    outIndicator: {
        position: "absolute", bottom: 10, alignSelf: "center"
    },
    outText: {
        fontSize: 13, letterSpacing: 2
    },
    playerContainer: {
        borderWidth: 1, borderColor: "#20252b", flex: 1, justifyContent: "center", alignItems: "center"
    }
});

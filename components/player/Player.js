import React, {useEffect, useRef, useState} from "react";
import {Animated, Easing, StyleSheet, View} from "react-native";
import {useStore} from "../../store/store";
import * as core from "../../store/core";
import Stats from "./Stats";
import Damage from "./Damage";
import actions from "../../store/actions";
import PlayerModal from "./modal/PlayerModal";
import ExoText from "../buildingblocks/ExoText";

import {calculateRotation} from "../../constants/boardLayout";

export default function Player({player}) {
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
    const shaderEnabled = core.isBackgroundAnimationEnabled(state);
    const playerHeight = isRotated ? bounds.width : bounds.height;

    return (<View onLayout={event => setBounds(event.nativeEvent.layout)} style={[styles.playerContainer, {backgroundColor: shaderEnabled ? "transparent" : player.theme}]}>
        <Animated.View style={[{
            transform: [{
                rotate: spin,
            }], height: playerHeight, width: playerWidth
        }]}>
            <>
                <View pointerEvents="none" style={{position: "absolute", bottom: 10, alignSelf: "center"}}>
                    <ExoText style={{fontSize: 13, letterSpacing: 2}}>SEAT {player.id}{core.getDeadPlayerFlags(state)[player.id - 1] ? "  ·  OUT" : ""}</ExoText>
                </View>
                <Stats isRotated={isRotated} playerId={player.id}/>
                <Damage
                    key={numberOfPlayers}
                    addDmg={(dmgValue) => dispatch({type: actions.ADD_DAMAGE, data: {player, dmgValue}})}
                    subtractDmg={(dmgValue) => dispatch({type: actions.SUBTRACT_DAMAGE, data: {player, dmgValue }})}
                    hitPoints={player.life}
                    showRecentDmg={true}
                />
                <PlayerModal
                    player={player}
                    playerHeight={playerHeight}/>
            </>
        </Animated.View>
    </View>);
}


const styles = StyleSheet.create({
    playerContainer: {
        borderWidth: 1, borderColor: "#20252b", flex: 1, justifyContent: "center", alignItems: "center"
    }
});

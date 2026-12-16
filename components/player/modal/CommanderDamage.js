import {Pressable, StyleSheet, View} from "react-native";
import React, {useContext, useState} from "react";
import {useStore} from "../../../store/store";
import {usePremium} from "../../../store/premium/PremiumProvider";
import * as core from "../../../store/core";
import actions from "../../../store/actions";
import DamageButton from "../DamageButton";
import DamageTotal from "../DamageTotal";
import SpectralSkull from "../SpectralSkull";
import useRecentAdjustment from "../useRecentAdjustment";
import PlayerCounters from "./PlayerCounters";
import ExoText, {ExoTextColor} from "../../buildingblocks/ExoText";
import BackgroundShader from "../../shaders/BackgroundShader";

import {calculateRotation, getRowHeight} from "../../../constants/boardLayout";
import {rgbaThemes, silverSeatInk} from "../../../constants/themes";

const controlDirection = {
    0: "row",
    90: "column",
    180: "row-reverse",
    [-90]: "column-reverse",
};

const splitDirection = {
    0: "column",
    90: "row-reverse",
    180: "column-reverse",
    [-90]: "row",
};

const splitDivider = {
    0: "borderTopWidth",
    90: "borderRightWidth",
    180: "borderBottomWidth",
    [-90]: "borderLeftWidth",
};

const countersWidth = 92;
const countersHeight = 44;
const countersInset = 8;
const countersCorner = {
    0: {top: countersInset, left: countersInset, width: countersWidth, height: countersHeight},
    90: {top: countersInset, right: countersInset, width: countersHeight, height: countersWidth},
    180: {bottom: countersInset, right: countersInset, width: countersWidth, height: countersHeight},
    [-90]: {bottom: countersInset, left: countersInset, width: countersHeight, height: countersWidth},
};

function CommanderCounter({seatId, currentPlayer, dispatch, rotation, partner, expanded, partnerDamage, toggleSplit}) {
    const commanderId = partner ? seatId + ":2" : seatId;
    const [recentDamage, recordAdjustment] = useRecentAdjustment(commanderId);
    const damage = currentPlayer.commanderDamage[commanderId] || 0;
    const recentLabel = recentDamage ? (recentDamage > 0 ? "+" : "−") + Math.abs(recentDamage) : null;
    const orientation = {transform: [{rotate: rotation + "deg"}]};
    const sideways = Math.abs(rotation) === 90;
    const sourceLabel = expanded ? (partner ? "B" : "A") : partnerDamage > 0 ? "B " + partnerDamage : null;
    const sourceName = partner ? ", commander B" : expanded ? ", commander A" : "";

    function adjust(type, amount) {
        const delta = type === actions.ADD_COMMANDER_DAMAGE ? amount : -amount;
        const change = core.getAdjustedCommanderDamage(damage, delta) - damage;
        if (!change) return false;
        dispatch({type, data: {player: currentPlayer, commanderId, amount}});
        recordAdjustment(change);
    }

    return (
        <View style={[
            styles.counterPanel,
            {flexDirection: controlDirection[rotation]},
            partner && {[splitDivider[rotation]]: StyleSheet.hairlineWidth},
        ]}>
            <DamageButton symbol="−" textStyle={[styles.buttonText, expanded && styles.compactButton, orientation]}
                label={"Remove damage from seat " + seatId + sourceName}
                onAdjust={amount => adjust(actions.SUBTRACT_COMMANDER_DAMAGE, amount)}/>
            <DamageButton symbol="+" textStyle={[styles.buttonText, expanded && styles.compactButton, orientation]}
                label={"Add damage from seat " + seatId + sourceName}
                onAdjust={amount => adjust(actions.ADD_COMMANDER_DAMAGE, amount)}/>
            <View pointerEvents="box-none" style={styles.counter}>
                <View pointerEvents="none" style={[styles.source, expanded && styles.compactSource, orientation]}>
                    <DamageTotal value={damage} recent={recentLabel} textStyle={expanded ? [styles.counterText, styles.compactCounter] : styles.counterText}
                        recentStyle={expanded ? styles.compactRecent : styles.recentDamageText}/>
                    {sourceLabel && <ExoText style={styles.sourceLabel}>{sourceLabel}</ExoText>}
                </View>
                <Pressable accessibilityRole="button"
                    accessibilityLabel={(expanded ? "Collapse" : "Split") + " commander damage for seat " + seatId + sourceName}
                    accessibilityState={{expanded}}
                    accessibilityValue={{text: damage + " commander damage" + (!expanded && partnerDamage > 0 ? ", commander B has " + partnerDamage : "")}}
                    accessibilityActions={[{name: "activate"}]}
                    onAccessibilityAction={({nativeEvent}) => {
                        if (nativeEvent.actionName === "activate") toggleSplit();
                    }}
                    onAccessibilityTap={toggleSplit}
                    onLongPress={toggleSplit}
                    style={[styles.splitTarget, sideways && styles.splitTargetSideways]}/>
            </View>
        </View>
    );
}

function PlayerSlot({player, currentPlayer, dispatch, rotation, allPlayers, onClose, onOpenCounters, shaderEnabled, showSkull}) {
    const [collapsed, setCollapsed] = useState(false);
    const darkInk = useContext(ExoTextColor);
    const expanded = player.partner && !collapsed;
    const slotStyle = [styles.slot, shaderEnabled ? styles.shaderSlot : {backgroundColor: player.theme}];
    const partnerKey = player.id + ":2";
    const partnerDamage = currentPlayer.commanderDamage[partnerKey] || 0;
    const skull = showSkull
        ? <SpectralSkull style={{opacity: 0.48, transform: [{rotate: rotation + "deg"}]}}/>
        : null;

    if (player.id === currentPlayer.id) {
        const orientation = {transform: [{rotate: rotation + "deg"}]};
        return (
            <View style={slotStyle}>
                {skull}
                <Pressable accessible={false} onPress={onClose}
                    style={({pressed}) => [styles.dimOverlay, darkInk && styles.silverOverlay,
                        pressed && (darkInk ? styles.silverPressedOverlay : styles.pressedOverlay)]}/>
                <Pressable accessibilityRole="button" accessibilityLabel="You, close commander damage"
                    onPress={onClose} style={[styles.closeMark, orientation]}>
                    <ExoText style={styles.youText}>YOU</ExoText>
                    <ExoText style={styles.closeIcon}>×</ExoText>
                </Pressable>
                <View pointerEvents="box-none" style={[styles.countersAnchor, countersCorner[rotation]]}>
                    <Pressable accessibilityRole="button" accessibilityLabel="Edit your counters"
                        onPress={onOpenCounters} style={[styles.openCounters, orientation]}>
                        <View style={[styles.countersOutline, darkInk && styles.countersOutlineDark]}>
                            <ExoText style={styles.countersLabel}>Counters</ExoText>
                        </View>
                    </Pressable>
                </View>
            </View>
        );
    }

    function toggleSplit() {
        if (!expanded && !player.partner) {
            dispatch({type: "CONFIGURE_SEAT", data: {id: player.id, partner: true}});
        } else if (expanded && !allPlayers.some(p => p.commanderDamage[partnerKey] > 0)) {
            dispatch({type: "CONFIGURE_SEAT", data: {id: player.id, partner: false}});
        }
        setCollapsed(expanded);
    }

    const counterProps = {seatId: player.id, currentPlayer, dispatch, rotation, expanded, toggleSplit};

    return (
        <View style={[slotStyle, {flexDirection: splitDirection[rotation]}]}>
            {skull}
            <CommanderCounter {...counterProps} partnerDamage={partnerDamage}/>
            {expanded && <CommanderCounter {...counterProps} partner/>}
        </View>
    );
}

export default function CommanderDamage({player, onClose}) {
    const {state, dispatch} = useStore();
    const [showCounters, setShowCounters] = useState(false);
    const currentPlayer = state.players.find(p => p.id === player.id);
    const rows = core.getPlayerRows(state);
    const numPlayers = core.getNumberOfPlayers(state);
    const {animated: shaderEnabled} = usePremium();
    const deadFlags = core.getDeadPlayerFlags(state);
    const viewerRotation = calculateRotation(numPlayers, currentPlayer.id);
    const titleTop = numPlayers === 5 ? getRowHeight(numPlayers, rows[0].type) : "50%";

    return (
        <View style={styles.container}>
            <View style={styles.container} pointerEvents={showCounters ? "none" : "auto"}
                accessibilityElementsHidden={showCounters}
                importantForAccessibility={showCounters ? "no-hide-descendants" : "auto"}>
                {shaderEnabled && <BackgroundShader/>}
                {rows.map((row, rowIndex) => (
                    <View key={rowIndex} style={[styles.row, {height: getRowHeight(numPlayers, row.type)}]}>
                        {row.players.map((p) => (
                            <ExoTextColor.Provider key={p.id} value={!shaderEnabled && p.theme === rgbaThemes.PLAINS ? silverSeatInk : null}>
                                <PlayerSlot
                                    allPlayers={state.players}
                                    player={p}
                                    currentPlayer={currentPlayer}
                                    dispatch={dispatch}
                                    rotation={viewerRotation}
                                    onClose={onClose}
                                    onOpenCounters={() => setShowCounters(true)}
                                    shaderEnabled={shaderEnabled}
                                    showSkull={shaderEnabled && Boolean(deadFlags[p.id - 1])}
                                />
                            </ExoTextColor.Provider>
                        ))}
                    </View>
                ))}
                <View pointerEvents="none" style={[styles.titleAnchor, {top: titleTop}]}>
                    <View style={{transform: [{rotate: viewerRotation + "deg"}]}}>
                        <ExoText style={styles.titleText}>Commander damage</ExoText>
                    </View>
                </View>
            </View>
            {showCounters && (
                <PlayerCounters counters={currentPlayer.counters} rotation={viewerRotation}
                    onBack={() => setShowCounters(false)}
                    onAdjust={(key, delta) => dispatch({
                        type: actions.ADJUST_COUNTER,
                        data: {id: currentPlayer.id, key, delta},
                    })}/>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        width: "100%",
    },
    titleAnchor: {
        position: "absolute",
        left: 0,
        right: 0,
        height: 24,
        marginTop: -12,
        alignItems: "center",
        justifyContent: "center",
    },
    titleText: {fontSize: 11, lineHeight: 14},
    counterPanel: {flex: 1, alignSelf: "stretch", borderColor: "rgba(255,255,255,0.35)"},
    source: {minWidth: 40, minHeight: 40, alignItems: "center", justifyContent: "center"},
    compactSource: {minHeight: 34},
    sourceLabel: {fontSize: 10, lineHeight: 12},
    row: {
        flexDirection: "row",
    },
    slot: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        borderWidth: 1,
        borderColor: "rgba(0,0,0,0.15)",
    },
    shaderSlot: {backgroundColor: "rgba(0,0,0,0.28)", borderColor: "rgba(255,255,255,0.14)"},
    dimOverlay: {
        ...StyleSheet.absoluteFill,
        backgroundColor: "rgba(0,0,0,0.5)",
    },
    pressedOverlay: {backgroundColor: "rgba(0,0,0,0.3)"},
    silverOverlay: {backgroundColor: "rgba(0,0,0,0.12)"},
    silverPressedOverlay: {backgroundColor: "rgba(0,0,0,0.04)"},
    closeMark: {alignItems: "center", justifyContent: "center", minWidth: 56, minHeight: 54},
    countersAnchor: {position: "absolute", justifyContent: "center", alignItems: "center"},
    openCounters: {width: countersWidth, height: countersHeight, justifyContent: "center", alignItems: "center"},
    countersOutline: {
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.55)",
        borderRadius: 4,
        paddingHorizontal: 9,
        paddingVertical: 4,
    },
    countersOutlineDark: {borderColor: "rgba(20,29,35,0.60)"},
    countersLabel: {fontSize: 15},
    youText: {
        fontSize: 13,
        lineHeight: 15,
        letterSpacing: 0.7,
        opacity: 0.8,
    },
    closeIcon: {fontSize: 34, lineHeight: 35},
    buttonText: {
        fontSize: 32,
        alignSelf: "center",
        fontWeight: "bold",
        color: "white",
    },
    counter: {
        ...StyleSheet.absoluteFill,
        justifyContent: "center",
        alignItems: "center",
    },
    splitTarget: {position: "absolute", width: 64, height: 64, maxWidth: "38%", maxHeight: "85%"},
    splitTargetSideways: {maxWidth: "85%", maxHeight: "38%"},
    compactButton: {fontSize: 23},
    compactCounter: {fontSize: 24, lineHeight: 27},
    compactRecent: {fontSize: 13, lineHeight: 15},
    recentDamageText: {fontSize: 17, lineHeight: 20},
    counterText: {
        fontSize: 32,
        fontWeight: "bold",
        color: "white",
    },
});

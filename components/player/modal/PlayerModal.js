import React, {useEffect, useState} from "react";
import {
    Modal,
    StyleSheet,
    Pressable,
    View,
    TouchableOpacity,
} from "react-native";
import ExoText from "../../buildingblocks/ExoText";
import CommanderDamage from "./CommanderDamage";

export default function PlayerModal({player, isOut, playerHeight, skullTarget, lifeTotalOffset = 0}) {
    const [playerModalVisible, setPlayerModalVisible] = useState(false);
    const open = () => setPlayerModalVisible(true);
    const close = () => setPlayerModalVisible(false);

    useEffect(() => {
        if (isOut) setPlayerModalVisible(false);
    }, [isOut]);

    return (
        <>
            <Modal
                animationType="fade"
                transparent={true}
                visible={playerModalVisible}
                onRequestClose={close}
            >
                <View style={styles.centeredView}>
                    <Pressable accessible={false} style={StyleSheet.absoluteFill} onPress={close}/>
                    <View style={styles.modalGroup}>
                        <View style={styles.boardArea}>
                            {playerModalVisible && <CommanderDamage player={player} onClose={close}/>}
                        </View>
                        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Close commander damage"
                            style={styles.closeButton} onPress={close}>
                            <ExoText style={styles.closeText}>✕</ExoText>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>

            {skullTarget && (
                <Pressable accessible={false} importantForAccessibility="no"
                    style={[styles.openTarget, skullTarget]} onPress={open}/>
            )}
            <Pressable
                accessibilityRole="button"
                accessibilityLabel={"Commander damage for seat " + player.id}
                accessibilityValue={{text: player.life + " life"}}
                style={[styles.openTarget, styles.playerModalButton, {top: Math.max(0, (playerHeight / 2) - 40 + lifeTotalOffset)}]}
                onPress={open}
            />
        </>
    );
}

const styles = StyleSheet.create({
    centeredView: {
        flex: 1,
        justifyContent: "flex-end",
        alignItems: "center",
        paddingBottom: 24,
        backgroundColor: "rgba(0,0,0,0.6)",
    },
    modalGroup: {
        width: "85%",
        height: "92%",
        alignItems: "stretch",
    },
    closeButton: {
        alignSelf: "center",
        width: 44,
        height: 44,
        marginTop: 4,
        borderRadius: 22,
        backgroundColor: "#20242b",
        justifyContent: "center",
        alignItems: "center",
    },
    closeText: {
        color: "white",
        fontSize: 18,
        fontWeight: "bold",
    },
    boardArea: {
        flex: 1,
        borderRadius: 14,
        backgroundColor: "#1a1a1a",
        overflow: "hidden",
    },
    openTarget: {
        position: "absolute",
        alignSelf: "center",
    },
    playerModalButton: {
        borderRadius: 20,
        padding: 40,
        elevation: 2,
        backgroundColor: "rgba(255, 255, 255, 0)",
    },
});
